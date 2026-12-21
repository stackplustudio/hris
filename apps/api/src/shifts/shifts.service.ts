import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { AccessService, HR_ROLES } from '../common/access.service';
import { pageArgs, pageMeta, PageQueryDto } from '../common/query.dto';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AssignShiftDto,
  CreateShiftDto,
  CreateShiftSwapDto,
  DecideShiftSwapDto,
} from './dto/shift.dto';

@Injectable()
export class ShiftsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async createShift(user: AuthUser, input: CreateShiftDto) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    await this.access.assertActiveSubscription(tenantId);
    const crossesMidnight =
      input.crossesMidnight ?? input.endTime < input.startTime;
    return this.prisma.shift.create({
      data: {
        tenantId,
        name: input.name,
        type: input.type ?? 'MORNING',
        startTime: input.startTime,
        endTime: input.endTime,
        lateGracePeriodMinutes: input.lateGracePeriodMinutes ?? 15,
        crossesMidnight,
        isFlexible: input.isFlexible ?? input.type === 'FLEXIBLE',
      },
    });
  }

  async listShifts(user: AuthUser, query: PageQueryDto) {
    const tenantId = this.access.tenant(user);
    const where = { tenantId };
    const [data, total] = await Promise.all([
      this.prisma.shift.findMany({
        where,
        ...pageArgs(query),
        orderBy: { startTime: 'asc' },
      }),
      this.prisma.shift.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }

  async assignShift(user: AuthUser, input: AssignShiftDto) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    await this.access.employee(user, input.employeeId);
    const shift = await this.prisma.shift.findFirst({
      where: { id: input.shiftId, tenantId },
      select: { id: true },
    });
    if (!shift) throw new NotFoundException('Shift tidak ditemukan.');
    return this.prisma.shiftAssignment.create({
      data: {
        tenantId,
        employeeId: input.employeeId,
        shiftId: input.shiftId,
        effectiveDate: new Date(input.effectiveDate),
        endDate: input.endDate ? new Date(input.endDate) : null,
      },
    });
  }

  async listAssignments(user: AuthUser, query: PageQueryDto) {
    const tenantId = this.access.tenant(user);
    const where = {
      tenantId,
      employee: this.access.employeeScope(user),
    };
    const [data, total] = await Promise.all([
      this.prisma.shiftAssignment.findMany({
        where,
        include: {
          shift: true,
          employee: { select: { id: true, fullName: true } },
        },
        ...pageArgs(query),
        orderBy: { effectiveDate: 'desc' },
      }),
      this.prisma.shiftAssignment.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }

  async createSwap(user: AuthUser, input: CreateShiftSwapDto) {
    const tenantId = this.access.tenant(user);
    if (!user.employeeId) {
      throw new ForbiddenException('Profil karyawan tidak tersedia.');
    }
    if (input.targetEmployeeId === user.employeeId) {
      throw new BadRequestException(
        'Tidak dapat menukar shift dengan diri sendiri.',
      );
    }
    const [target, reqShift, tgtShift] = await Promise.all([
      this.prisma.employee.findFirst({
        where: { id: input.targetEmployeeId, tenantId, deletedAt: null },
        select: { id: true },
      }),
      this.prisma.shift.findFirst({
        where: { id: input.requesterShiftId, tenantId },
        select: { id: true },
      }),
      this.prisma.shift.findFirst({
        where: { id: input.targetShiftId, tenantId },
        select: { id: true },
      }),
    ]);
    if (!target || !reqShift || !tgtShift) {
      throw new NotFoundException(
        'Karyawan tujuan atau shift tidak ditemukan.',
      );
    }

    const swapDate = new Date(input.swapDate);
    const conflict = await this.prisma.shiftSwapRequest.findFirst({
      where: {
        tenantId,
        swapDate,
        status: { in: ['PENDING_TARGET', 'PENDING_MANAGER', 'APPROVED'] },
        OR: [
          { requesterId: user.employeeId },
          { targetEmployeeId: user.employeeId },
          { requesterId: input.targetEmployeeId },
          { targetEmployeeId: input.targetEmployeeId },
        ],
      },
      select: { id: true },
    });
    if (conflict) {
      throw new ConflictException({
        code: 'SHIFT_SWAP_CONFLICT',
        message: 'Sudah ada pengajuan tukar shift aktif pada tanggal tersebut.',
      });
    }

    return this.prisma.shiftSwapRequest.create({
      data: {
        tenantId,
        requesterId: user.employeeId,
        targetEmployeeId: input.targetEmployeeId,
        requesterShiftId: input.requesterShiftId,
        targetShiftId: input.targetShiftId,
        swapDate,
        reason: input.reason,
        status: 'PENDING_TARGET',
      },
    });
  }

  async respondSwap(user: AuthUser, id: string, input: DecideShiftSwapDto) {
    const tenantId = this.access.tenant(user);
    const swap = await this.prisma.shiftSwapRequest.findFirst({
      where: { id, tenantId },
    });
    if (!swap)
      throw new NotFoundException('Pengajuan tukar shift tidak ditemukan.');
    if (swap.targetEmployeeId !== user.employeeId) {
      throw new ForbiddenException(
        'Hanya rekan tujuan yang dapat merespons tukar shift ini.',
      );
    }
    if (swap.status !== 'PENDING_TARGET') {
      throw new ConflictException('Pengajuan tukar shift sudah diproses.');
    }
    return this.prisma.shiftSwapRequest.update({
      where: { id },
      data: {
        status: input.approve ? 'PENDING_MANAGER' : 'REJECTED',
        decidedAt: input.approve ? null : new Date(),
      },
    });
  }

  async approveSwap(user: AuthUser, id: string, input: DecideShiftSwapDto) {
    const tenantId = this.access.tenant(user);
    const isHr = HR_ROLES.some((role) => role === user.role);
    if (!isHr && user.role !== 'MANAGER') {
      throw new ForbiddenException(
        'Hanya manajer atau HR yang dapat menyetujui tukar shift.',
      );
    }
    const swap = await this.prisma.shiftSwapRequest.findFirst({
      where: { id, tenantId },
    });
    if (!swap)
      throw new NotFoundException('Pengajuan tukar shift tidak ditemukan.');
    if (
      swap.requesterId === user.employeeId ||
      swap.targetEmployeeId === user.employeeId
    ) {
      throw new ForbiddenException(
        'Tidak dapat menyetujui pengajuan tukar shift sendiri.',
      );
    }
    if (swap.status !== 'PENDING_MANAGER') {
      throw new ConflictException(
        'Tukar shift harus disetujui rekan tujuan terlebih dahulu.',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.shiftSwapRequest.update({
        where: { id },
        data: {
          status: input.approve ? 'APPROVED' : 'REJECTED',
          approvedById: user.userId,
          decidedAt: new Date(),
        },
      });
      if (input.approve) {
        await tx.shiftAssignment.createMany({
          data: [
            {
              tenantId,
              employeeId: swap.requesterId,
              shiftId: swap.targetShiftId,
              effectiveDate: swap.swapDate,
              endDate: swap.swapDate,
            },
            {
              tenantId,
              employeeId: swap.targetEmployeeId,
              shiftId: swap.requesterShiftId,
              effectiveDate: swap.swapDate,
              endDate: swap.swapDate,
            },
          ],
        });
      }
      return updated;
    });
  }

  async listSwaps(user: AuthUser, query: PageQueryDto) {
    const tenantId = this.access.tenant(user);
    const isHr = HR_ROLES.some((role) => role === user.role);
    const where =
      isHr || user.role === 'MANAGER'
        ? { tenantId }
        : {
            tenantId,
            OR: [
              { requesterId: user.employeeId ?? '' },
              { targetEmployeeId: user.employeeId ?? '' },
            ],
          };
    const [data, total] = await Promise.all([
      this.prisma.shiftSwapRequest.findMany({
        where,
        ...pageArgs(query),
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.shiftSwapRequest.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }
}
