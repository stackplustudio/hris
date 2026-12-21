import {
  calculateDecemberPasal17Pph21,
  calculateMonthlyTerPph21,
  calculatePasal17ProgressiveTax,
  getTerCategory,
  getTerRatePercent,
} from './pph21-calculator';

describe('PPh 21 TER & Pasal 17 Calculator (PMK 168/2023)', () => {
  it('maps PTKP statuses to TER categories A, B, and C', () => {
    expect(getTerCategory('TK_0')).toBe('A');
    expect(getTerCategory('TK_1')).toBe('A');
    expect(getTerCategory('K_0')).toBe('A');
    expect(getTerCategory('TK_2')).toBe('B');
    expect(getTerCategory('K_1')).toBe('B');
    expect(getTerCategory('K_2')).toBe('B');
    expect(getTerCategory('K_3')).toBe('C');
  });

  it('computes March TK/0 gross Rp 8,500,000 at 1.5% = Rp 127,500', () => {
    const res = calculateMonthlyTerPph21({
      ptkpStatus: 'TK_0',
      grossMonthlyRupiah: 8_500_000,
    });
    expect(res).toMatchObject({
      method: 'TER',
      category: 'A',
      ratePercent: 1.5,
      taxRupiah: 127_500,
    });
  });

  it('handles zero, category B, category C, and top brackets', () => {
    expect(getTerRatePercent('A', 0)).toBe(0);
    expect(getTerRatePercent('A', 5_400_000)).toBe(0);
    expect(getTerRatePercent('B', 10_000_000)).toBe(1.5);
    expect(getTerRatePercent('C', 10_000_000)).toBe(1.5);
    expect(getTerRatePercent('A', 2_000_000_000)).toBe(34);
    expect(getTerRatePercent('B', 2_000_000_000)).toBe(34);
    expect(getTerRatePercent('C', 2_000_000_000)).toBe(34);
  });

  it('computes Pasal 17 progressive tax across all brackets', () => {
    expect(calculatePasal17ProgressiveTax(0)).toBe(0);
    expect(calculatePasal17ProgressiveTax(50_000_000)).toBe(2_500_000);
    expect(calculatePasal17ProgressiveTax(100_000_000)).toBe(
      60_000_000 * 0.05 + 40_000_000 * 0.15,
    );
    expect(calculatePasal17ProgressiveTax(6_000_000_000)).toBeGreaterThan(
      1_000_000_000,
    );
  });

  it('reconciles December Pasal 17 minus Jan-Nov withheld tax', () => {
    // 120,000,000 annual gross, 6,000,000 biaya jabatan, 3,600,000 BPJS -> net 110,400,000
    // TK/0 PTKP 54,000,000 -> PKP 56,400,000 -> annual tax 2,820,000
    const res = calculateDecemberPasal17Pph21({
      ptkpStatus: 'TK_0',
      annualGrossRupiah: 120_000_000,
      annualBpjsEmployeeRupiah: 3_600_000,
      janToNovWithheldRupiah: 2_000_000,
    });
    expect(res).toMatchObject({
      method: 'PASAL_17',
      biayaJabatanRupiah: 6_000_000,
      pkpRupiah: 56_400_000,
      annualTaxRupiah: 2_820_000,
      taxRupiah: 820_000,
      overwithheldRupiah: 0,
    });

    const over = calculateDecemberPasal17Pph21({
      ptkpStatus: 'TK_0',
      annualGrossRupiah: 120_000_000,
      annualBpjsEmployeeRupiah: 3_600_000,
      janToNovWithheldRupiah: 3_500_000,
    });
    expect(over.taxRupiah).toBe(0);
    expect(over.overwithheldRupiah).toBe(680_000);
  });
});
