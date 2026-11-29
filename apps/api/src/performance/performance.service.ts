import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@cahyodev/database';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService, EMPLOYEE_SUMMARY } from '../common/access.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import type { CreateGoalDto } from './dto/performance.dto';

const GOAL_SELECT = {
  id: true,
  tenantId: true,
  employeeId: true,
  period: true,
  objective: true,
  score: true,
  status: true,
  createdAt: true,
  employee: { select: EMPLOYEE_SUMMARY },
} satisfies Prisma.PerformanceGoalSelect;

@Injectable()
export class PerformanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}
  async findAll(user: AuthUser, query: ResourceQueryDto, self = false) {
    const tenantId = this.access.tenant(user, query.tenantId);
    if (self && !user.employeeId)
      throw new BadRequestException('Profil karyawan tidak tersedia.');
    const where = {
      tenantId,
      ...(self ? { employeeId: user.employeeId as string } : {}),
      employee: this.access.employeeScope(user, query.employeeId),
    };
    const [data, total] = await Promise.all([
      this.prisma.performanceGoal.findMany({
        where,
        select: GOAL_SELECT,
        ...pageArgs(query),
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.performanceGoal.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }
  async createGoal(user: AuthUser, input: CreateGoalDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    await this.access.employee(user, input.employeeId);
    return this.prisma.performanceGoal.create({
      data: {
        tenantId,
        employeeId: input.employeeId,
        period: input.period,
        objective: input.objective,
      },
      select: GOAL_SELECT,
    });
  }
  async updateScore(user: AuthUser, id: string, score: number) {
    const tenantId = this.access.tenant(user);
    const goal = await this.prisma.performanceGoal.findFirst({
      where: { id, tenantId, employee: this.access.employeeScope(user) },
      select: { id: true, employeeId: true },
    });
    if (!goal) throw new NotFoundException('Target kinerja tidak ditemukan.');
    if (user.role === 'MANAGER' && goal.employeeId === user.employeeId)
      throw new ForbiddenException(
        'Penilaian sendiri harus dilakukan pejabat lain.',
      );
    const status =
      score >= 90
        ? 'EXCELLENT'
        : score >= 75
          ? 'GOOD'
          : score >= 60
            ? 'AVERAGE'
            : 'POOR';
    return this.prisma.performanceGoal.update({
      where: { id, tenantId },
      data: { score, status },
      select: GOAL_SELECT,
    });
  }
}
