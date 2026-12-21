import { match } from '../../test/matchers';
import { AttendancesService } from './attendances.service';
import { AccessService } from '../common/access.service';
import { ResourceQueryDto } from '../common/query.dto';
import {
  actor,
  database,
  employee,
  prismaMock,
  TENANT,
  EMPLOYEE,
  OTHER_EMPLOYEE,
} from '../../test/helpers';
describe('AttendancesService ownership', () => {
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
    return {
      db,
      service: new AttendancesService(
        prismaMock(db),
        new AccessService(prismaMock(db)),
      ),
    };
  };
  const input = {
    date: '2026-11-28',
    employeeId: EMPLOYEE,
    checkIn: '2026-11-28T02:00:00Z',
  };
  it('uses the server clock and refuses client status for employee check-in', async () => {
    const { db, service } = setup();
    await service.create(actor('EMPLOYEE'), { ...input, status: 'ABSENT' });
    expect(db.attendance.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          tenantId: TENANT,
          checkIn: match.any(Date),
          status: match.notMatching('ABSENT'),
        }),
      }),
    );
    expect(db.auditLog.create).toHaveBeenCalled();
  });
  it('allows HR to record an authorized correction', async () => {
    const { db, service } = setup();
    await service.create(actor(), {
      ...input,
      checkIn: '2026-11-28T03:00:00Z',
      checkOut: '2026-11-28T10:00:00Z',
    });
    expect(db.attendance.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          status: 'LATE',
          checkOut: match.any(Date),
        }),
      }),
    );
  });
  it('requires employee context', async () => {
    const { service } = setup();
    await expect(
      service.create(actor('EMPLOYEE', { employeeId: null }), {
        date: input.date,
      }),
    ).rejects.toThrow();
  });
  it('refuses another employee check-in', async () => {
    const { db, service } = setup();
    await expect(
      service.create(actor('EMPLOYEE'), {
        ...input,
        employeeId: OTHER_EMPLOYEE,
      }),
    ).rejects.toThrow();
    expect(db.attendance.create).not.toHaveBeenCalled();
  });
  it('bounds list queries', async () => {
    const { db, service } = setup();
    await service.findAll(actor(), new ResourceQueryDto());
    expect(db.attendance.findMany).toHaveBeenCalledWith(
      match.object({
        take: 20,
        where: match.object({ tenantId: TENANT, deletedAt: null }),
      }),
    );
  });
  it('rejects employee editing of status', async () => {
    const { service } = setup();
    await expect(
      service.update(actor('EMPLOYEE'), EMPLOYEE, { status: 'PRESENT' }),
    ).rejects.toThrow();
  });
  it('rejects missing attendance', async () => {
    const { service } = setup();
    await expect(service.update(actor(), EMPLOYEE, {})).rejects.toThrow();
  });
  it('rejects checkout for another employee', async () => {
    const { db, service } = setup();
    db.attendance.findFirst.mockResolvedValue({
      employeeId: OTHER_EMPLOYEE,
      checkIn: new Date(),
      checkOut: null,
    });
    await expect(
      service.update(actor('EMPLOYEE'), EMPLOYEE, {
        checkOut: new Date().toISOString(),
      }),
    ).rejects.toThrow();
  });
  it.each([null, new Date()])(
    'rejects incomplete or repeated checkout %s',
    async (checkOut) => {
      const { db, service } = setup();
      db.attendance.findFirst.mockResolvedValue({
        employeeId: EMPLOYEE,
        checkIn: checkOut ? new Date() : null,
        checkOut,
      });
      await expect(
        service.update(actor('EMPLOYEE'), EMPLOYEE, {
          checkOut: new Date().toISOString(),
        }),
      ).rejects.toThrow();
    },
  );
  it('checks out only once using server time', async () => {
    const { db, service } = setup();
    db.attendance.findFirst.mockResolvedValue({
      employeeId: EMPLOYEE,
      checkIn: new Date(),
      checkOut: null,
    });
    await service.update(actor('EMPLOYEE'), EMPLOYEE, {
      checkOut: '2000-01-01T00:00:00Z',
    });
    expect(db.attendance.update).toHaveBeenCalledWith(
      match.object({
        where: match.object({ checkOut: null }),
        data: { checkOut: match.any(Date) },
      }),
    );
  });
  it('converts HR timestamps and preserves tenant predicate', async () => {
    const { db, service } = setup();
    db.attendance.findFirst.mockResolvedValue({ employeeId: EMPLOYEE });
    await service.update(actor(), EMPLOYEE, {
      date: input.date,
      checkIn: input.checkIn,
      checkOut: '2026-11-28T10:00:00Z',
    });
    expect(db.attendance.update).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          date: match.any(Date),
          checkIn: match.any(Date),
          checkOut: match.any(Date),
        }),
      }),
    );
  });
  it('archives only as HR', async () => {
    const { db, service } = setup();
    await expect(service.remove(actor('EMPLOYEE'), EMPLOYEE)).rejects.toThrow();
    await service.remove(actor(), EMPLOYEE);
    expect(db.attendance.update).toHaveBeenCalledWith(
      match.object({
        where: { id: EMPLOYEE, tenantId: TENANT, deletedAt: null },
      }),
    );
  });
});
