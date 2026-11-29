import {
  Role,
  SubscriptionPlan,
  assertSafeTestDatabase,
} from '@cahyodev/database';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { durationSeconds, validateEnvironment } from './environment';

describe('konfigurasi fondasi', () => {
  const valid = () => ({ ...process.env, NODE_ENV: 'test' });
  const policy = () => ({
    expectedTarget: process.env.TEST_DATABASE_TARGET,
    protectedTargets: process.env.PROTECTED_DATABASE_TARGETS,
  });
  it('mempertahankan kontrak role dan keputusan PRD', () => {
    expect(Object.values(Role)).toEqual(
      expect.arrayContaining([
        'SUPER_ADMIN',
        'COMPANY_ADMIN',
        'HR_ADMIN',
        'FINANCE_ADMIN',
        'MANAGER',
        'EMPLOYEE',
      ]),
    );
    expect(Object.values(Role)).toHaveLength(6);
    expect(SubscriptionPlan.PRO).toBe('PRO');
    expect(
      readFileSync(
        resolve(
          __dirname,
          '../../../../packages/database/prisma/schema.prisma',
        ),
        'utf8',
      ),
    ).toContain('WAITING_MANAGER_APPROVAL');
  });
  it('mengonversi konfigurasi durasi dan port', () => {
    expect(validateEnvironment(valid())).toMatchObject({
      PORT: 3001,
      ACCESS_TOKEN_SECONDS: 900,
      REFRESH_TOKEN_SECONDS: 604800,
    });
  });
  it.each([
    'DATABASE_URL',
    'DIRECT_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_EXPIRES_IN',
    'JWT_REFRESH_EXPIRES_IN',
    'FRONTEND_URL',
    'NODE_ENV',
  ])('menolak variabel kosong %s', (key) => {
    expect(() => validateEnvironment({ ...valid(), [key]: '' })).toThrow();
  });
  it.each([
    { DATABASE_URL: 'mysql://localhost/db' },
    { DIRECT_URL: 'postgresql://example.test/db' },
    { JWT_SECRET: 'short' },
    { JWT_REFRESH_SECRET: process.env.JWT_SECRET },
    { JWT_SECRET: 'REPLACE_WITH_A_RANDOM_SECRET_1234567' },
    { NODE_ENV: 'preview' },
    { FRONTEND_URL: 'http://localhost:3000/' },
    { FRONTEND_URL: 'ftp://example.test' },
    { NODE_ENV: 'production', FRONTEND_URL: 'http://example.test' },
    { JWT_EXPIRES_IN: '1h' },
    { JWT_EXPIRES_IN: '7d', JWT_REFRESH_EXPIRES_IN: '7d' },
    { JWT_REFRESH_EXPIRES_IN: '31d' },
    { PORT: '0' },
    { PORT: 'abc' },
  ])('menolak konfigurasi tidak aman %j', (changes) => {
    expect(() => validateEnvironment({ ...valid(), ...changes })).toThrow();
  });
  it.each([
    ['15m', 900],
    ['1h', 3600],
    ['7d', 604800],
    ['30s', 30],
  ])('membaca durasi %s', (value, expected) => {
    expect(durationSeconds(value)).toBe(expected);
  });
  it.each(['0s', '15', '-1m', '2w', '9007199254740991000d'])(
    'menolak durasi %s',
    (value) => expect(() => durationSeconds(value)).toThrow(),
  );
  it('menerima database test lokal khusus', () => {
    expect(() =>
      assertSafeTestDatabase(
        process.env.DATABASE_URL,
        process.env.DIRECT_URL,
        policy(),
      ),
    ).not.toThrow();
  });
  it.each([
    undefined,
    'postgresql://postgres:postgres@db.example.test:5433/hris_test',
    'postgresql://postgres:postgres@127.0.0.1:5432/hris_test',
    'postgresql://postgres:postgres@localhost:5433/hris_dev',
    'postgresql://postgres:postgres@localhost.example.test:5433/hris_test',
    'mysql://localhost:5433/hris_test',
  ])('memblokir target test tidak aman', (value) =>
    expect(() => assertSafeTestDatabase(value, value, policy())).toThrow(),
  );
  it('memeriksa DIRECT_URL juga', () =>
    expect(() =>
      assertSafeTestDatabase(
        process.env.DATABASE_URL,
        'postgresql://db.example.test:5433/hris_test',
        policy(),
      ),
    ).toThrow());
});
