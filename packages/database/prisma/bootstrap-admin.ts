import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
import { assertSafeLocalDatabase } from '../test-safety';

async function main(): Promise<void> {
  assertSafeLocalDatabase(process.env.DATABASE_URL);
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('BOOTSTRAP_ADMIN_EMAIL wajib valid.');
  if (!password || Buffer.byteLength(password, 'utf8') < 12 || Buffer.byteLength(password, 'utf8') > 72) throw new Error('Password bootstrap wajib 12 sampai 72 byte.');
  const prisma = new PrismaClient();
  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new Error('Akun sudah ada. Bootstrap tidak mengubah role atau password akun existing.');
    await prisma.user.create({ data: { email, password: await hash(password, 10), role: 'SUPER_ADMIN', mustChangePassword: true }, select: { id: true } });
    console.info('Admin platform dibuat. Password wajib diperbarui pada login pertama.');
  } finally {
    await prisma.$disconnect();
  }
}
void main().catch(() => {
  console.error('Bootstrap gagal. Periksa target database, input, dan apakah akun sudah terdaftar.');
  process.exitCode = 1;
});
