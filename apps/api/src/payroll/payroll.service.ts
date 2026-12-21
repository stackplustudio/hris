import {
  BadRequestException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@cahyodev/database';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService, EMPLOYEE_SUMMARY } from '../common/access.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import type { GeneratePayrollDto } from './dto/payroll.dto';

const PAYROLL_SELECT = {
  id: true,
  tenantId: true,
  employeeId: true,
  period: true,
  basicSalary: true,
  allowance: true,
  deduction: true,
  netSalary: true,
  basicSalaryRupiah: true,
  allowanceRupiah: true,
  deductionRupiah: true,
  netSalaryRupiah: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  employee: { select: EMPLOYEE_SUMMARY },
} satisfies Prisma.PayrollSelect;

@Injectable()
export class PayrollService {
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
      deletedAt: null,
      ...(self ? { employeeId: user.employeeId as string } : {}),
      employee: { tenantId, deletedAt: null },
    };
    const [data, total] = await Promise.all([
      this.prisma.payroll.findMany({
        where,
        select: PAYROLL_SELECT,
        ...pageArgs(query),
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.payroll.count({ where }),
    ]);
    return {
      data: data.map((row) => ({
        ...row,
        basicSalary: row.basicSalaryRupiah?.toString() ?? row.basicSalary,
        allowance: row.allowanceRupiah?.toString() ?? row.allowance,
        deduction: row.deductionRupiah?.toString() ?? row.deduction,
        netSalary: row.netSalaryRupiah?.toString() ?? row.netSalary,
      })),
      meta: pageMeta(total, query),
    };
  }
  async generateMonthly(
    user: AuthUser,
    input: GeneratePayrollDto,
  ): Promise<never> {
    const tenantId = this.access.tenant(user, input.tenantId);
    await this.access.assertActiveSubscription(tenantId);
    // Job titles cannot establish an employee's salary or statutory deductions.
    throw new UnprocessableEntityException({
      code: 'PAYROLL_ENGINE_NOT_READY',
      message:
        'Payroll belum dapat dihitung. Lengkapi fondasi gaji dan mesin perhitungan pada modul payroll.',
    });
  }
}
