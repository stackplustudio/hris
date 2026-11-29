import { assertSafeTestDatabase } from '@cahyodev/database';

if (!process.env.TEST_DATABASE_URL || !process.env.TEST_DIRECT_URL)
  throw new Error(
    '[TestSafetyGuard] TEST_DATABASE_URL dan TEST_DIRECT_URL wajib diisi; tidak memakai koneksi aplikasi sebagai fallback.',
  );
assertSafeTestDatabase(
  process.env.TEST_DATABASE_URL,
  process.env.TEST_DIRECT_URL,
  {
    expectedTarget: process.env.TEST_DATABASE_TARGET,
    protectedTargets: process.env.PROTECTED_DATABASE_TARGETS,
  },
);
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: process.env.TEST_DATABASE_URL,
  DIRECT_URL: process.env.TEST_DIRECT_URL,
  JWT_SECRET: 'integration-access-key-not-for-production-000001',
  JWT_REFRESH_SECRET: 'integration-refresh-key-not-for-production-000002',
  JWT_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '7d',
  FRONTEND_URL: 'http://localhost:3000',
});
