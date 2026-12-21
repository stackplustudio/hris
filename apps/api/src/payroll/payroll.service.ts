import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@cahyodev/database';
import { PrismaService } from '../prisma/prisma.service';
import {
  AccessService,
  EMPLOYEE_SUMMARY,
  HR_ROLES,
} from '../common/access.service';
import { EncryptionService } from '../common/encryption.service';
import { StorageService } from '../common/storage.service';
import { pageArgs, pageMeta } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import {
  type ExportPayrollQueryDto,
  type GeneratePayrollDto,
  type PayrollQueryDto,
  parsePayrollPeriod,
} from './dto/payroll.dto';
import { calculateBpjs } from './bpjs-calculator';
import {
  calculateDecemberPasal17Pph21,
  calculateMonthlyTerPph21,
} from './pph21-calculator';
import { buildBankExport } from './bank-export';
import { generateEncryptedPayslipPdf } from './payslip-pdf';

const PAYROLL_SELECT = {
  id: true,
  tenantId: true,
  employeeId: true,
  period: true,
  periodMonth: true,
  periodYear: true,
  basicSalary: true,
  allowance: true,
  deduction: true,
  netSalary: true,
  basicSalaryRupiah: true,
  allowanceRupiah: true,
  deductionRupiah: true,
  netSalaryRupiah: true,
  overtimePayRupiah: true,
  grossSalaryRupiah: true,
  bpjsKesehatanCoRupiah: true,
  bpjsKesehatanEmpRupiah: true,
  bpjsTkCoRupiah: true,
  bpjsTkEmpRupiah: true,
  pph21AmountRupiah: true,
  rateVersion: true,
  calculationTrace: true,
  isPublished: true,
  publishedAt: true,
  companyApprovedById: true,
  companyApprovedAt: true,
  financeValidatedById: true,
  financeValidatedAt: true,
  paidAt: true,
  slipObjectPath: true,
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
    @Optional() private readonly encryption?: EncryptionService,
    @Optional() private readonly storage?: StorageService,
  ) {}

  private serialize<
    T extends {
      basicSalary: number;
      allowance: number;
      deduction: number;
      netSalary: number;
      basicSalaryRupiah?: bigint | null;
      allowanceRupiah?: bigint | null;
      deductionRupiah?: bigint | null;
      netSalaryRupiah?: bigint | null;
      overtimePayRupiah?: bigint | null;
      grossSalaryRupiah?: bigint | null;
      bpjsKesehatanCoRupiah?: bigint | null;
      bpjsKesehatanEmpRupiah?: bigint | null;
      bpjsTkCoRupiah?: bigint | null;
      bpjsTkEmpRupiah?: bigint | null;
      pph21AmountRupiah?: bigint | null;
    },
  >(row: T) {
    return {
      ...row,
      basicSalary: row.basicSalaryRupiah?.toString() ?? row.basicSalary,
      allowance: row.allowanceRupiah?.toString() ?? row.allowance,
      deduction: row.deductionRupiah?.toString() ?? row.deduction,
      netSalary: row.netSalaryRupiah?.toString() ?? row.netSalary,
      overtimePayRupiah: row.overtimePayRupiah?.toString() ?? '0',
      grossSalaryRupiah: row.grossSalaryRupiah?.toString() ?? '0',
      bpjsKesehatanCoRupiah: row.bpjsKesehatanCoRupiah?.toString() ?? '0',
      bpjsKesehatanEmpRupiah: row.bpjsKesehatanEmpRupiah?.toString() ?? '0',
      bpjsTkCoRupiah: row.bpjsTkCoRupiah?.toString() ?? '0',
      bpjsTkEmpRupiah: row.bpjsTkEmpRupiah?.toString() ?? '0',
      pph21AmountRupiah: row.pph21AmountRupiah?.toString() ?? '0',
    };
  }

  async findAll(user: AuthUser, query: PayrollQueryDto, self = false) {
    const tenantId = this.access.tenant(user, query.tenantId);
    if (self && !user.employeeId)
      throw new BadRequestException('Profil karyawan tidak tersedia.');
    const where: Prisma.PayrollWhereInput = {
      tenantId,
      deletedAt: null,
      ...(self
        ? { employeeId: user.employeeId as string, isPublished: true }
        : {}),
      ...(query.periodMonth ? { periodMonth: query.periodMonth } : {}),
      ...(query.periodYear ? { periodYear: query.periodYear } : {}),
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
      data: data.map((row) => this.serialize(row)),
      meta: pageMeta(total, query),
    };
  }

  async generateMonthly(user: AuthUser, input: GeneratePayrollDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    await this.access.assertActiveSubscription(tenantId);
    const { periodMonth, periodYear, periodLabel } = parsePayrollPeriod(input);

    const periodStart = new Date(Date.UTC(periodYear, periodMonth - 1, 1));
    const periodEnd = new Date(Date.UTC(periodYear, periodMonth, 1));

    const [
      taxConfig,
      employees,
      components,
      approvedOvertimes,
      existingPayrolls,
    ] = await Promise.all([
      this.prisma.taxBpjsConfig.findUnique({ where: { tenantId } }),
      this.prisma.employee.findMany({
        where: {
          tenantId,
          deletedAt: null,
          employmentStatus: { not: 'RESIGNED' },
        },
        select: {
          id: true,
          fullName: true,
          ptkpStatus: true,
          baseSalaryRupiah: true,
        },
      }),
      this.prisma.payrollComponent.findMany({ where: { tenantId } }),
      this.prisma.overtimeRequest.findMany({
        where: {
          tenantId,
          deletedAt: null,
          status: 'APPROVED',
          date: { gte: periodStart, lt: periodEnd },
        },
        select: {
          id: true,
          employeeId: true,
          calculatedPayRupiah: true,
        },
      }),
      this.prisma.payroll.findMany({
        where: {
          tenantId,
          deletedAt: null,
          periodYear,
          periodMonth,
        },
        select: { id: true, employeeId: true, status: true },
      }),
    ]);

    const ytdPayrolls =
      periodMonth === 12
        ? await this.prisma.payroll.findMany({
            where: {
              tenantId,
              deletedAt: null,
              periodYear,
              periodMonth: { lt: 12 },
            },
            select: {
              employeeId: true,
              grossSalaryRupiah: true,
              bpjsKesehatanEmpRupiah: true,
              bpjsTkEmpRupiah: true,
              pph21AmountRupiah: true,
            },
          })
        : [];

    let fixedAllowance = 0;
    let fixedDeduction = 0;
    for (const comp of components) {
      const amt = Number(comp.amountRupiah ?? Math.round(comp.amount));
      if (comp.type === 'ALLOWANCE') fixedAllowance += amt;
      else if (comp.type === 'DEDUCTION') fixedDeduction += amt;
    }

    const overtimeByEmp = new Map<string, { total: number; ids: string[] }>();
    for (const ot of approvedOvertimes) {
      const prev = overtimeByEmp.get(ot.employeeId) ?? { total: 0, ids: [] };
      prev.total += Number(ot.calculatedPayRupiah ?? 0n);
      prev.ids.push(ot.id);
      overtimeByEmp.set(ot.employeeId, prev);
    }

    const existingByEmp = new Map(
      existingPayrolls.map((p) => [p.employeeId, p]),
    );
    const rateVersion = taxConfig?.rateVersion ?? 'PMK-168-2023-v1';

    let createdCount = 0;
    let updatedCount = 0;
    let skippedLockedCount = 0;

    await this.prisma.$transaction(async (tx) => {
      for (const emp of employees) {
        const existing = existingByEmp.get(emp.id);
        if (existing && existing.status !== 'DRAFT') {
          skippedLockedCount += 1;
          continue;
        }

        const baseSalary = Number(emp.baseSalaryRupiah);
        const ot = overtimeByEmp.get(emp.id) ?? { total: 0, ids: [] };
        const bpjs = calculateBpjs(baseSalary, {
          bpjsKesehatanCoRate: taxConfig?.bpjsKesehatanCoRate,
          bpjsKesehatanEmpRate: taxConfig?.bpjsKesehatan,
          bpjsKesehatanCapRupiah: taxConfig
            ? Number(taxConfig.bpjsKesehatanCapRupiah)
            : undefined,
          bpjsJkkRate: taxConfig?.bpjsJkkRate,
          bpjsJkmRate: taxConfig?.bpjsJkmRate,
          bpjsJhtCoRate: taxConfig?.bpjsJhtCoRate,
          bpjsJhtEmpRate: taxConfig?.bpjsJhtEmpRate,
          bpjsJpCoRate: taxConfig?.bpjsJpCoRate,
          bpjsJpEmpRate: taxConfig?.bpjsJpEmpRate,
          bpjsJpCapRupiah: taxConfig
            ? Number(taxConfig.bpjsJpCapRupiah)
            : undefined,
        });

        const cashGross = baseSalary + ot.total + fixedAllowance;
        const taxGrossMonthly = cashGross + bpjs.taxableEmployerBenefitRupiah;

        let taxResult: Record<string, unknown>;
        let pph21Amount = 0;
        if (periodMonth === 12) {
          const empYtd = ytdPayrolls.filter((y) => y.employeeId === emp.id);
          const ytdGross = empYtd.reduce(
            (sum, y) => sum + Number(y.grossSalaryRupiah),
            0,
          );
          const ytdBpjsEmp = empYtd.reduce(
            (sum, y) =>
              sum +
              Number(y.bpjsKesehatanEmpRupiah) +
              Number(y.bpjsTkEmpRupiah),
            0,
          );
          const ytdWithheld = empYtd.reduce(
            (sum, y) => sum + Number(y.pph21AmountRupiah),
            0,
          );
          const decCalc = calculateDecemberPasal17Pph21({
            ptkpStatus: emp.ptkpStatus,
            annualGrossRupiah: ytdGross + taxGrossMonthly,
            annualBpjsEmployeeRupiah:
              ytdBpjsEmp + bpjs.totalEmployeeDeductionRupiah,
            janToNovWithheldRupiah: ytdWithheld,
            monthsWorked: empYtd.length + 1,
          });
          pph21Amount = decCalc.taxRupiah;
          taxResult = decCalc;
        } else {
          const terCalc = calculateMonthlyTerPph21({
            ptkpStatus: emp.ptkpStatus,
            grossMonthlyRupiah: taxGrossMonthly,
          });
          pph21Amount = terCalc.taxRupiah;
          taxResult = terCalc;
        }

        const totalDeduction =
          fixedDeduction + bpjs.totalEmployeeDeductionRupiah + pph21Amount;
        const netSalary = Math.max(0, cashGross - totalDeduction);

        const data = {
          period: periodLabel,
          basicSalary: baseSalary,
          allowance: fixedAllowance,
          deduction: totalDeduction,
          netSalary,
          basicSalaryRupiah: BigInt(baseSalary),
          allowanceRupiah: BigInt(fixedAllowance),
          deductionRupiah: BigInt(totalDeduction),
          netSalaryRupiah: BigInt(netSalary),
          overtimePayRupiah: BigInt(ot.total),
          grossSalaryRupiah: BigInt(taxGrossMonthly),
          bpjsKesehatanCoRupiah: BigInt(bpjs.kesehatanCoRupiah),
          bpjsKesehatanEmpRupiah: BigInt(bpjs.kesehatanEmpRupiah),
          bpjsTkCoRupiah: BigInt(bpjs.tkCoTotalRupiah),
          bpjsTkEmpRupiah: BigInt(bpjs.tkEmpTotalRupiah),
          pph21AmountRupiah: BigInt(pph21Amount),
          rateVersion,
          calculationTrace: {
            rateVersion,
            overtimeIds: ot.ids,
            bpjs,
            tax: taxResult,
          } as Prisma.InputJsonValue,
        };

        if (existing) {
          await tx.payroll.update({ where: { id: existing.id }, data });
          updatedCount += 1;
        } else {
          await tx.payroll.create({
            data: {
              tenantId,
              employeeId: emp.id,
              periodYear,
              periodMonth,
              status: 'DRAFT',
              isPublished: false,
              ...data,
            },
          });
          createdCount += 1;
        }
      }

      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'GENERATE_PAYROLL_DRAFT',
          entity: `${periodYear}-${String(periodMonth).padStart(2, '0')}`,
        },
      });
    });

    return {
      message: `Draf payroll ${periodLabel} berhasil dihitung.`,
      period: periodLabel,
      periodYear,
      periodMonth,
      createdCount,
      updatedCount,
      skippedLockedCount,
    };
  }

  async approveCompany(user: AuthUser, id: string) {
    if (user.role !== 'COMPANY_ADMIN') {
      throw new ForbiddenException(
        'Otorisasi final payroll hanya dilakukan oleh Company Admin.',
      );
    }
    const tenantId = this.access.tenant(user);
    const existing = await this.prisma.payroll.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException('Data payroll tidak ditemukan.');
    if (existing.status !== 'DRAFT') {
      throw new ConflictException(
        'Hanya payroll berstatus DRAFT yang dapat disetujui.',
      );
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.payroll.update({
        where: { id },
        data: {
          status: 'APPROVED',
          companyApprovedById: user.userId,
          companyApprovedAt: new Date(),
        },
        select: PAYROLL_SELECT,
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'APPROVE_PAYROLL',
          entity: id,
        },
      });
      return row;
    });
    return this.serialize(updated);
  }

  async validateFinance(user: AuthUser, id: string) {
    if (user.role !== 'FINANCE_ADMIN' && user.role !== 'COMPANY_ADMIN') {
      throw new ForbiddenException(
        'Validasi pencairan gaji memerlukan akses Finance atau Company Admin.',
      );
    }
    const tenantId = this.access.tenant(user);
    const existing = await this.prisma.payroll.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException('Data payroll tidak ditemukan.');
    if (existing.status !== 'APPROVED') {
      throw new ConflictException(
        'Payroll harus disetujui Company Admin sebelum validasi Finance.',
      );
    }
    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.payroll.update({
        where: { id },
        data: {
          status: 'PAID',
          financeValidatedById: user.userId,
          financeValidatedAt: now,
          paidAt: now,
          isPublished: true,
          publishedAt: now,
        },
        select: PAYROLL_SELECT,
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'DISBURSE_PAYROLL',
          entity: id,
        },
      });
      return row;
    });
    return this.serialize(updated);
  }

  async downloadSlipPdf(user: AuthUser, id: string, pinOverride?: string) {
    const tenantId = this.access.tenant(user);
    const isAdminOrFinance =
      HR_ROLES.some((r) => r === user.role) || user.role === 'FINANCE_ADMIN';

    const row = await this.prisma.payroll.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
        ...(!isAdminOrFinance
          ? { employeeId: user.employeeId ?? '', isPublished: true }
          : {}),
      },
      include: {
        tenant: { select: { name: true } },
        employee: {
          select: {
            employeeCode: true,
            fullName: true,
            position: true,
            ptkpStatus: true,
            nikEncrypted: true,
          },
        },
      },
    });
    if (!row) {
      throw new NotFoundException(
        'Slip gaji belum diterbitkan atau tidak ditemukan.',
      );
    }

    let derivedPin = row.employee.employeeCode.slice(-6).padStart(6, '0');
    if (row.employee.nikEncrypted && this.encryption?.isConfigured()) {
      try {
        const nik = this.encryption.decrypt(row.employee.nikEncrypted);
        if (nik.length >= 6) derivedPin = nik.slice(-6);
      } catch {
        /* Fallback to employeeCode PIN when legacy NIK cannot be decrypted. */
      }
    }
    const pin = pinOverride?.trim() || derivedPin;

    const pdfBuffer = await generateEncryptedPayslipPdf({
      companyName: row.tenant.name,
      period: row.period,
      employeeCode: row.employee.employeeCode,
      employeeName: row.employee.fullName,
      position: row.employee.position,
      ptkpStatus: row.employee.ptkpStatus,
      basicSalaryRupiah: (row.basicSalaryRupiah ?? BigInt(0)).toString(),
      overtimePayRupiah: row.overtimePayRupiah.toString(),
      allowanceRupiah: (row.allowanceRupiah ?? BigInt(0)).toString(),
      grossSalaryRupiah: row.grossSalaryRupiah.toString(),
      bpjsKesehatanEmpRupiah: row.bpjsKesehatanEmpRupiah.toString(),
      bpjsTkEmpRupiah: row.bpjsTkEmpRupiah.toString(),
      pph21AmountRupiah: row.pph21AmountRupiah.toString(),
      deductionRupiah: (row.deductionRupiah ?? BigInt(0)).toString(),
      netSalaryRupiah: (row.netSalaryRupiah ?? BigInt(0)).toString(),
      rateVersion: row.rateVersion,
      pin,
    });

    let signedUrl: string | null = null;
    const objectPath = `${tenantId}/payslips/${row.periodYear}-${String(row.periodMonth).padStart(2, '0')}/${row.employeeId}.pdf`;
    if (this.storage?.isConfigured()) {
      await this.storage.uploadPrivate(
        objectPath,
        pdfBuffer,
        'application/pdf',
      );
      const signed = await this.storage.createSignedUrl(objectPath, 900);
      signedUrl = signed.signedUrl;
      await this.prisma.payroll.update({
        where: { id: row.id },
        data: { slipObjectPath: objectPath },
      });
    }

    return {
      id: row.id,
      filename: `slip-gaji-${row.employee.employeeCode}-${row.periodYear}-${String(row.periodMonth).padStart(2, '0')}.pdf`,
      signedUrl,
      expiresInSeconds: 900,
      pdfBase64: pdfBuffer.toString('base64'),
    };
  }

  async exportBank(user: AuthUser, query: ExportPayrollQueryDto) {
    if (user.role !== 'COMPANY_ADMIN' && user.role !== 'FINANCE_ADMIN') {
      throw new ForbiddenException(
        'Ekspor transfer bank hanya untuk Company Admin atau Finance Admin.',
      );
    }
    const tenantId = this.access.tenant(user);
    const rows = await this.prisma.payroll.findMany({
      where: {
        tenantId,
        deletedAt: null,
        periodYear: query.periodYear,
        periodMonth: query.periodMonth,
        status: { in: ['APPROVED', 'PAID'] },
      },
      include: {
        employee: {
          select: {
            employeeCode: true,
            fullName: true,
            bankName: true,
            bankAccountEncrypted: true,
          },
        },
      },
      orderBy: { employee: { fullName: 'asc' } },
    });

    const mapped = rows.map((row) => {
      let accountNumber = '';
      if (
        row.employee.bankAccountEncrypted &&
        this.encryption?.isConfigured()
      ) {
        try {
          accountNumber = this.encryption.decrypt(
            row.employee.bankAccountEncrypted,
          );
        } catch {
          accountNumber = '';
        }
      }
      return {
        employeeCode: row.employee.employeeCode,
        fullName: row.employee.fullName,
        bankName: row.employee.bankName ?? '-',
        bankAccountNumber: accountNumber,
        netSalaryRupiah: row.netSalaryRupiah ?? BigInt(0),
        period: row.period,
      };
    });

    return buildBankExport(query.format ?? 'CSV_UNIVERSAL', mapped);
  }

  async statutoryReport(
    user: AuthUser,
    query: { periodYear?: number; periodMonth?: number },
  ) {
    const tenantId = this.access.tenant(user);
    const rows = await this.prisma.payroll.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(query.periodYear ? { periodYear: query.periodYear } : {}),
        ...(query.periodMonth ? { periodMonth: query.periodMonth } : {}),
      },
      select: {
        pph21AmountRupiah: true,
        bpjsKesehatanCoRupiah: true,
        bpjsKesehatanEmpRupiah: true,
        bpjsTkCoRupiah: true,
        bpjsTkEmpRupiah: true,
        netSalaryRupiah: true,
        grossSalaryRupiah: true,
      },
    });
    let totalPph21 = 0n;
    let totalBpjsKesCo = 0n;
    let totalBpjsKesEmp = 0n;
    let totalBpjsTkCo = 0n;
    let totalBpjsTkEmp = 0n;
    let totalGross = 0n;
    let totalNet = 0n;

    for (const r of rows) {
      totalPph21 += r.pph21AmountRupiah;
      totalBpjsKesCo += r.bpjsKesehatanCoRupiah;
      totalBpjsKesEmp += r.bpjsKesehatanEmpRupiah;
      totalBpjsTkCo += r.bpjsTkCoRupiah;
      totalBpjsTkEmp += r.bpjsTkEmpRupiah;
      totalGross += r.grossSalaryRupiah;
      totalNet += r.netSalaryRupiah ?? BigInt(0);
    }

    return {
      employeeCount: rows.length,
      totalGrossRupiah: totalGross.toString(),
      totalPph21Rupiah: totalPph21.toString(),
      totalBpjsKesehatanCoRupiah: totalBpjsKesCo.toString(),
      totalBpjsKesehatanEmpRupiah: totalBpjsKesEmp.toString(),
      totalBpjsTkCoRupiah: totalBpjsTkCo.toString(),
      totalBpjsTkEmpRupiah: totalBpjsTkEmp.toString(),
      totalNetSalaryRupiah: totalNet.toString(),
    };
  }
}
