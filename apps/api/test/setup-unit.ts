Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5433/hris_test',
  DIRECT_URL: 'postgresql://postgres:postgres@127.0.0.1:5433/hris_test',
  TEST_DATABASE_TARGET: '127.0.0.1:5433/hris_test',
  PROTECTED_DATABASE_TARGETS: '127.0.0.1:5432/hris_dev',
  JWT_SECRET: 'test-access-secret-not-for-production-000001',
  JWT_REFRESH_SECRET: 'test-refresh-secret-not-for-production-000002',
  JWT_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '7d',
  FRONTEND_URL: 'http://localhost:3000',
  PORT: '3001',
});
