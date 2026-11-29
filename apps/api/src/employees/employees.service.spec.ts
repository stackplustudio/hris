import { match } from '../../test/matchers';
import { EmployeesService } from './employees.service';
import { AccessService } from '../common/access.service';
import {
  actor,
  database,
  employee,
  prismaMock,
  TENANT,
  OTHER_TENANT,
  EMPLOYEE,
  OTHER_EMPLOYEE,
  USER,
} from '../../test/helpers';
import { ResourceQueryDto } from '../common/query.dto';

describe('EmployeesService tenant safety', () => {
  const setup = () => {
    const db = database();
    const access = new AccessService(prismaMock(db));
    return { db, service: new EmployeesService(prismaMock(db), access) };
  };
  const input = {
    fullName: 'Nama uji',
    email: 'person@example.test',
    password: 'UniquePass!123',
    position: 'Staff',
  };
  it('creates account, employee, balance and audit atomically with a hashed temporary password', async () => {
    const { db, service } = setup();
    await service.create(actor(), input);
    expect(db.$transaction).toHaveBeenCalled();
    expect(db.user.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          role: 'EMPLOYEE',
          tenantId: TENANT,
          mustChangePassword: true,
          password: match.notContaining(input.password),
        }),
      }),
    );
    expect(db.leaveBalance.create).toHaveBeenCalled();
    expect(db.auditLog.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          actorId: USER,
          action: 'CREATE_EMPLOYEE',
        }),
      }),
    );
  });
  it('rejects a submitted foreign tenant before writing', async () => {
    const { db, service } = setup();
    await expect(
      service.create(actor(), { ...input, tenantId: OTHER_TENANT }),
    ).rejects.toThrow();
    expect(db.user.create).not.toHaveBeenCalled();
  });
  it('rejects non-HR creation', async () => {
    const { service } = setup();
    await expect(service.create(actor('EMPLOYEE'), input)).rejects.toThrow();
  });
  it('rejects a foreign department', async () => {
    const { service } = setup();
    await expect(
      service.create(actor(), { ...input, departmentId: OTHER_EMPLOYEE }),
    ).rejects.toThrow();
  });
  it('validates the manager relationship in the same tenant', async () => {
    const { db, service } = setup();
    db.department.findFirst.mockResolvedValue({ id: OTHER_EMPLOYEE });
    db.employee.findFirst.mockResolvedValue(employee());
    await service.create(actor(), {
      ...input,
      departmentId: OTHER_EMPLOYEE,
      managerId: EMPLOYEE,
    });
    expect(db.employee.findFirst).toHaveBeenCalledWith(
      match.object({
        where: match.object({ tenantId: TENANT }),
      }),
    );
  });
  it('uses bounded pagination and safe selects', async () => {
    const { db, service } = setup();
    db.employee.count.mockResolvedValue(21);
    const result = await service.findAll(actor(), new ResourceQueryDto());
    expect(result.meta.total).toBe(21);
    expect(db.employee.findMany).toHaveBeenCalledWith(
      match.object({
        take: 20,
        skip: 0,
        where: { tenantId: TENANT, deletedAt: null },
      }),
    );
  });
  it('does not disclose missing or foreign IDs', async () => {
    const { service } = setup();
    await expect(service.findOne(actor(), OTHER_EMPLOYEE)).rejects.toThrow();
  });
  it('returns an authorized employee', async () => {
    const { db, service } = setup();
    db.employee.findFirst.mockResolvedValue(employee());
    await expect(service.findOne(actor(), EMPLOYEE)).resolves.toHaveProperty(
      'id',
      EMPLOYEE,
    );
  });
  it('audits tenant-bound updates', async () => {
    const { db, service } = setup();
    db.employee.findFirst.mockResolvedValue(employee());
    await service.update(actor(), EMPLOYEE, {
      position: 'Supervisor',
      joinDate: '2026-01-01',
    });
    expect(db.employee.update).toHaveBeenCalledWith(
      match.object({
        where: { id: EMPLOYEE, tenantId: TENANT, deletedAt: null },
        data: match.object({ joinDate: match.any(Date) }),
      }),
    );
    expect(db.auditLog.create).toHaveBeenCalled();
  });
  it('archives accounts and revokes their sessions in one transaction', async () => {
    const { db, service } = setup();
    db.employee.findFirst.mockResolvedValue(
      employee({ userId: OTHER_EMPLOYEE }),
    );
    await service.remove(actor(), EMPLOYEE);
    expect(db.user.update).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          status: false,
          deletedAt: match.any(Date),
        }),
      }),
    );
    expect(db.authSession.updateMany).toHaveBeenCalled();
  });
  it('reports partial bulk failures without leaking database errors', async () => {
    const { db, service } = setup();
    db.user.create.mockRejectedValueOnce(new Error('secret connection'));
    const results = await service.createBulk(actor(), TENANT, [input, input]);
    expect(results.map((item) => item.success)).toEqual([false, true]);
    expect(JSON.stringify(results)).not.toContain('secret connection');
  });
  it('does not archive the current account or an owner account', async () => {
    const { db, service } = setup();
    db.employee.findFirst.mockResolvedValue(employee());
    await expect(service.remove(actor(), EMPLOYEE)).rejects.toThrow();
    db.employee.findFirst.mockResolvedValue(
      employee({ userId: OTHER_EMPLOYEE }),
    );
    db.user.findFirst.mockResolvedValue({ role: 'COMPANY_ADMIN' });
    await expect(service.remove(actor('HR_ADMIN'), EMPLOYEE)).rejects.toThrow();
    expect(db.employee.update).not.toHaveBeenCalled();
  });
});
