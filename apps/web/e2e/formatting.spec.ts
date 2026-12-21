import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatRupiah } from '../src/lib/money';
import { csvCell } from '../src/lib/csv';

test('integer rupiah preserves all digits and rejects unsafe numbers', () => {
  expect(formatRupiah('9007199254740993')).toContain('9.007.199.254.740.993');
  expect(formatRupiah(9007199254740992)).toBe('Nilai tidak valid');
  expect(formatRupiah('12.5')).toBe('Nilai tidak valid');
  expect(formatRupiah(0)).toContain('0');
});

test('CSV cells quote separators and prevent spreadsheet formula execution', () => {
  expect(csvCell('=HYPERLINK("https://example.test")')).toBe('"\'=HYPERLINK(""https://example.test"")"');
  expect(csvCell('Nama, dengan koma')).toBe('"Nama, dengan koma"');
  expect(csvCell('-5000')).toBe('"-5000"');
  expect(csvCell(null)).toBe('""');
});

test('auth token colors meet text and control contrast requirements', () => {
  const css = readFileSync(resolve(__dirname, '../src/app/globals.css'), 'utf8');
  const tokens = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map(match => [match[1], match[2]]));
  const luminance = (hex: string) => {
    const values = [1, 3, 5].map(start => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
  };
  const pairs: [string, string, number][] = [
    ['brand-ink-dark', 'brand-surface', 4.5],
    ['brand-ink', 'brand-surface', 4.5],
    ['brand-ink-muted', 'brand-surface', 4.5],
    ['brand-primary', 'brand-background', 4.5],
    ['primary-foreground', 'brand-primary', 4.5],
    ['primary-foreground', 'brand-primary-dark', 4.5],
    ['danger-dark', 'brand-surface', 4.5],
    ['brand-line-strong', 'brand-surface', 3],
    ['brand-line-strong', 'brand-background', 3],
    ['brand-primary-dark', 'brand-primary-soft', 4.5],
    ['brand-ink-muted', 'brand-surface-alt', 4.5],
    ['danger-dark', 'danger-soft', 4.5],
    ['brand-primary', 'brand-surface', 3],
  ];
  for (const [foreground, background, minimum] of pairs) {
    expect(tokens[foreground], foreground).toBeTruthy();
    const light = luminance(tokens[foreground]), dark = luminance(tokens[background]);
    const ratio = (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
    expect(ratio, foreground + '/' + background).toBeGreaterThanOrEqual(minimum);
  }
});
