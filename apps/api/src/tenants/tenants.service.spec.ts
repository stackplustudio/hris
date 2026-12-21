import { match } from '../../test/matchers';
import { TenantsService } from './tenants.service';
import { PageQueryDto } from '../common/query.dto';
import { database, prismaMock, TENANT } from '../../test/helpers';
describe('TenantsService lifecycle', () => {
  it('uses the canonical plan while retaining the legacy column', async () => {
    const db = database();
    await new TenantsService(prismaMock(db)).create({
      name: 'Perusahaan Uji',
      subdomain: 'uji',
      plan: 'PRO',
    });
    expect(db.tenant.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({ plan: 'PRO', legacyPlan: 'PRO' }),
      }),
    );
  });
  it('paginates and excludes archived tenants', async () => {
    const db = database();
    await new TenantsService(prismaMock(db)).findAll(new PageQueryDto());
    expect(db.tenant.findMany).toHaveBeenCalledWith(
      match.object({ where: { deletedAt: null }, take: 20 }),
    );
  });
  it('hides missing tenants', async () => {
    const db = database();
    await expect(
      new TenantsService(prismaMock(db)).findOne(TENANT),
    ).rejects.toThrow();
  });
  it('updates both plan representations consistently', async () => {
    const db = database();
    db.tenant.findFirst.mockResolvedValue({ id: TENANT });
    await new TenantsService(prismaMock(db)).update(TENANT, { plan: 'PRO' });
    expect(db.tenant.update).toHaveBeenCalledWith(
      match.object({
        data: match.object({ plan: 'PRO', legacyPlan: 'PRO' }),
      }),
    );
  });
  it('archives and revokes all tenant sessions atomically', async () => {
    const db = database();
    db.tenant.findFirst.mockResolvedValue({ id: TENANT });
    await new TenantsService(prismaMock(db)).remove(TENANT);
    expect(db.$transaction).toHaveBeenCalled();
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({
        where: { user: { tenantId: TENANT }, revokedAt: null },
      }),
    );
  });
  it('computes platform MRR, active, trial, and retention metrics', async () => {
    const db = database();
    db.tenant.findMany.mockResolvedValue([
      {
        id: TENANT,
        plan: 'PRO',
        isActive: true,
        deletedAt: null,
        trialEndsAt: null,
        subscriptionEnd: new Date(Date.now() + 86400000),
      },
      {
        id: 't2',
        plan: 'TRIAL',
        isActive: true,
        deletedAt: null,
        trialEndsAt: new Date(Date.now() + 86400000),
        subscriptionEnd: null,
      },
    ]);
    const metrics = await new TenantsService(prismaMock(db)).getMetrics();
    expect(metrics).toMatchObject({
      totalTenants: 2,
      activeTenants: 2,
      paidTenants: 1,
      trialTenants: 1,
      monthlyRecurringRevenueRupiah: 799000,
    });
  });
});
