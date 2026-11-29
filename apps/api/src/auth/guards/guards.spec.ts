import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OriginGuard } from './origin.guard';
import { RolesGuard } from './roles.guard';
import { JwtAuthGuard } from '../jwt-auth.guard';
import { actor, config } from '../../../test/helpers';

function context(
  method: string,
  origin?: string,
  cookies: Record<string, string> = {},
  user = actor(),
): ExecutionContext {
  return {
    getHandler: () => context,
    getClass: () => OriginGuard,
    switchToHttp: () => ({
      getRequest: () => ({ method, get: () => origin, cookies, user }),
    }),
  } as unknown as ExecutionContext;
}
describe('OriginGuard', () => {
  const guard = new OriginGuard(config());
  it.each(['GET', 'HEAD', 'OPTIONS'])('membiarkan metode baca %s', (method) =>
    expect(guard.canActivate(context(method))).toBe(true),
  );
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'menerima origin resmi untuk %s',
    (method) =>
      expect(
        guard.canActivate(
          context(method, 'http://localhost:3000', { token: 'session-cookie' }),
        ),
      ).toBe(true),
  );
  it('menolak origin asing walaupun cookie tersedia', () =>
    expect(() =>
      guard.canActivate(
        context('POST', 'https://example.test', { token: 'session-cookie' }),
      ),
    ).toThrow(ForbiddenException));
  it('menolak mutasi cookie tanpa Origin', () =>
    expect(() =>
      guard.canActivate(
        context('POST', undefined, { refresh_token: 'session-cookie' }),
      ),
    ).toThrow(ForbiddenException));
  it('mengizinkan klien non-cookie tanpa Origin', () =>
    expect(guard.canActivate(context('POST'))).toBe(true));
});
describe('RolesGuard', () => {
  it('mengizinkan endpoint publik secara eksplisit', () => {
    const reflector = { getAllAndOverride: () => true } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(context('GET'))).toBe(true);
  });
  it('mengizinkan role yang ada pada allowlist', () => {
    const reflector = {
      getAllAndOverride: (key: string) =>
        key === 'roles' ? ['COMPANY_ADMIN'] : false,
    } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(context('GET'))).toBe(true);
    expect(() =>
      new RolesGuard(reflector).canActivate(
        context('GET', undefined, {}, actor('EMPLOYEE')),
      ),
    ).toThrow(ForbiddenException);
  });
  it('mengizinkan route terautentikasi tanpa pembatasan role tambahan', () => {
    const reflector = {
      getAllAndOverride: () => undefined,
    } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(context('GET'))).toBe(true);
  });
  it('tidak menganggap role platform sebagai bypass role perusahaan', () => {
    const reflector = {
      getAllAndOverride: (key: string) =>
        key === 'roles' ? ['COMPANY_ADMIN'] : false,
    } as unknown as Reflector;
    expect(() =>
      new RolesGuard(reflector).canActivate(
        context('GET', undefined, {}, actor('SUPER_ADMIN')),
      ),
    ).toThrow();
  });
});
describe('JwtAuthGuard', () => {
  it('hanya melewatkan autentikasi pada metadata publik', async () => {
    const reflector = { getAllAndOverride: () => true } as unknown as Reflector;
    await expect(
      new JwtAuthGuard(reflector).canActivate(context('GET')),
    ).resolves.toBe(true);
  });
});
