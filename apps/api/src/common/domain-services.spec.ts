import { match } from '../../test/matchers';
import { AccessService } from './access.service';
import { ResourceQueryDto } from './query.dto';
import { PayrollService } from '../payroll/payroll.service';
import { PerformanceService } from '../performance/performance.service';
import { RecruitmentService } from '../recruitment/recruitment.service';
import { TaxesService } from '../taxes/taxes.service';
import { UsersService } from '../users/users.service';
import {
  actor,
  database,
  employee,
  prismaMock,
  TENANT,
  OTHER_TENANT,
  EMPLOYEE,
  OTHER_EMPLOYEE,
} from '../../test/helpers';

describe('Domain service authorization regression', () => {
  const setup = () => {
    const db = database();
    db.tenant.findFirst.mockResolvedValue({
      plan: 'TRIAL',
      isActive: true,
      deletedAt: null,
      trialEndsAt: new Date(Date.now() + 86400000),
      subscriptionEnd: null,
    });
    db.employee.findFirst.mockResolvedValue(employee());
    const prisma = prismaMock(db),
      access = new AccessService(prisma);
    return {
      db,
      payroll: new PayrollService(prisma, access),
      performance: new PerformanceService(prisma, access),
      recruitment: new RecruitmentService(prisma, access),
      taxes: new TaxesService(prisma, access),
      users: new UsersService(prisma, access),
    };
  };
  it('payroll reads integer money without precision loss', async () => {
    const { db, payroll } = setup();
    db.payroll.findMany.mockResolvedValue([
      {
        basicSalary: 1,
        basicSalaryRupiah: 9007199254740992n,
        allowance: 2,
        allowanceRupiah: null,
        deductionRupiah: 0n,
        netSalaryRupiah: 9007199254740992n,
      },
    ]);
    const result = await payroll.findAll(actor(), new ResourceQueryDto());
    expect(result.data[0]).toMatchObject({
      basicSalary: '9007199254740992',
      allowance: 2,
      deduction: '0',
    });
  });
  it('keeps personal payslips bound to the current employee', async () => {
    const { db, payroll } = setup();
    await payroll.findAll(actor('EMPLOYEE'), new ResourceQueryDto(), true);
    expect(db.payroll.findMany).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          tenantId: TENANT,
          employeeId: EMPLOYEE,
        }),
        take: 20,
      }),
    );
    await expect(
      payroll.findAll(
        actor('EMPLOYEE', { employeeId: null }),
        new ResourceQueryDto(),
        true,
      ),
    ).rejects.toThrow();
  });
  it('generates payroll drafts for tenant and rejects foreign tenants', async () => {
    const { db, payroll } = setup();
    const res = await payroll.generateMonthly(actor(), {
      period: 'November 2026',
    });
    expect(res).toMatchObject({ periodYear: 2026, periodMonth: 11 });
    await expect(
      payroll.generateMonthly(actor(), {
        period: 'November 2026',
        tenantId: OTHER_TENANT,
      }),
    ).rejects.toThrow();
    expect(db.payroll.create).not.toHaveBeenCalled();
  });
  it('scopes goal listings and self views', async () => {
    const { db, performance } = setup();
    await performance.findAll(actor('EMPLOYEE'), new ResourceQueryDto(), true);
    expect(db.performanceGoal.findMany).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          tenantId: TENANT,
          employeeId: EMPLOYEE,
        }),
      }),
    );
    await expect(
      performance.findAll(
        actor('EMPLOYEE', { employeeId: null }),
        new ResourceQueryDto(),
        true,
      ),
    ).rejects.toThrow();
  });
  it('checks target employee before creating a goal', async () => {
    const { db, performance } = setup();
    await performance.createGoal(actor(), {
      employeeId: EMPLOYEE,
      period: 'Q4 2026',
      objective: 'Target uji',
    });
    expect(db.performanceGoal.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          tenantId: TENANT,
          employeeId: EMPLOYEE,
        }),
      }),
    );
    db.employee.findFirst.mockResolvedValue(null);
    await expect(
      performance.createGoal(actor(), {
        employeeId: OTHER_EMPLOYEE,
        period: 'Q4 2026',
        objective: 'Target uji',
      }),
    ).rejects.toThrow();
  });
  it.each([
    [95, 'EXCELLENT'],
    [80, 'GOOD'],
    [65, 'AVERAGE'],
    [50, 'POOR'],
  ])(
    'writes validated score %s and status %s within tenant',
    async (score, status) => {
      const { db, performance } = setup();
      db.performanceGoal.findFirst.mockResolvedValue({
        id: OTHER_EMPLOYEE,
        employeeId: OTHER_EMPLOYEE,
      });
      await performance.updateScore(actor('MANAGER'), OTHER_EMPLOYEE, score);
      expect(db.performanceGoal.update).toHaveBeenCalledWith(
        match.object({
          where: { id: OTHER_EMPLOYEE, tenantId: TENANT },
          data: { score, status },
        }),
      );
    },
  );
  it('blocks missing goals and manager self rating', async () => {
    const { db, performance } = setup();
    await expect(
      performance.updateScore(actor(), EMPLOYEE, 90),
    ).rejects.toThrow();
    db.performanceGoal.findFirst.mockResolvedValue({ employeeId: EMPLOYEE });
    await expect(
      performance.updateScore(actor('MANAGER'), EMPLOYEE, 90),
    ).rejects.toThrow();
  });
  it('keeps recruitment reads and writes in the session tenant', async () => {
    const { db, recruitment } = setup();
    await recruitment.findAll(actor(), new ResourceQueryDto());
    await recruitment.createCandidate(actor(), {
      name: 'Nama uji',
      role: 'Posisi uji',
    });
    await recruitment.updateStage(actor(), EMPLOYEE, 'INTERVIEW');
    expect(db.candidate.findMany).toHaveBeenCalledWith(
      match.object({ where: { tenantId: TENANT }, take: 20 }),
    );
    expect(db.candidate.update).toHaveBeenCalledWith(
      match.object({ where: { id: EMPLOYEE, tenantId: TENANT } }),
    );
  });
  it('updates monetary configuration using integer rupiah', async () => {
    const { db, taxes } = setup();
    db.taxBpjsConfig.upsert.mockResolvedValue({ ptkpDasarRupiah: 54000000n });
    await expect(taxes.getConfig(actor())).resolves.toHaveProperty(
      'ptkpDasar',
      '54000000',
    );
    await taxes.updateConfig(actor(), {
      ptkpDasar: 54000000,
      bpjsKesehatan: 1,
      bpjsKetenagakerjaan: 2,
    });
    expect(db.taxBpjsConfig.upsert).toHaveBeenLastCalledWith(
      match.object({
        where: { tenantId: TENANT },
        update: match.object({ ptkpDasarRupiah: 54000000n }),
      }),
    );
    db.taxBpjsConfig.upsert.mockResolvedValue({
      ptkpDasar: 123,
      ptkpDasarRupiah: null,
    });
    await expect(taxes.getConfig(actor())).resolves.toHaveProperty(
      'ptkpDasar',
      123,
    );
  });
  it('selects no password/session fields for account listing', async () => {
    const { db, users } = setup();
    await users.findAll(actor(), new ResourceQueryDto());
    expect(db.user.findMany).toHaveBeenCalledWith(
      match.object({
        where: { tenantId: TENANT, deletedAt: null },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      }),
    );
  });
  it('allows self lookup and hides missing records', async () => {
    const { db, users } = setup();
    await expect(
      users.findOne(actor('EMPLOYEE'), actor().userId),
    ).rejects.toThrow();
    db.user.findFirst.mockResolvedValue({ id: actor().userId });
    await expect(
      users.findOne(actor('EMPLOYEE'), actor().userId),
    ).resolves.toHaveProperty('id', actor().userId);
    await expect(
      users.findOne(actor('EMPLOYEE'), OTHER_EMPLOYEE),
    ).rejects.toThrow();
  });
});
