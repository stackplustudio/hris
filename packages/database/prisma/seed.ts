import { assertSafeLocalDatabase } from '../test-safety';

assertSafeLocalDatabase(process.env.DATABASE_URL);
console.info('Seed tidak membuat akun atau data karyawan. Gunakan bootstrap admin satu kali bila diperlukan.');
