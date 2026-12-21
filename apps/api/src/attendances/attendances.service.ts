import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cahyodev/database';
import { PrismaService } from '../prisma/prisma.service';
import {
  AccessService,
  EMPLOYEE_SUMMARY,
  HR_ROLES,
} from '../common/access.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import type { CreateAttendanceDto } from './dto/create-attendance.dto';
import type { UpdateAttendanceDto } from './dto/update-attendance.dto';

const ATTENDANCE_SELECT = {
  id: true,
  tenantId: true,
  employeeId: true,
  date: true,
  checkIn: true,
  checkOut: true,
  status: true,
  location: true,
  employee: { select: EMPLOYEE_SUMMARY },
} satisfies Prisma.AttendanceSelect;

@Injectable()
export class AttendancesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async create(user: AuthUser, input: CreateAttendanceDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    await this.access.assertActiveSubscription(tenantId);
    const employeeId = input.employeeId ?? user.employeeId;
    const isHr = HR_ROLES.some((role) => role === user.role);
    if (!employeeId) throw new BadRequestException('Karyawan wajib dipilih.');
    if (!isHr && employeeId !== user.employeeId)
      throw new ForbiddenException(
        'Anda hanya dapat mencatat kehadiran sendiri.',
      );
    await this.access.employee(user, employeeId);
    const now = new Date();
    const checkIn = isHr && input.checkIn ? new Date(input.checkIn) : now;
    const hour = (checkIn.getUTCHours() + 7) % 24;
    const status =
      hour > 9 || (hour === 9 && checkIn.getUTCMinutes() > 15)
        ? 'LATE'
        : 'PRESENT';
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.attendance.create({
        data: {
          tenantId,
          employeeId,
          date: isHr
            ? new Date(input.date)
            : new Date(now.toISOString().slice(0, 10)),
          checkIn,
          checkOut: isHr && input.checkOut ? new Date(input.checkOut) : null,
          status: isHr ? (input.status ?? status) : status,
          location: input.location,
        },
        select: ATTENDANCE_SELECT,
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'CREATE_ATTENDANCE',
          entity: result.id,
        },
        select: { id: true },
      });
      return result;
    });
  }

  async findAll(user: AuthUser, query: ResourceQueryDto) {
    const tenantId = this.access.tenant(user, query.tenantId);
    const where = {
      tenantId,
      deletedAt: null,
      employee: this.access.employeeScope(user, query.employeeId),
    };
    const [data, total] = await Promise.all([
      this.prisma.attendance.findMany({
        where,
        select: ATTENDANCE_SELECT,
        ...pageArgs(query),
        orderBy: [{ date: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.attendance.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }

  async update(user: AuthUser, id: string, input: UpdateAttendanceDto) {
    const tenantId = this.access.tenant(user);
    const isHr = HR_ROLES.some((role) => role === user.role);
    if (!isHr && Object.keys(input).some((key) => key !== 'checkOut'))
      throw new ForbiddenException(
        'Anda hanya dapat mencatat waktu pulang sendiri.',
      );
    const record = await this.prisma.attendance.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
        employee: this.access.employeeScope(user),
      },
      select: ATTENDANCE_SELECT,
    });
    if (!record) throw new NotFoundException('Data kehadiran tidak ditemukan.');
    if (!isHr && record.employeeId !== user.employeeId)
      throw new ForbiddenException();
    if (!isHr && (!record.checkIn || record.checkOut || !input.checkOut))
      throw new ConflictException(
        'Kehadiran ini tidak dapat dicatat pulang kembali.',
      );
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.attendance.update({
        where: {
          id,
          tenantId,
          deletedAt: null,
          ...(!isHr ? { checkOut: null } : {}),
        },
        data: isHr
          ? {
              ...input,
              date: input.date ? new Date(input.date) : undefined,
              checkIn: input.checkIn ? new Date(input.checkIn) : undefined,
              checkOut: input.checkOut ? new Date(input.checkOut) : undefined,
            }
          : { checkOut: new Date() },
        select: ATTENDANCE_SELECT,
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'UPDATE_ATTENDANCE',
          entity: id,
        },
        select: { id: true },
      });
      return result;
    });
  }

  async remove(user: AuthUser, id: string) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    return this.prisma.attendance.update({
      where: { id, tenantId, deletedAt: null },
      data: { deletedAt: new Date() },
      select: { id: true },
    });
  }
}
