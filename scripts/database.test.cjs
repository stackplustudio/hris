const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  loadEnvironment,
  selectTestEnvironment,
  redact,
} = require('./database.cjs');

const url = (endpoint, pooled = false) =>
  'postgresql://hris_test_runner:example-password@' +
  endpoint +
  (pooled ? '-pooler' : '') +
  '.eu-central-1.aws.neon.tech:5432/hris_test?sslmode=require';
const application = () => ({
  DATABASE_URL: url('ep-application', true),
  DIRECT_URL: url('ep-application'),
});
const dedicated = () => ({
  TEST_DATABASE_URL: url('ep-testing', true),
  TEST_DIRECT_URL: url('ep-testing'),
  TEST_DATABASE_TARGET: 'ep-testing.eu-central-1.aws.neon.tech:5432/hris_test',
});
function directory(t) {
  const value = fs.mkdtempSync(path.join(os.tmpdir(), 'hris-environment-'));
  t.after(() => fs.rmSync(value, { recursive: true, force: true }));
  return value;
}

test('loads root environment without replacing explicit deployment variables', (t) => {
  const cwd = directory(t);
  fs.writeFileSync(path.join(cwd, '.env'), 'NODE_ENV=development\nPORT=3001\n');
  assert.deepEqual(loadEnvironment(cwd, { NODE_ENV: 'production' }), {
    NODE_ENV: 'production',
    PORT: '3001',
  });
});
test('retains the legacy API environment as a fallback', (t) => {
  const cwd = directory(t);
  fs.mkdirSync(path.join(cwd, 'apps/api'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'apps/api/.env'), 'PORT=3001\n');
  assert.equal(loadEnvironment(cwd, {}).PORT, '3001');
});
test('never falls back to application URLs when dedicated test credentials are absent', (t) => {
  assert.throws(
    () => selectTestEnvironment(application(), directory(t)),
    /TestSafetyGuard/,
  );
});
test('selects dedicated URLs and preserves application endpoints in the denylist', (t) => {
  const env = selectTestEnvironment(
    { ...application(), ...dedicated() },
    directory(t),
  );
  assert.equal(env.DATABASE_URL, dedicated().TEST_DATABASE_URL);
  assert.equal(env.DIRECT_URL, dedicated().TEST_DIRECT_URL);
  assert.match(env.PROTECTED_DATABASE_TARGETS, /ep-application/);
  assert.equal(env.NODE_ENV, 'test');
});
test('rejects the application endpoint even if its database and role have test names', (t) => {
  assert.throws(
    () =>
      selectTestEnvironment(
        {
          ...application(),
          TEST_DATABASE_URL: application().DATABASE_URL,
          TEST_DIRECT_URL: application().DIRECT_URL,
          TEST_DATABASE_TARGET:
            'ep-application.eu-central-1.aws.neon.tech:5432/hris_test',
        },
        directory(t),
      ),
    /terpisah/,
  );
});
test('test files cannot overwrite application connections or protected targets', (t) => {
  for (const name of [
    'DATABASE_URL',
    'DIRECT_URL',
    'PROTECTED_DATABASE_TARGETS',
    'NODE_ENV',
  ]) {
    const cwd = directory(t);
    fs.writeFileSync(path.join(cwd, '.env.test'), name + '=unsafe\n');
    assert.throws(
      () => selectTestEnvironment({ ...application(), ...dedicated() }, cwd),
      /hanya boleh/,
    );
  }
});
test('loads test credentials from a dedicated file without modifying the application environment', (t) => {
  const cwd = directory(t);
  fs.writeFileSync(
    path.join(cwd, '.env.test'),
    Object.entries(dedicated())
      .map(([key, value]) => key + '=' + value)
      .join('\n'),
  );
  const base = application();
  const original = { ...base };
  const env = selectTestEnvironment(base, cwd);
  assert.equal(env.DATABASE_URL, dedicated().TEST_DATABASE_URL);
  assert.deepEqual(base, original);
});
test('CI fails closed unless protected application/production targets are supplied', (t) => {
  assert.throws(
    () => selectTestEnvironment(dedicated(), directory(t)),
    /PROTECTED_DATABASE_TARGETS/,
  );
});
test('redacts complete connection strings and passwords from child process output', () => {
  const env = { TEST_DIRECT_URL: url('ep-testing') };
  const result = redact(
    env.TEST_DIRECT_URL + ' password example-password',
    env,
  );
  assert.ok(!result.includes('example-password'));
  assert.ok(!result.includes('postgresql://'));
});
