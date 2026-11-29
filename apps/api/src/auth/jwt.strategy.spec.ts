import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { cookieAccessToken, JwtStrategy } from './jwt.strategy';
import {
  config,
  database,
  EMPLOYEE,
  prismaMock,
  SESSION,
  TENANT,
  USER,
} from '../../test/helpers';

describe('JwtStrategy', () => {
  const db = database();
  const strategy = new JwtStrategy(config(), prismaMock(db));
  const payload = { kind: 'access', sub: USER, sid: SESSION, tenantId: TENANT };
  const active = () => ({
    id: SESSION,
    user: {
      id: USER,
      tenantId: TENANT,
      role: 'EMPLOYEE',
      status: true,
      deletedAt: null,
      mustChangePassword: false,
      tenant: { isActive: true, deletedAt: null },
      employee: { id: EMPLOYEE, deletedAt: null },
    },
  });
  beforeEach(() => db.authSession.findFirst.mockResolvedValue(active()));
  it('membaca cookie hanya jika berupa string', () => {
    expect(
      cookieAccessToken({
        cookies: { token: 'signed-token' },
      } as unknown as Request),
    ).toBe('signed-token');
    expect(
      cookieAccessToken({ cookies: { token: 1 } } as unknown as Request),
    ).toBeNull();
    expect(cookieAccessToken({} as Request)).toBeNull();
  });
  it('membaca role terkini dari database, bukan payload JWT', async () => {
    await expect(strategy.validate(payload)).resolves.toMatchObject({
      role: 'EMPLOYEE',
      tenantId: TENANT,
      userId: USER,
      employeeId: EMPLOYEE,
    });
  });
  it.each([
    { kind: 'refresh', sub: USER, sid: SESSION },
    { kind: 'access', sub: 1, sid: SESSION },
    { kind: 'access', sub: USER },
  ])('menolak jenis atau klaim tidak valid', async (claims) => {
    await expect(strategy.validate(claims)).rejects.toThrow(
      UnauthorizedException,
    );
  });
  it('menolak sesi yang dicabut atau hilang', async () => {
    db.authSession.findFirst.mockResolvedValue(null);
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );
  });
  it('menolak perubahan tenant', async () => {
    await expect(
      strategy.validate({ ...payload, tenantId: 'other' }),
    ).rejects.toThrow(UnauthorizedException);
  });
  it('menolak akun nonaktif', async () => {
    const session = active();
    session.user.status = false;
    db.authSession.findFirst.mockResolvedValue(session);
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
