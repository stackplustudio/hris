import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { AccessService, HR_ROLES } from '../common/access.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateOvertimeDto, DecideOvertimeDto } from './dto/overtime.dto';
import { calculateOvertimePayRupiah } from './overtime-calculator';

@Injectable()
export class OvertimeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  private serialize<T extends { calculatedPayRupiah?: bigint | null }>(row: T) {
    return {
      ...row,
      calculatedPayRupiah: row.calculatedPayRupiah?.toString() ?? '0',
    };
  }

  async create(user: AuthUser, input: CreateOvertimeDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    await this.access.assertActiveSubscription(tenantId);
    const isHr = HR_ROLES.some((role) => role === user.role);
    const employeeId = input.employeeId ?? user.employeeId;
    if (!employeeId) {
      throw new BadRequestException('Profil karyawan wajib tersedia.');
    }
    if (!isHr && employeeId !== user.employeeId) {
      throw new ForbiddenException(
        'Anda hanya dapat mengajukan lembur untuk diri sendiri.',
      );
    }
    await this.access.employee(user, employeeId);

    const created = await this.prisma.overtimeRequest.create({
      data: {
        tenantId,
        employeeId,
        date: new Date(input.date),
        hours: input.hours,
        dayType: input.dayType ?? 'WORKDAY',
        reason: input.reason,
        status: 'PENDING',
      },
      include: {
        employee: { select: { id: true, fullName: true, position: true } },
      },
    });
    return this.serialize(created);
  }

  async findAll(user: AuthUser, query: ResourceQueryDto) {
    const tenantId = this.access.tenant(user, query.tenantId);
    const where = {
      tenantId,
      deletedAt: null,
      employee: this.access.employeeScope(user, query.employeeId),
    };
    const [data, total] = await Promise.all([
      this.prisma.overtimeRequest.findMany({
        where,
        include: {
          employee: { select: { id: true, fullName: true, position: true } },
        },
        ...pageArgs(query),
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.overtimeRequest.count({ where }),
    ]);
    return {
      data: data.map((row) => this.serialize(row)),
      meta: pageMeta(total, query),
    };
  }

  async decide(user: AuthUser, id: string, input: DecideOvertimeDto) {
    const tenantId = this.access.tenant(user);
    const isHr = HR_ROLES.some((role) => role === user.role);
    if (!isHr && user.role !== 'MANAGER') {
      throw new ForbiddenException(
        'Hanya manajer atau HR yang dapat memproses pengajuan lembur.',
      );
    }
    const existing = await this.prisma.overtimeRequest.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
        employee: this.access.employeeScope(user),
      },
      include: {
        employee: { select: { id: true, baseSalaryRupiah: true } },
      },
    });
    if (!existing) {
      throw new NotFoundException('Pengajuan lembur tidak ditemukan.');
    }
    if (existing.employeeId === user.employeeId) {
      throw new ForbiddenException(
        'Anda tidak dapat menyetujui pengajuan lembur sendiri.',
      );
    }
    if (existing.status !== 'PENDING') {
      throw new ConflictException('Pengajuan lembur sudah diproses.');
    }

    const calculatedPay = input.approve
      ? BigInt(
          calculateOvertimePayRupiah({
            baseSalaryRupiah: existing.employee.baseSalaryRupiah,
            hours: existing.hours,
            dayType: existing.dayType,
          }),
        )
      : BigInt(0);

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.overtimeRequest.update({
        where: { id },
        data: {
          status: input.approve ? 'APPROVED' : 'REJECTED',
          approvedById: user.userId,
          decidedAt: new Date(),
          calculatedPayRupiah: calculatedPay,
        },
        include: {
          employee: { select: { id: true, fullName: true, position: true } },
        },
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: input.approve ? 'APPROVE_OVERTIME' : 'REJECT_OVERTIME',
          entity: id,
        },
      });
      return row;
    });
    return this.serialize(updated);
  }
}
