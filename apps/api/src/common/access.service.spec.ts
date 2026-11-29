import { match } from '../../test/matchers';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AccessService } from './access.service';
import {
  actor,
  database,
  employee,
  EMPLOYEE,
  OTHER_EMPLOYEE,
  OTHER_TENANT,
  prismaMock,
  TENANT,
  USER,
} from '../../test/helpers';

describe('AccessService', () => {
  const db = database();
  const access = new AccessService(prismaMock(db));
  beforeEach(() => jest.clearAllMocks());
  it('mengambil tenant dari identitas terverifikasi', () =>
    expect(access.tenant(actor())).toBe(TENANT));
  it.each([
    actor('SUPER_ADMIN'),
    actor('EMPLOYEE', { tenantId: null }),
    actor('EMPLOYEE'),
  ])('menolak tenant asing atau identitas tanpa scope', (user) => {
    expect(() => access.tenant(user, OTHER_TENANT)).toThrow(ForbiddenException);
  });
  it('membatasi karyawan ke profil sendiri', () =>
    expect(access.employeeScope(actor('EMPLOYEE'))).toEqual({
      tenantId: TENANT,
      deletedAt: null,
      AND: [{ id: EMPLOYEE }],
    }));
  it('tidak memperluas scope ketika ID asing diberikan', () =>
    expect(
      access.employeeScope(actor('EMPLOYEE'), OTHER_EMPLOYEE),
    ).toMatchObject({ id: OTHER_EMPLOYEE, AND: [{ id: EMPLOYEE }] }));
  it('membatasi manajer ke diri sendiri dan bawahan langsung', () =>
    expect(access.employeeScope(actor('MANAGER'))).toMatchObject({
      OR: [{ id: EMPLOYEE }, { managerId: EMPLOYEE }],
    }));
  it.each(['COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN'] as const)(
    'memberi scope perusahaan pada %s',
    (role) =>
      expect(access.employeeScope(actor(role))).toEqual({
        tenantId: TENANT,
        deletedAt: null,
      }),
  );
  it('menolak pengguna tanpa profil karyawan', () =>
    expect(() =>
      access.employeeScope(actor('EMPLOYEE', { employeeId: null })),
    ).toThrow(ForbiddenException));
  it('menolak ID yang tidak ditemukan dalam scope', async () => {
    db.employee.findFirst.mockResolvedValueOnce(null);
    await expect(access.employee(actor(), OTHER_EMPLOYEE)).rejects.toThrow(
      NotFoundException,
    );
  });
  it('memilih profil yang aman dalam tenant', async () => {
    db.employee.findFirst.mockResolvedValueOnce(employee());
    await expect(access.employee(actor(), EMPLOYEE)).resolves.toMatchObject({
      id: EMPLOYEE,
    });
    expect(db.employee.findFirst).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          tenantId: TENANT,
          deletedAt: null,
          id: EMPLOYEE,
        }),
      }),
    );
  });
  it('mencegah IDOR akun', () => {
    expect(() =>
      access.assertSelfOrAdmin(actor('EMPLOYEE'), OTHER_EMPLOYEE),
    ).toThrow(ForbiddenException);
    expect(() =>
      access.assertSelfOrAdmin(actor('EMPLOYEE'), USER),
    ).not.toThrow();
    expect(() =>
      access.assertSelfOrAdmin(actor('HR_ADMIN'), OTHER_EMPLOYEE),
    ).not.toThrow();
  });
  it('mencegah mutasi HR oleh karyawan', () => {
    expect(() => access.assertHr(actor('EMPLOYEE'))).toThrow(
      ForbiddenException,
    );
    expect(() => access.assertHr(actor())).not.toThrow();
  });
});
