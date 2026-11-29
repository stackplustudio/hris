export interface TestServerIdentity {
  database: string;
  role: string;
  privileged: boolean;
}

export interface TestDatabasePolicy {
  expectedTarget: string | undefined;
  protectedTargets: string | undefined;
}

const localHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);

function reject(message: string): never {
  throw new Error('[TestSafetyGuard] ' + message);
}

function parseConnection(value: string | undefined): URL {
  if (!value) reject('URL database wajib diisi secara eksplisit.');
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    reject('Format URL database tidak valid.');
  }
  if (!['postgresql:', 'postgres:'].includes(url.protocol) || url.hash)
    reject('Gunakan koneksi PostgreSQL tanpa fragment.');
  if (!/^\/[A-Za-z0-9_]+$/.test(url.pathname))
    reject('Nama database harus berupa identifier sederhana.');
  const allowed = new Set([
    'sslmode',
    'channel_binding',
    'pgbouncer',
    'connection_limit',
    'connect_timeout',
    'pool_timeout',
    'schema',
  ]);
  for (const [key, setting] of url.searchParams) {
    if (
      !allowed.has(key) ||
      (key === 'schema' && setting !== 'public') ||
      url.searchParams.getAll(key).length !== 1
    )
      reject('Parameter koneksi tidak diizinkan atau berulang.');
  }
  if (!localHosts.has(url.hostname)) {
    if (!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname))
      reject('Host cloud harus endpoint Neon yang valid.');
    if (!url.username || !url.password || (url.port && url.port !== '5432'))
      reject('Kredensial Neon dan port 5432 wajib benar.');
    if (url.searchParams.get('sslmode') !== 'require')
      reject('Koneksi Neon wajib memakai sslmode=require.');
  }
  return url;
}

function directHost(hostname: string): string {
  return hostname.replace(/-pooler\./, '.');
}

function identity(url: URL): string {
  return directHost(url.hostname) + ':' + (url.port || '5432') + url.pathname;
}

function parseTarget(value: string): string {
  let target: URL;
  try {
    target = new URL('postgresql://' + value);
  } catch {
    reject('Identitas target tidak valid.');
  }
  if (
    target.username ||
    target.password ||
    target.search ||
    target.hash ||
    !/^\/[A-Za-z0-9_]+$/.test(target.pathname) ||
    value !== identity(target)
  )
    reject(
      'Target harus berupa host-direct:port/nama_database tanpa kredensial.',
    );
  if (
    !localHosts.has(target.hostname) &&
    !/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(target.hostname)
  )
    reject('Identitas target hanya menerima Neon atau host lokal.');
  return identity(target);
}

export function assertDatabasePair(
  value: string | undefined,
  directValue: string | undefined,
): { runtime: URL; direct: URL; target: string } {
  const runtime = parseConnection(value);
  const direct = parseConnection(directValue);
  if (
    identity(runtime) !== identity(direct) ||
    runtime.username !== direct.username
  )
    reject(
      'DATABASE_URL dan DIRECT_URL harus menunjuk endpoint, database, dan role yang sama.',
    );
  if (
    direct.hostname.includes('-pooler.') ||
    direct.searchParams.has('pgbouncer')
  )
    reject('DIRECT_URL harus berupa koneksi langsung tanpa pooler.');
  if (
    !localHosts.has(runtime.hostname) &&
    !runtime.hostname.includes('-pooler.')
  )
    reject('DATABASE_URL Neon harus memakai endpoint pooled.');
  return { runtime, direct, target: identity(direct) };
}

export function databaseTarget(value: string | undefined): string {
  return identity(parseConnection(value));
}

export function assertSafeLocalDatabase(value: string | undefined): URL {
  const url = parseConnection(value);
  if (!localHosts.has(url.hostname))
    reject('Skrip lokal tidak menerima database cloud.');
  return url;
}

export function assertSafeTestDatabase(
  value: string | undefined,
  directValue: string | undefined,
  policy: TestDatabasePolicy,
): void {
  const { runtime, direct, target } = assertDatabasePair(value, directValue);
  if (!policy.expectedTarget || parseTarget(policy.expectedTarget) !== target)
    reject('TEST_DATABASE_TARGET harus cocok persis dengan target test.');
  if (!policy.protectedTargets?.trim())
    reject(
      'Daftar PROTECTED_DATABASE_TARGETS wajib tersedia; jangan mengosongkannya untuk melewati guard.',
    );
  const protectedTargets = policy.protectedTargets
    .split(',')
    .map((item) => parseTarget(item.trim()));
  // A different database name on the production endpoint is not sufficient isolation.
  const endpointOf = (item: string) => {
    const parsed = new URL('postgresql://' + item);
    return (
      (localHosts.has(parsed.hostname) ? 'loopback' : parsed.hostname) +
      ':' +
      parsed.port
    );
  };
  if (protectedTargets.some((item) => endpointOf(item) === endpointOf(target)))
    reject(
      'Endpoint test harus terpisah dari seluruh endpoint aplikasi/production yang dilindungi.',
    );
  const name = direct.pathname.slice(1);
  if (!/^(test_[A-Za-z0-9_]+|[A-Za-z0-9_]+_test)$/.test(name))
    reject('Nama database test wajib memakai awalan test_ atau akhiran _test.');
  if (localHosts.has(runtime.hostname)) {
    if (runtime.port !== '5433')
      reject('Opsi database test lokal hanya memakai port 5433.');
  } else if (!/(^|_)test(_|$)/.test(decodeURIComponent(runtime.username))) {
    reject('Gunakan role Neon khusus test yang memiliki segmen nama test.');
  }
}

export function assertTestServerIdentity(
  actual: TestServerIdentity | undefined,
  directValue: string | undefined,
): void {
  const direct = parseConnection(directValue);
  if (
    !actual ||
    actual.database !== direct.pathname.slice(1) ||
    actual.role !== decodeURIComponent(direct.username)
  )
    reject('Identitas server tidak sesuai target test; tidak mengubah data.');
  if (!localHosts.has(direct.hostname) && actual.privileged)
    reject(
      'Role Neon test tidak boleh memiliki atau mewarisi hak superuser, create role/database, replication, atau bypass RLS.',
    );
}

export function assertMigrationTarget(
  value: string | undefined,
  directValue: string | undefined,
  expectedTarget: string | undefined,
): void {
  const { target } = assertDatabasePair(value, directValue);
  if (!expectedTarget || parseTarget(expectedTarget) !== target)
    reject(
      'DB_MIGRATION_TARGET wajib cocok dengan target yang telah ditinjau sebelum migrasi.',
    );
}
