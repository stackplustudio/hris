import { calculateBpjs } from './bpjs-calculator';

describe('BPJS Kesehatan & Ketenagakerjaan Calculator', () => {
  it('caps BPJS Kesehatan at Rp 12,000,000 for Rp 15,000,000 salary', () => {
    const res = calculateBpjs(15_000_000);
    expect(res.kesehatanBasisRupiah).toBe(12_000_000);
    expect(res.kesehatanCoRupiah).toBe(480_000);
    expect(res.kesehatanEmpRupiah).toBe(120_000);
    expect(res.jpBasisRupiah).toBe(10_042_300);
    expect(res.jpCoRupiah).toBe(200_846);
    expect(res.jpEmpRupiah).toBe(100_423);
    expect(res.jhtCoRupiah).toBe(555_000);
    expect(res.jhtEmpRupiah).toBe(300_000);
    expect(res.jkkCoRupiah).toBe(36_000);
    expect(res.jkmCoRupiah).toBe(45_000);
  });

  it('computes exact values below and at the Rp 12,000,000 cap', () => {
    const below = calculateBpjs(8_000_000);
    expect(below.kesehatanCoRupiah).toBe(320_000);
    expect(below.kesehatanEmpRupiah).toBe(80_000);

    const atCap = calculateBpjs(12_000_000);
    expect(atCap.kesehatanCoRupiah).toBe(480_000);
    expect(atCap.kesehatanEmpRupiah).toBe(120_000);
  });

  it('returns zeroes for zero or negative salary', () => {
    expect(calculateBpjs(0)).toMatchObject({
      kesehatanCoRupiah: 0,
      kesehatanEmpRupiah: 0,
      totalEmployeeDeductionRupiah: 0,
    });
  });
});
