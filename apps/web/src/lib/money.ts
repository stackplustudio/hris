const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
});

export function formatRupiah(value: string | number): string {
  if (typeof value === 'number' && !Number.isSafeInteger(value)) return 'Nilai tidak valid';
  if (!/^-?\d+$/.test(String(value))) return 'Nilai tidak valid';
  return rupiah.format(BigInt(value));
}
