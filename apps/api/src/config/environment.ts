import { assertDatabasePair, assertSafeTestDatabase } from '@cahyodev/database';
export function validateEnvironment(input: Record<string, unknown>) {
  for (const key of [
    'DATABASE_URL',
    'DIRECT_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_EXPIRES_IN',
    'JWT_REFRESH_EXPIRES_IN',
    'FRONTEND_URL',
    'NODE_ENV',
  ]) {
    if (typeof input[key] !== 'string' || !input[key].trim())
      throw new Error('Konfigurasi wajib belum diisi: ' + key);
  }
  assertDatabasePair(String(input.DATABASE_URL), String(input.DIRECT_URL));
  if (input.NODE_ENV === 'test')
    assertSafeTestDatabase(
      String(input.DATABASE_URL),
      String(input.DIRECT_URL),
      {
        expectedTarget: input.TEST_DATABASE_TARGET as string | undefined,
        protectedTargets: input.PROTECTED_DATABASE_TARGETS as
          string | undefined,
      },
    );
  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (
      String(input[key]).length < 32 ||
      /REPLACE|generate|placeholder/i.test(String(input[key]))
    )
      throw new Error('Secret acak minimal 32 karakter wajib diisi: ' + key);
  }
  if (input.JWT_SECRET === input.JWT_REFRESH_SECRET)
    throw new Error('Secret access dan refresh wajib berbeda.');
  if (!['development', 'test', 'production'].includes(String(input.NODE_ENV)))
    throw new Error('NODE_ENV tidak valid.');
  const frontend = new URL(String(input.FRONTEND_URL));
  if (
    frontend.origin !== input.FRONTEND_URL ||
    !['http:', 'https:'].includes(frontend.protocol) ||
    (input.NODE_ENV === 'production' && frontend.protocol !== 'https:')
  )
    throw new Error(
      'FRONTEND_URL harus berupa origin valid, dengan HTTPS di production.',
    );
  const accessSeconds = durationSeconds(String(input.JWT_EXPIRES_IN));
  const refreshSeconds = durationSeconds(String(input.JWT_REFRESH_EXPIRES_IN));
  if (
    accessSeconds > 900 ||
    refreshSeconds <= accessSeconds ||
    refreshSeconds > 2592000
  )
    throw new Error(
      'Access token maksimal 15 menit; refresh token harus lebih lama, maksimal 30 hari.',
    );
  const port = Number(input.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('PORT tidak valid.');
  const midtransFlag = input.MIDTRANS_IS_PRODUCTION;
  let midtransIsProduction = false;
  if (typeof midtransFlag === 'boolean') {
    midtransIsProduction = midtransFlag;
  } else if (typeof midtransFlag === 'string' && midtransFlag.trim() !== '') {
    const normalized = midtransFlag.trim().toLowerCase();
    if (normalized === 'true') midtransIsProduction = true;
    else if (normalized === 'false') midtransIsProduction = false;
    else
      throw new Error('MIDTRANS_IS_PRODUCTION harus bernilai true atau false.');
  } else if (midtransFlag !== undefined) {
    throw new Error('MIDTRANS_IS_PRODUCTION harus bernilai true atau false.');
  }
  const encryptionKey = input.PAYROLL_ENCRYPTION_KEY;
  if (
    typeof encryptionKey === 'string' &&
    encryptionKey.trim() !== '' &&
    !/^[0-9a-fA-F]{64}$/.test(encryptionKey.trim())
  ) {
    throw new Error(
      'PAYROLL_ENCRYPTION_KEY harus berupa 64 karakter heksadesimal (32 byte).',
    );
  }
  const supabaseUrl = input.SUPABASE_URL;
  if (typeof supabaseUrl === 'string' && supabaseUrl.trim() !== '') {
    const parsedSupabase = new URL(supabaseUrl.trim());
    if (
      !['http:', 'https:'].includes(parsedSupabase.protocol) ||
      (input.NODE_ENV === 'production' && parsedSupabase.protocol !== 'https:')
    ) {
      throw new Error(
        'SUPABASE_URL harus berupa URL valid (HTTPS di production).',
      );
    }
  }
  return {
    ...input,
    PORT: port,
    MIDTRANS_IS_PRODUCTION: midtransIsProduction,
    ACCESS_TOKEN_SECONDS: accessSeconds,
    REFRESH_TOKEN_SECONDS: refreshSeconds,
  };
}

export function durationSeconds(value: string): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(value);
  if (!match)
    throw new Error('Durasi token harus memakai satuan s, m, h, atau d.');
  const factors: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  const seconds = Number(match[1]) * factors[match[2]];
  if (!Number.isSafeInteger(seconds) || seconds <= 0)
    throw new Error('Durasi token tidak valid.');
  return seconds;
}
