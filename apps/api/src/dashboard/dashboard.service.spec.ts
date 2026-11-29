import { match } from '../../test/matchers';
import { DashboardService } from './dashboard.service';
import { AccessService } from '../common/access.service';
import {
  actor,
  database,
  prismaMock,
  TENANT,
  EMPLOYEE,
} from '../../test/helpers';
describe('DashboardService tenant aggregates', () => {
  it('returns scoped aggregate counts, not unbounded attendance rows', async () => {
    const db = database();
    db.employee.count.mockResolvedValue(40);
    db.leaveRequest.count.mockResolvedValue(2);
    db.attendance.groupBy.mockResolvedValue([
      { status: 'PRESENT', _count: { _all: 30 } },
      { status: 'LATE', _count: { _all: 3 } },
    ]);
    const result = await new DashboardService(
      prismaMock(db),
      new AccessService(prismaMock(db)),
    ).getDashboardStats(actor());
    expect(result).toMatchObject({
      totalEmployees: 40,
      pendingLeaves: 2,
      present: 30,
      late: 3,
      absent: 0,
    });
    expect(db.auditLog.findMany).toHaveBeenCalledWith(
      match.object({ where: { tenantId: TENANT }, take: 6 }),
    );
  });
  it('managers receive team-only counts and no tenant-wide audit trail', async () => {
    const db = database();
    await new DashboardService(
      prismaMock(db),
      new AccessService(prismaMock(db)),
    ).getDashboardStats(actor('MANAGER'));
    expect(db.employee.count).toHaveBeenCalledWith({
      where: {
        tenantId: TENANT,
        deletedAt: null,
        OR: [{ id: EMPLOYEE }, { managerId: EMPLOYEE }],
      },
    });
    expect(db.auditLog.findMany).not.toHaveBeenCalled();
  });
});
