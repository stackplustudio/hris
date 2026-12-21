import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService, HR_ROLES } from '../common/access.service';
import { resolveWorkDate } from '../attendances/geofence';
import type { AuthUser } from '../auth/auth-user';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}
  async getDashboardStats(user: AuthUser, requestedTenant?: string) {
    const tenantId = this.access.tenant(user, requestedTenant);
    const employee = this.access.employeeScope(user);
    const today = resolveWorkDate(new Date(), 'Asia/Jakarta');
    const [totalEmployees, pendingLeaves, attendance, recentAuditLogs] =
      await Promise.all([
        this.prisma.employee.count({ where: employee }),
        this.prisma.leaveRequest.count({
          where: {
            tenantId,
            deletedAt: null,
            employee,
            status: { in: ['PENDING', 'WAITING_HR_APPROVAL'] },
          },
        }),
        this.prisma.attendance.groupBy({
          by: ['status'],
          where: { tenantId, deletedAt: null, employee, date: today },
          _count: { _all: true },
        }),
        HR_ROLES.some((role) => role === user.role)
          ? this.prisma.auditLog.findMany({
              where: { tenantId },
              select: {
                id: true,
                action: true,
                entity: true,
                actorId: true,
                timestamp: true,
              },
              take: 6,
              skip: 0,
              orderBy: [{ timestamp: 'desc' }, { id: 'asc' }],
            })
          : Promise.resolve([]),
      ]);
    const count = (status: string) =>
      attendance.find((item) => item.status === status)?._count._all ?? 0;
    return {
      totalEmployees,
      pendingLeaves,
      present: count('PRESENT'),
      late: count('LATE'),
      absent: count('ABSENT'),
      recentAuditLogs,
    };
  }
}
