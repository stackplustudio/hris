import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cahyodev/database';
import type { AuthUser } from '../auth/auth-user';
import { evaluateSubscriptionStatus } from '../billing/subscription-plans';
import { PrismaService } from '../prisma/prisma.service';

export const HR_ROLES = ['COMPANY_ADMIN', 'HR_ADMIN'] as const;
export const EMPLOYEE_SUMMARY = {
  id: true,
  fullName: true,
  position: true,
} satisfies Prisma.EmployeeSelect;

@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}
  tenant(user: AuthUser, requested?: string): string {
    if (
      !user.tenantId ||
      user.role === 'SUPER_ADMIN' ||
      (requested && requested !== user.tenantId)
    )
      throw new ForbiddenException({
        code: 'TENANT_ACCESS_DENIED',
        message: 'Anda tidak memiliki akses ke perusahaan ini.',
      });
    return user.tenantId;
  }
  employeeScope(
    user: AuthUser,
    employeeId?: string,
  ): Prisma.EmployeeWhereInput {
    const tenantId = this.tenant(user);
    const base = {
      tenantId,
      deletedAt: null,
      ...(employeeId ? { id: employeeId } : {}),
    };
    if (
      HR_ROLES.some((role) => role === user.role) ||
      user.role === 'FINANCE_ADMIN'
    )
      return base;
    if (!user.employeeId)
      throw new ForbiddenException('Profil karyawan tidak tersedia.');
    if (user.role === 'MANAGER')
      return {
        ...base,
        OR: [{ id: user.employeeId }, { managerId: user.employeeId }],
      };
    return { ...base, AND: [{ id: user.employeeId }] };
  }
  async employee(user: AuthUser, id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: this.employeeScope(user, id),
      select: {
        ...EMPLOYEE_SUMMARY,
        tenantId: true,
        userId: true,
        managerId: true,
      },
    });
    if (!employee)
      throw new NotFoundException('Data karyawan tidak ditemukan.');
    return employee;
  }
  assertSelfOrAdmin(user: AuthUser, userId: string): void {
    if (user.userId !== userId && !HR_ROLES.some((role) => role === user.role))
      throw new ForbiddenException({
        code: 'ACCESS_DENIED',
        message: 'Anda hanya dapat mengakses akun sendiri.',
      });
  }
  assertHr(user: AuthUser): void {
    if (!HR_ROLES.some((role) => role === user.role))
      throw new ForbiddenException('Tindakan ini memerlukan akses admin HR.');
  }
  async assertActiveSubscription(
    tenantId: string,
    now: Date = new Date(),
  ): Promise<void> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: {
        plan: true,
        isActive: true,
        deletedAt: true,
        trialEndsAt: true,
        subscriptionEnd: true,
      },
    });
    if (!tenant) {
      throw new NotFoundException('Perusahaan tidak ditemukan.');
    }
    const evaluated = evaluateSubscriptionStatus(tenant, now);
    if (evaluated.isExpired) {
      throw new HttpException(
        {
          code: 'SUBSCRIPTION_EXPIRED',
          message:
            'Masa langganan atau uji coba perusahaan telah berakhir. Silakan perpanjang paket Anda.',
          expiresAt: evaluated.expiresAt,
        },
        HttpStatus.PAYMENT_REQUIRED,
      );
    }
  }
}
