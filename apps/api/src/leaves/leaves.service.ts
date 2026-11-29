import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { LeaveStatus, Prisma } from '@cahyodev/database';
import { PrismaService } from '../prisma/prisma.service';
import {
  AccessService,
  EMPLOYEE_SUMMARY,
  HR_ROLES,
} from '../common/access.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import type { CreateLeaveDto } from './dto/create-leave.dto';
import type { UpdateLeaveDto } from './dto/update-leave.dto';

const LEAVE_SELECT = {
  id: true,
  tenantId: true,
  employeeId: true,
  leaveType: true,
  startDate: true,
  endDate: true,
  status: true,
  approvedBy: true,
  reason: true,
  employee: {
    select: {
      ...EMPLOYEE_SUMMARY,
      managerId: true,
      department: { select: { name: true } },
    },
  },
} satisfies Prisma.LeaveRequestSelect;

@Injectable()
export class LeavesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async create(user: AuthUser, input: CreateLeaveDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    const employeeId = input.employeeId ?? user.employeeId;
    if (!employeeId) throw new BadRequestException('Karyawan wajib dipilih.');
    if (
      !HR_ROLES.some((role) => role === user.role) &&
      employeeId !== user.employeeId
    )
      throw new ForbiddenException('Anda hanya dapat mengajukan cuti sendiri.');
    await this.access.employee(user, employeeId);
    if (new Date(input.endDate) < new Date(input.startDate))
      throw new UnprocessableEntityException(
        'Tanggal akhir tidak boleh sebelum tanggal mulai.',
      );
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.leaveRequest.create({
        data: {
          tenantId,
          employeeId,
          leaveType: input.leaveType,
          startDate: new Date(input.startDate),
          endDate: new Date(input.endDate),
          reason: input.reason,
          status: 'PENDING',
        },
        select: LEAVE_SELECT,
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'CREATE_LEAVE',
          entity: result.id,
        },
        select: { id: true },
      });
      return result;
    });
  }

  async findAll(user: AuthUser, query: ResourceQueryDto) {
    const tenantId = this.access.tenant(user, query.tenantId);
    if (
      query.status &&
      !Object.values(LeaveStatus).includes(query.status as LeaveStatus)
    )
      throw new BadRequestException('Status cuti tidak valid.');
    const where: Prisma.LeaveRequestWhereInput = {
      tenantId,
      deletedAt: null,
      employee: this.access.employeeScope(user, query.employeeId),
      ...(query.status ? { status: query.status as LeaveStatus } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.leaveRequest.findMany({
        where,
        select: LEAVE_SELECT,
        ...pageArgs(query),
        orderBy: [{ startDate: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.leaveRequest.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }

  async update(user: AuthUser, id: string, input: UpdateLeaveDto) {
    const tenantId = this.access.tenant(user);
    const record = await this.prisma.leaveRequest.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
        employee: this.access.employeeScope(user),
      },
      select: LEAVE_SELECT,
    });
    if (!record) throw new NotFoundException('Pengajuan cuti tidak ditemukan.');
    if (record.status !== 'PENDING')
      throw new ConflictException(
        'Pengajuan yang sudah diproses tidak dapat diubah.',
      );
    if (
      !HR_ROLES.some((role) => role === user.role) &&
      record.employeeId !== user.employeeId
    )
      throw new ForbiddenException();
    const startDate = input.startDate
      ? new Date(input.startDate)
      : record.startDate;
    const endDate = input.endDate ? new Date(input.endDate) : record.endDate;
    if (endDate < startDate)
      throw new UnprocessableEntityException(
        'Tanggal akhir tidak boleh sebelum tanggal mulai.',
      );
    return this.prisma.leaveRequest.update({
      where: { id, tenantId, deletedAt: null, status: 'PENDING' },
      data: { ...input, startDate, endDate },
      select: LEAVE_SELECT,
    });
  }

  async updateStatus(
    user: AuthUser,
    id: string,
    requested: 'APPROVED' | 'REJECTED',
  ) {
    const tenantId = this.access.tenant(user);
    return this.prisma.$transaction(
      async (tx) => {
        const record = await tx.leaveRequest.findFirst({
          where: {
            id,
            tenantId,
            deletedAt: null,
            employee: this.access.employeeScope(user),
          },
          select: LEAVE_SELECT,
        });
        if (!record)
          throw new NotFoundException('Pengajuan cuti tidak ditemukan.');
        if (record.employeeId === user.employeeId)
          throw new ForbiddenException(
            'Pengajuan sendiri harus disetujui pejabat lain.',
          );
        if (record.status === 'APPROVED' || record.status === 'REJECTED')
          throw new ConflictException('Pengajuan cuti sudah diproses.');
        if (
          user.role === 'MANAGER' &&
          (record.employee.managerId !== user.employeeId ||
            record.status !== 'PENDING')
        )
          throw new ForbiddenException();
        if (
          requested === 'APPROVED' &&
          user.role === 'HR_ADMIN' &&
          record.employee.managerId &&
          record.status !== 'WAITING_HR_APPROVAL'
        )
          throw new ConflictException(
            'Pengajuan masih menunggu persetujuan atasan.',
          );
        const status: LeaveStatus =
          user.role === 'MANAGER' && requested === 'APPROVED'
            ? 'WAITING_HR_APPROVAL'
            : requested;
        if (status === 'APPROVED') {
          const days =
            Math.floor(
              (record.endDate.getTime() - record.startDate.getTime()) /
                86400000,
            ) + 1;
          const year = record.startDate.getUTCFullYear();
          await tx.leaveBalance.upsert({
            where: {
              tenantId_employeeId_leaveType_year: {
                tenantId,
                employeeId: record.employeeId,
                leaveType: record.leaveType,
                year,
              },
            },
            create: {
              tenantId,
              employeeId: record.employeeId,
              leaveType: record.leaveType,
              year,
              balance: 12,
            },
            update: {},
            select: { id: true },
          });
          const balance = await tx.leaveBalance.updateMany({
            where: {
              tenantId,
              employeeId: record.employeeId,
              leaveType: record.leaveType,
              year,
              balance: { gte: days },
            },
            data: { balance: { decrement: days } },
          });
          if (balance.count !== 1)
            throw new UnprocessableEntityException(
              'Saldo cuti tidak mencukupi.',
            );
        }
        const result = await tx.leaveRequest.update({
          where: { id, tenantId, deletedAt: null, status: record.status },
          data: { status, approvedBy: user.userId },
          select: LEAVE_SELECT,
        });
        await tx.auditLog.create({
          data: {
            tenantId,
            actorId: user.userId,
            action: 'REVIEW_LEAVE_' + status,
            entity: id,
          },
          select: { id: true },
        });
        return result;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async getBalance(user: AuthUser, query: ResourceQueryDto) {
    const tenantId = this.access.tenant(user, query.tenantId);
    const employeeId = query.employeeId ?? user.employeeId;
    if (!employeeId) throw new BadRequestException('Karyawan wajib dipilih.');
    await this.access.employee(user, employeeId);
    const year = new Date().getUTCFullYear();
    return this.prisma.leaveBalance.upsert({
      where: {
        tenantId_employeeId_leaveType_year: {
          tenantId,
          employeeId,
          leaveType: 'Cuti Tahunan',
          year,
        },
      },
      create: {
        tenantId,
        employeeId,
        leaveType: 'Cuti Tahunan',
        year,
        balance: 12,
      },
      update: {},
      select: {
        id: true,
        employeeId: true,
        leaveType: true,
        year: true,
        balance: true,
      },
    });
  }

  async remove(user: AuthUser, id: string) {
    const tenantId = this.access.tenant(user);
    const record = await this.prisma.leaveRequest.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
        employee: this.access.employeeScope(user),
      },
      select: { id: true, employeeId: true, status: true },
    });
    if (!record) throw new NotFoundException('Pengajuan cuti tidak ditemukan.');
    if (record.status !== 'PENDING')
      throw new ConflictException(
        'Pengajuan yang sudah diproses tidak dapat dihapus.',
      );
    if (
      !HR_ROLES.some((role) => role === user.role) &&
      record.employeeId !== user.employeeId
    )
      throw new ForbiddenException();
    return this.prisma.leaveRequest.update({
      where: { id, tenantId, deletedAt: null, status: 'PENDING' },
      data: { deletedAt: new Date() },
      select: { id: true },
    });
  }
}
