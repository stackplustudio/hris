import { UsersService } from './users.service';
import { AccessService } from '../common/access.service';
import {
  actor,
  database,
  prismaMock,
  OTHER_EMPLOYEE,
  TENANT,
} from '../../test/helpers';
import { match } from '../../test/matchers';
describe('UsersService role administration', () => {
  const setup = () => {
    const db = database();
    return {
      db,
      service: new UsersService(
        prismaMock(db),
        new AccessService(prismaMock(db)),
      ),
    };
  };
  it('refuses self-change and HR elevation', async () => {
    const { db, service } = setup();
    await expect(
      service.changeRole(actor(), actor().userId, { role: 'MANAGER' }),
    ).rejects.toThrow();
    await expect(
      service.changeRole(actor('HR_ADMIN'), OTHER_EMPLOYEE, {
        role: 'MANAGER',
      }),
    ).rejects.toThrow();
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it('does not reveal protected or foreign accounts', async () => {
    const { service } = setup();
    await expect(
      service.changeRole(actor(), OTHER_EMPLOYEE, { role: 'MANAGER' }),
    ).rejects.toThrow();
  });
  it('revokes sessions and audits a successful bounded role change', async () => {
    const { db, service } = setup();
    db.user.findFirst.mockResolvedValue({
      id: OTHER_EMPLOYEE,
      role: 'EMPLOYEE',
    });
    await service.changeRole(actor(), OTHER_EMPLOYEE, { role: 'MANAGER' });
    expect(db.user.update).toHaveBeenCalledWith(
      match.object({
        where: {
          id: OTHER_EMPLOYEE,
          tenantId: TENANT,
          deletedAt: null,
          role: 'EMPLOYEE',
        },
        data: { role: 'MANAGER' },
      }),
    );
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({ where: { userId: OTHER_EMPLOYEE, revokedAt: null } }),
    );
    expect(db.auditLog.create).toHaveBeenCalled();
    expect(db.$transaction).toHaveBeenCalledWith(
      expect.any(Function) as unknown,
      { isolationLevel: 'Serializable' },
    );
  });
});
