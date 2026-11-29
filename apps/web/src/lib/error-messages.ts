import axios from 'axios';

const messages: Record<string, string> = {
  VALIDATION_FAILED: 'Periksa kembali isian formulir.',
  ACCESS_DENIED: 'Anda tidak memiliki izin untuk tindakan ini.',
  TENANT_ACCESS_DENIED: 'Anda tidak memiliki akses ke perusahaan ini.',
  PASSWORD_CHANGE_REQUIRED: 'Perbarui password sementara Anda terlebih dahulu.',
  INVALID_ORIGIN: 'Permintaan ditolak. Muat ulang halaman dan coba lagi.',
  DUPLICATE_DATA: 'Data tersebut sudah terdaftar. Periksa kembali isian Anda.',
  NOT_FOUND: 'Data tidak ditemukan.',
  INVALID_RELATION: 'Data terkait tidak valid atau masih digunakan.',
  DATA_CONFLICT: 'Data berubah selama diproses. Muat ulang dan coba lagi.',
  DATABASE_UNAVAILABLE: 'Layanan sedang tidak tersedia. Coba lagi beberapa saat.',
  PAYROLL_ENGINE_NOT_READY: 'Payroll belum dapat dihitung. Hubungi admin perusahaan.',
  HTTP_401: 'Sesi berakhir atau kredensial tidak sesuai. Silakan masuk kembali.',
  HTTP_403: 'Anda tidak memiliki izin untuk tindakan ini.',
  HTTP_404: 'Data tidak ditemukan.',
  HTTP_409: 'Data sudah berubah atau bertabrakan dengan data lain. Muat ulang dan coba lagi.',
  HTTP_422: 'Tindakan belum dapat dilakukan. Periksa data dan status pengajuan.',
  HTTP_429: 'Terlalu banyak percobaan. Tunggu satu menit sebelum mencoba lagi.',
};
export function getErrorMessage(error: unknown, fallback = 'Terjadi kesalahan. Silakan coba lagi.'): string {
  if (!axios.isAxiosError<{ code?: string }>(error)) return fallback;
  if (!error.response) return 'Koneksi terputus. Periksa koneksi internet Anda.';
  if (error.response.status >= 500) return 'Layanan sedang tidak tersedia. Silakan coba lagi.';
  return messages[error.response.data?.code ?? 'HTTP_' + error.response.status] ?? fallback;
}
