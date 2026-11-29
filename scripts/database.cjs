const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { parseEnv } = require('node:util');
const { spawnSync } = require('node:child_process');
const {
  assertDatabasePair,
  assertMigrationTarget,
  assertSafeTestDatabase,
  assertTestServerIdentity,
  databaseTarget,
} = require('../packages/database/dist/test-safety.js');

const root = resolve(__dirname, '..');
const databaseDirectory = resolve(root, 'packages/database');
const apiDirectory = resolve(root, 'apps/api');
let activeEnvironment = { ...process.env };

function loadEnvironment(directory = root, inherited = process.env) {
  const environment = { ...inherited };
  const source = [
    resolve(directory, '.env'),
    resolve(directory, 'apps/api/.env'),
  ].find(existsSync);
  if (source) {
    for (const [key, value] of Object.entries(
      parseEnv(readFileSync(source, 'utf8')),
    )) {
      if (environment[key] === undefined) environment[key] = value;
    }
  }
  return environment;
}

function selectTestEnvironment(environment, directory = root) {
  const selected = { ...environment };
  const testFile = resolve(directory, '.env.test');
  if (existsSync(testFile)) {
    const entries = parseEnv(readFileSync(testFile, 'utf8'));
    const allowed = new Set([
      'TEST_DATABASE_URL',
      'TEST_DIRECT_URL',
      'TEST_DATABASE_TARGET',
    ]);
    if (Object.keys(entries).some((key) => !allowed.has(key)))
      throw new Error(
        '[TestSafetyGuard] .env.test hanya boleh berisi tiga variabel TEST_DATABASE_*/TEST_DIRECT_URL.',
      );
    for (const [key, value] of Object.entries(entries)) {
      if (selected[key] === undefined) selected[key] = value;
    }
  }
  const protectedTargets = new Set(
    (environment.PROTECTED_DATABASE_TARGETS || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );
  for (const key of ['DATABASE_URL', 'DIRECT_URL']) {
    if (environment[key])
      protectedTargets.add(databaseTarget(environment[key]));
  }
  const policy = {
    expectedTarget: selected.TEST_DATABASE_TARGET,
    protectedTargets: [...protectedTargets].join(','),
  };
  if (
    !selected.TEST_DATABASE_URL ||
    !selected.TEST_DIRECT_URL ||
    !selected.TEST_DATABASE_TARGET
  )
    throw new Error(
      '[TestSafetyGuard] Isi TEST_DATABASE_URL, TEST_DIRECT_URL, dan TEST_DATABASE_TARGET pada .env.test atau CI; tidak memakai URL aplikasi sebagai fallback.',
    );
  assertSafeTestDatabase(
    selected.TEST_DATABASE_URL,
    selected.TEST_DIRECT_URL,
    policy,
  );
  return {
    ...selected,
    NODE_ENV: 'test',
    DATABASE_URL: selected.TEST_DATABASE_URL,
    DIRECT_URL: selected.TEST_DIRECT_URL,
    PROTECTED_DATABASE_TARGETS: policy.protectedTargets,
    JWT_SECRET: 'integration-access-key-not-for-production-000001',
    JWT_REFRESH_SECRET: 'integration-refresh-key-not-for-production-000002',
    JWT_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
    FRONTEND_URL: 'http://localhost:3000',
  };
}

function redact(output, environment) {
  let result = String(output || '').replace(
    /postgres(?:ql)?:\/\/[^\s"'<>]+/gi,
    '[REDACTED_DATABASE_URL]',
  );
  for (const key of [
    'DATABASE_URL',
    'DIRECT_URL',
    'TEST_DATABASE_URL',
    'TEST_DIRECT_URL',
  ]) {
    try {
      const password = new URL(environment[key]).password;
      for (const value of [password, decodeURIComponent(password)]) {
        if (value) result = result.split(value).join('[REDACTED_PASSWORD]');
      }
    } catch {
      /* Missing optional connections do not add redaction patterns. */
    }
  }
  return result;
}

function runNode(script, args, environment, cwd) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd,
    env: environment,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.stdout) process.stdout.write(redact(result.stdout, environment));
  if (result.stderr) process.stderr.write(redact(result.stderr, environment));
  if (result.error) throw new Error('Proses database tidak dapat dijalankan.');
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    return false;
  }
  return true;
}

async function verifyTestServer(environment) {
  const { PrismaClient } = require('../packages/database/dist');
  const client = new PrismaClient({
    datasources: { db: { url: environment.DIRECT_URL } },
  });
  try {
    const [actual] = await client.$queryRawUnsafe(
      "SELECT current_database()::text AS database, current_user::text AS role, EXISTS (SELECT 1 FROM pg_roles WHERE (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls) AND pg_has_role(current_user, oid, 'MEMBER')) AS privileged",
    );
    assertTestServerIdentity(actual, environment.DIRECT_URL);
  } finally {
    await client.$disconnect();
  }
}

async function main(mode) {
  let environment = loadEnvironment();
  activeEnvironment = environment;
  const test = ['integration', 'migrate:test', 'check:test'].includes(mode);
  if (test) {
    environment = selectTestEnvironment(environment);
    activeEnvironment = environment;
    await verifyTestServer(environment);
  } else assertDatabasePair(environment.DATABASE_URL, environment.DIRECT_URL);
  if (mode === 'integration') {
    const jest = require.resolve('jest/bin/jest', { paths: [apiDirectory] });
    return runNode(
      jest,
      ['--config', './test/jest-e2e.json', '--runInBand'],
      environment,
      apiDirectory,
    );
  }
  const prisma = require.resolve('prisma', { paths: [databaseDirectory] });
  const invoke = (args) =>
    runNode(prisma, args, environment, databaseDirectory);
  if (mode === 'validate') return invoke(['validate']);
  if (!['migrate', 'migrate:test', 'check', 'check:test'].includes(mode))
    throw new Error('Mode database tidak dikenal.');
  if (mode === 'migrate')
    assertMigrationTarget(
      environment.DATABASE_URL,
      environment.DIRECT_URL,
      environment.DB_MIGRATION_TARGET,
    );
  if (mode.startsWith('migrate') && !invoke(['migrate', 'deploy']))
    return false;
  const statusOk = invoke(['migrate', 'status']);
  // The datasource is switched only in this child process; no secret enters CLI arguments.
  environment = { ...environment, DATABASE_URL: environment.DIRECT_URL };
  const diffOk = runNode(
    prisma,
    [
      'migrate',
      'diff',
      '--from-schema-datasource',
      'prisma/schema.prisma',
      '--to-schema-datamodel',
      'prisma/schema.prisma',
      '--exit-code',
    ],
    environment,
    databaseDirectory,
  );
  return statusOk && diffOk;
}

module.exports = { loadEnvironment, selectTestEnvironment, redact, main };
if (require.main === module) {
  main(process.argv[2]).catch((error) => {
    console.error(
      redact(
        error instanceof Error ? error.message : 'Operasi database gagal.',
        activeEnvironment,
      ),
    );
    process.exitCode = 1;
  });
}
