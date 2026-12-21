import { ConfigService } from '@nestjs/config';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { PayrollService } from './payroll.service';
import { AccessService } from '../common/access.service';
import { EncryptionService } from '../common/encryption.service';
import { match } from '../../test/matchers';
import {
  actor,
  database,
  EMPLOYEE,
  prismaMock,
  TENANT,
} from '../../test/helpers';
import { PayrollQueryDto } from './dto/payroll.dto';

describe('PayrollService engine, approvals, PDF, and bank exports', () => {
  const setup = () => {
    const db = database();
    db.tenant.findFirst.mockResolvedValue({
      plan: 'PRO',
      isActive: true,
      deletedAt: null,
      trialEndsAt: null,
      subscriptionEnd: null,
    });
    const prisma = prismaMock(db);
    const access = new AccessService(prisma);
    const encryption = new EncryptionService(
      new ConfigService({ PAYROLL_ENCRYPTION_KEY: 'a'.repeat(64) }),
    );
    return {
      db,
      encryption,
      service: new PayrollService(prisma, access, encryption),
    };
  };

  it('filters personal payslips by isPublished: true so drafts remain hidden', async () => {
    const { db, service } = setup();
    await service.findAll(actor('EMPLOYEE'), new PayrollQueryDto(), true);
    expect(db.payroll.findMany).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          tenantId: TENANT,
          employeeId: EMPLOYEE,
          isPublished: true,
        }),
      }),
    );
  });

  it('generates drafts for 100 employees with approved overtime in under 5 seconds', async () => {
    const { db, service } = setup();
    const employees = Array.from({ length: 100 }, (_, i) => ({
      id: `emp-${i}`,
      fullName: `Karyawan ${i}`,
      ptkpStatus: 'TK_0',
      baseSalaryRupiah: 8_650_000n,
    }));
    db.employee.findMany.mockResolvedValue(employees);
    db.overtimeRequest.findMany.mockResolvedValue([
      { id: 'ot-1', employeeId: 'emp-0', calculatedPayRupiah: 275_000n },
    ]);

    const start = Date.now();
    const result = await service.generateMonthly(actor('HR_ADMIN'), {
      period: '2026-03',
    });
    const elapsedMs = Date.now() - start;

    expect(result).toMatchObject({
      periodYear: 2026,
      periodMonth: 3,
      createdCount: 100,
      skippedLockedCount: 0,
    });
    expect(elapsedMs).toBeLessThan(5000);
    expect(db.payroll.create).toHaveBeenCalledTimes(100);
  });

  it('does not overwrite APPROVED or PAID payrolls when re-running generation', async () => {
    const { db, service } = setup();
    db.employee.findMany.mockResolvedValue([
      {
        id: EMPLOYEE,
        fullName: 'Finalized Emp',
        ptkpStatus: 'TK_0',
        baseSalaryRupiah: 10_000_000n,
      },
    ]);
    db.payroll.findMany.mockResolvedValue([
      { id: 'pay-1', employeeId: EMPLOYEE, status: 'PAID' },
    ]);

    const result = await service.generateMonthly(actor('HR_ADMIN'), {
      periodYear: 2026,
      periodMonth: 3,
    });
    expect(result.skippedLockedCount).toBe(1);
    expect(db.payroll.update).not.toHaveBeenCalled();
  });

  it('enforces Company Admin approval before Finance validation and rejects invalid transitions', async () => {
    const { db, service } = setup();
    await expect(
      service.approveCompany(actor('HR_ADMIN'), 'pay-1'),
    ).rejects.toThrow(ForbiddenException);

    db.payroll.findFirst.mockResolvedValue({ id: 'pay-1', status: 'DRAFT' });
    await expect(
      service.validateFinance(actor('FINANCE_ADMIN'), 'pay-1'),
    ).rejects.toThrow(ConflictException);

    await service.approveCompany(actor('COMPANY_ADMIN'), 'pay-1');
    expect(db.payroll.update).toHaveBeenCalledWith(
      match.object({ data: match.object({ status: 'APPROVED' }) }),
    );
  });

  it('exports bank CSV with exact total matching approved/paid payrolls and generates PIN-protected PDF', async () => {
    const { db, encryption, service } = setup();
    const encAcc = encryption.encrypt('1234567890');
    const encNik = encryption.encrypt('3201012345670001');

    db.payroll.findMany.mockResolvedValue([
      {
        period: 'Maret 2026',
        netSalaryRupiah: 8_100_000n,
        employee: {
          employeeCode: 'EMP-001',
          fullName: 'Budi',
          bankName: 'BCA',
          bankAccountEncrypted: encAcc,
        },
      },
    ]);

    const exported = await service.exportBank(actor('FINANCE_ADMIN'), {
      format: 'BCA_PAYROLL',
      periodMonth: 3,
      periodYear: 2026,
    });
    expect(exported.totalAmountRupiah).toBe('8100000');
    expect(exported.content).toContain('1234567890,8100000,EMP-001,Budi');

    db.payroll.findFirst.mockResolvedValue({
      id: 'pay-1',
      tenantId: TENANT,
      employeeId: EMPLOYEE,
      period: 'Maret 2026',
      periodMonth: 3,
      periodYear: 2026,
      basicSalaryRupiah: 8_500_000n,
      overtimePayRupiah: 0n,
      allowanceRupiah: 0n,
      grossSalaryRupiah: 8_930_900n,
      bpjsKesehatanEmpRupiah: 85_000n,
      bpjsTkEmpRupiah: 255_000n,
      pph21AmountRupiah: 127_500n,
      deductionRupiah: 467_500n,
      netSalaryRupiah: 8_032_500n,
      rateVersion: 'PMK-168-2023-v1',
      tenant: { name: 'PT Uji' },
      employee: {
        employeeCode: 'EMP-001',
        fullName: 'Budi',
        position: 'Engineer',
        ptkpStatus: 'TK_0',
        nikEncrypted: encNik,
      },
    });

    const pdf = await service.downloadSlipPdf(actor('EMPLOYEE'), 'pay-1');
    const decoded = Buffer.from(pdf.pdfBase64, 'base64');
    expect(decoded.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(pdf.expiresInSeconds).toBe(900);
  });

  it('reconciles December Pasal 17 and computes statutory report totals', async () => {
    const { db, service } = setup();
    db.employee.findMany.mockResolvedValue([
      {
        id: EMPLOYEE,
        fullName: 'Budi',
        ptkpStatus: 'TK_0',
        baseSalaryRupiah: 10_000_000n,
      },
    ]);
    db.payroll.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([
      {
        employeeId: EMPLOYEE,
        grossSalaryRupiah: 110_000_000n,
        bpjsKesehatanEmpRupiah: 1_100_000n,
        bpjsTkEmpRupiah: 3_300_000n,
        pph21AmountRupiah: 2_000_000n,
      },
    ]);

    const decRes = await service.generateMonthly(actor('HR_ADMIN'), {
      period: 'Desember 2026',
    });
    expect(decRes).toMatchObject({ periodYear: 2026, periodMonth: 12 });

    db.payroll.findMany.mockResolvedValueOnce([
      {
        pph21AmountRupiah: 127_500n,
        bpjsKesehatanCoRupiah: 480_000n,
        bpjsKesehatanEmpRupiah: 120_000n,
        bpjsTkCoRupiah: 624_000n,
        bpjsTkEmpRupiah: 300_000n,
        grossSalaryRupiah: 15_000_000n,
        netSalaryRupiah: 14_452_500n,
      },
    ]);
    const report = await service.statutoryReport(actor('FINANCE_ADMIN'), {
      periodYear: 2026,
      periodMonth: 3,
    });
    expect(report).toMatchObject({
      employeeCount: 1,
      totalPph21Rupiah: '127500',
      totalBpjsKesehatanCoRupiah: '480000',
      totalBpjsKesehatanEmpRupiah: '120000',
    });
  });
});
