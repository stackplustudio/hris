import { match } from '../../test/matchers';
import { LeavesService } from './leaves.service';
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
describe('LeavesService approval boundary', () => {
  const setup = () => {
    const db = database();
    db.employee.findFirst.mockResolvedValue(employee());
    return {
      db,
      service: new LeavesService(
        prismaMock(db),
        new AccessService(prismaMock(db)),
      ),
    };
  };
  const input = {
    employeeId: EMPLOYEE,
    leaveType: 'Cuti Tahunan',
    startDate: '2026-11-28',
    endDate: '2026-11-29',
    reason: 'Keperluan keluarga',
  };
  const record = (extra: Record<string, unknown> = {}) => ({
    id: OTHER_EMPLOYEE,
    tenantId: TENANT,
    employeeId: OTHER_EMPLOYEE,
    employee: { managerId: EMPLOYEE },
    status: 'PENDING',
    leaveType: input.leaveType,
    startDate: new Date(input.startDate),
    endDate: new Date(input.endDate),
    ...extra,
  });
  it('creates only pending requests and records the actor', async () => {
    const { db, service } = setup();
    await service.create(actor('EMPLOYEE'), input);
    expect(db.leaveRequest.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({ status: 'PENDING', tenantId: TENANT }),
      }),
    );
    expect(db.auditLog.create).toHaveBeenCalled();
  });
  it('requires employee context', async () => {
    const { service } = setup();
    await expect(
      service.create(actor('EMPLOYEE', { employeeId: null }), {
        ...input,
        employeeId: undefined,
      }),
    ).rejects.toThrow();
  });
  it('prevents requests on behalf of colleagues', async () => {
    const { service } = setup();
    await expect(
      service.create(actor('EMPLOYEE'), {
        ...input,
        employeeId: OTHER_EMPLOYEE,
      }),
    ).rejects.toThrow();
  });
  it('rejects reversed dates', async () => {
    const { service } = setup();
    await expect(
      service.create(actor(), { ...input, endDate: '2026-11-20' }),
    ).rejects.toThrow();
  });
  it('validates status filters and pagination', async () => {
    const { db, service } = setup();
    await expect(
      service.findAll(
        actor(),
        Object.assign(new ResourceQueryDto(), { status: 'UNKNOWN' }),
      ),
    ).rejects.toThrow();
    await service.findAll(
      actor(),
      Object.assign(new ResourceQueryDto(), { status: 'PENDING' }),
    );
    expect(db.leaveRequest.findMany).toHaveBeenCalledWith(
      match.object({
        take: 20,
        where: match.object({ tenantId: TENANT, status: 'PENDING' }),
      }),
    );
  });
  it('rejects unknown requests', async () => {
    const { service } = setup();
    await expect(service.update(actor(), OTHER_EMPLOYEE, {})).rejects.toThrow();
    await expect(
      service.updateStatus(actor(), OTHER_EMPLOYEE, 'APPROVED'),
    ).rejects.toThrow();
    await expect(service.remove(actor(), OTHER_EMPLOYEE)).rejects.toThrow();
  });
  it('prevents changes after review', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(record({ status: 'APPROVED' }));
    await expect(service.update(actor(), OTHER_EMPLOYEE, {})).rejects.toThrow();
    await expect(service.remove(actor(), OTHER_EMPLOYEE)).rejects.toThrow();
    await expect(
      service.updateStatus(actor(), OTHER_EMPLOYEE, 'APPROVED'),
    ).rejects.toThrow();
  });
  it('prevents changing or deleting another employee request', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(record());
    await expect(
      service.update(actor('MANAGER'), OTHER_EMPLOYEE, {}),
    ).rejects.toThrow();
    await expect(
      service.remove(actor('MANAGER'), OTHER_EMPLOYEE),
    ).rejects.toThrow();
  });
  it('allows editing one own pending request with valid dates', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(
      record({ employeeId: EMPLOYEE }),
    );
    await service.update(actor('EMPLOYEE'), OTHER_EMPLOYEE, {
      startDate: '2026-11-27',
    });
    expect(db.leaveRequest.update).toHaveBeenCalledWith(
      match.object({
        where: match.object({ tenantId: TENANT, status: 'PENDING' }),
      }),
    );
    await expect(
      service.update(actor('EMPLOYEE'), OTHER_EMPLOYEE, {
        endDate: '2026-01-01',
      }),
    ).rejects.toThrow();
  });
  it('forbids self approval', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(
      record({ employeeId: EMPLOYEE }),
    );
    await expect(
      service.updateStatus(actor(), OTHER_EMPLOYEE, 'APPROVED'),
    ).rejects.toThrow();
  });
  it('manager approval advances to HR without consuming balance', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(record());
    await service.updateStatus(actor('MANAGER'), OTHER_EMPLOYEE, 'APPROVED');
    expect(db.leaveRequest.update).toHaveBeenCalledWith(
      match.object({
        data: { status: 'WAITING_HR_APPROVAL', approvedBy: actor().userId },
      }),
    );
    expect(db.leaveBalance.updateMany).not.toHaveBeenCalled();
  });
  it('refuses manager second stage and unrelated managers', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(
      record({ status: 'WAITING_HR_APPROVAL' }),
    );
    await expect(
      service.updateStatus(actor('MANAGER'), OTHER_EMPLOYEE, 'APPROVED'),
    ).rejects.toThrow();
    db.leaveRequest.findFirst.mockResolvedValue(
      record({ employee: { managerId: null } }),
    );
    await expect(
      service.updateStatus(actor('MANAGER'), OTHER_EMPLOYEE, 'REJECTED'),
    ).rejects.toThrow();
  });
  it('requires manager stage before HR approval', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(record());
    await expect(
      service.updateStatus(actor('HR_ADMIN'), OTHER_EMPLOYEE, 'APPROVED'),
    ).rejects.toThrow();
  });
  it('consumes balance with a conditional decrement inside a serializable transaction', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(
      record({ status: 'WAITING_HR_APPROVAL' }),
    );
    await service.updateStatus(actor('HR_ADMIN'), OTHER_EMPLOYEE, 'APPROVED');
    expect(db.leaveBalance.updateMany).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          tenantId: TENANT,
          balance: { gte: 2 },
        }),
        data: { balance: { decrement: 2 } },
      }),
    );
    expect(db.$transaction).toHaveBeenCalledWith(match.any(Function), {
      isolationLevel: 'Serializable',
    });
  });
  it('rejects insufficient balance before updating approval', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(record());
    db.leaveBalance.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service.updateStatus(actor(), OTHER_EMPLOYEE, 'APPROVED'),
    ).rejects.toThrow();
    expect(db.leaveRequest.update).not.toHaveBeenCalled();
  });
  it('rejects without consuming balance', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(record());
    await service.updateStatus(actor(), OTHER_EMPLOYEE, 'REJECTED');
    expect(db.leaveBalance.updateMany).not.toHaveBeenCalled();
  });
  it('scopes balance retrieval and requires an employee', async () => {
    const { db, service } = setup();
    await service.getBalance(actor('EMPLOYEE'), new ResourceQueryDto());
    expect(db.leaveBalance.upsert).toHaveBeenCalledWith(
      match.object({
        where: {
          tenantId_employeeId_leaveType_year: match.object({
            tenantId: TENANT,
            employeeId: EMPLOYEE,
          }),
        },
      }),
    );
    await expect(
      service.getBalance(
        actor('COMPANY_ADMIN', { employeeId: null }),
        new ResourceQueryDto(),
      ),
    ).rejects.toThrow();
  });
  it('archives own pending requests', async () => {
    const { db, service } = setup();
    db.leaveRequest.findFirst.mockResolvedValue(
      record({ employeeId: EMPLOYEE }),
    );
    await service.remove(actor('EMPLOYEE'), OTHER_EMPLOYEE);
    expect(db.leaveRequest.update).toHaveBeenCalledWith(
      match.object({ data: { deletedAt: match.any(Date) } }),
    );
  });
});
