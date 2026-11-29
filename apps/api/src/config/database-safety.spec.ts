import {
  assertTestServerIdentity,
  assertDatabasePair,
  assertMigrationTarget,
  assertSafeTestDatabase,
  databaseTarget,
} from '@cahyodev/database';

const connection = (
  endpoint: string,
  database: string,
  role = 'hris_test_runner',
  pooled = false,
  query = 'sslmode=require',
) =>
  'postgresql://' +
  role +
  ':example-password@' +
  endpoint +
  (pooled ? '-pooler' : '') +
  '.eu-central-1.aws.neon.tech:5432/' +
  database +
  '?' +
  query;
const pair = () =>
  [
    connection('ep-testing', 'hris_test', undefined, true),
    connection('ep-testing', 'hris_test'),
  ] as const;
const policy = () => ({
  expectedTarget: 'ep-testing.eu-central-1.aws.neon.tech:5432/hris_test',
  protectedTargets: 'ep-production.eu-central-1.aws.neon.tech:5432/neondb',
});

describe('Neon connection and production isolation', () => {
  it('accepts separate pooled runtime and direct migration URLs', () => {
    expect(assertDatabasePair(...pair()).target).toBe(policy().expectedTarget);
    expect(databaseTarget(pair()[0])).toBe(databaseTarget(pair()[1]));
    expect(() => assertSafeTestDatabase(...pair(), policy())).not.toThrow();
  });
  it.each([
    [undefined, pair()[1]],
    [pair()[0], undefined],
    [pair()[1], pair()[1]],
    [pair()[0], pair()[0]],
    [pair()[0], connection('ep-other', 'hris_test')],
    [pair()[0], connection('ep-testing', 'other_test')],
    [pair()[0], connection('ep-testing', 'hris_test', 'other_test_runner')],
    [
      connection('ep-testing', 'hris_test', undefined, true, 'sslmode=disable'),
      pair()[1],
    ],
    [
      pair()[0],
      connection('ep-testing', 'hris_test', undefined, false, 'sslmode=prefer'),
    ],
    [
      pair()[0],
      connection(
        'ep-testing',
        'hris_test',
        undefined,
        false,
        'sslmode=require&pgbouncer=true',
      ),
    ],
    [
      pair()[0],
      connection(
        'ep-testing',
        'hris_test',
        undefined,
        false,
        'sslmode=require&schema=production',
      ),
    ],
    [
      pair()[0],
      connection(
        'ep-testing',
        'hris_test',
        undefined,
        false,
        'sslmode=require&options=-chost=production',
      ),
    ],
    [
      pair()[0],
      connection(
        'ep-testing',
        'hris_test',
        undefined,
        false,
        'sslmode=require&sslmode=disable',
      ),
    ],
    [pair()[0], pair()[1].replace('.neon.tech', '.neon.tech.evil.test')],
    ['not a database URL', pair()[1]],
  ])(
    'rejects invalid, ambiguous, or rerouted connections',
    (runtime, direct) => {
      expect(() => assertDatabasePair(runtime, direct)).toThrow();
    },
  );
  it.each([
    { expectedTarget: undefined },
    { expectedTarget: 'ep-other.eu-central-1.aws.neon.tech:5432/hris_test' },
    {
      expectedTarget:
        'ep-testing-pooler.eu-central-1.aws.neon.tech:5432/hris_test',
    },
    {
      expectedTarget:
        'user:password@ep-testing.eu-central-1.aws.neon.tech:5432/hris_test',
    },
    { protectedTargets: undefined },
    { protectedTargets: '' },
    { protectedTargets: 'ep-testing.eu-central-1.aws.neon.tech:5432/neondb' },
    {
      protectedTargets:
        'ep-production.eu-central-1.aws.neon.tech:5432/neondb,ep-testing.eu-central-1.aws.neon.tech:5432/other_test',
    },
  ])(
    'fails closed when test policy is missing or overlaps production',
    (override) => {
      expect(() =>
        assertSafeTestDatabase(...pair(), { ...policy(), ...override }),
      ).toThrow();
    },
  );
  it('does not allow production database names even on a different branch', () => {
    expect(() =>
      assertSafeTestDatabase(
        connection('ep-testing', 'neondb', undefined, true),
        connection('ep-testing', 'neondb'),
        {
          ...policy(),
          expectedTarget: 'ep-testing.eu-central-1.aws.neon.tech:5432/neondb',
        },
      ),
    ).toThrow();
  });
  it('requires a dedicated test role', () => {
    expect(() =>
      assertSafeTestDatabase(
        connection('ep-testing', 'hris_test', 'neondb_owner', true),
        connection('ep-testing', 'hris_test', 'neondb_owner'),
        policy(),
      ),
    ).toThrow();
  });
  it('requires explicit reviewed identity for application migrations', () => {
    expect(() => assertMigrationTarget(...pair(), undefined)).toThrow();
    expect(() =>
      assertMigrationTarget(
        ...pair(),
        'ep-production.eu-central-1.aws.neon.tech:5432/neondb',
      ),
    ).toThrow();
    expect(() =>
      assertMigrationTarget(...pair(), policy().expectedTarget),
    ).not.toThrow();
  });
  it.each([
    undefined,
    { database: 'neondb', role: 'hris_test_runner', privileged: false },
    { database: 'hris_test', role: 'production_owner', privileged: false },
    { database: 'hris_test', role: 'hris_test_runner', privileged: true },
  ])(
    'rejects unexpected server identity or inherited administrative privileges',
    (identity) => {
      expect(() => assertTestServerIdentity(identity, pair()[1])).toThrow();
    },
  );
  it('accepts the actual dedicated database and unprivileged role', () => {
    expect(() =>
      assertTestServerIdentity(
        { database: 'hris_test', role: 'hris_test_runner', privileged: false },
        pair()[1],
      ),
    ).not.toThrow();
  });
  it('treats loopback host aliases as the same protected endpoint', () => {
    expect(() =>
      assertSafeTestDatabase(
        'postgresql://postgres:example-password@127.0.0.1:5433/hris_test',
        'postgresql://postgres:example-password@127.0.0.1:5433/hris_test',
        {
          expectedTarget: '127.0.0.1:5433/hris_test',
          protectedTargets: 'localhost:5433/hris_production',
        },
      ),
    ).toThrow();
  });
});
