import { PtkpStatus } from '@cahyodev/database';

export type TerCategory = 'A' | 'B' | 'C';

interface TerBracket {
  maxRupiah: number;
  ratePercent: number;
}

// PMK 168/2023 Lampiran Tarif Efektif Rata-rata (TER) Bulanan
const TER_CATEGORY_A: TerBracket[] = [
  { maxRupiah: 5_400_000, ratePercent: 0 },
  { maxRupiah: 5_650_000, ratePercent: 0.25 },
  { maxRupiah: 5_950_000, ratePercent: 0.5 },
  { maxRupiah: 6_300_000, ratePercent: 0.75 },
  { maxRupiah: 6_750_000, ratePercent: 1.0 },
  { maxRupiah: 7_500_000, ratePercent: 1.25 },
  { maxRupiah: 8_550_000, ratePercent: 1.5 },
  { maxRupiah: 9_650_000, ratePercent: 1.75 },
  { maxRupiah: 10_050_000, ratePercent: 2.0 },
  { maxRupiah: 10_350_000, ratePercent: 2.25 },
  { maxRupiah: 10_700_000, ratePercent: 2.5 },
  { maxRupiah: 11_050_000, ratePercent: 3.0 },
  { maxRupiah: 11_600_000, ratePercent: 3.5 },
  { maxRupiah: 12_500_000, ratePercent: 4.0 },
  { maxRupiah: 13_750_000, ratePercent: 5.0 },
  { maxRupiah: 15_100_000, ratePercent: 6.0 },
  { maxRupiah: 16_950_000, ratePercent: 7.0 },
  { maxRupiah: 19_750_000, ratePercent: 8.0 },
  { maxRupiah: 24_150_000, ratePercent: 9.0 },
  { maxRupiah: 26_450_000, ratePercent: 10.0 },
  { maxRupiah: 28_000_000, ratePercent: 11.0 },
  { maxRupiah: 30_050_000, ratePercent: 12.0 },
  { maxRupiah: 32_400_000, ratePercent: 13.0 },
  { maxRupiah: 35_400_000, ratePercent: 14.0 },
  { maxRupiah: 39_100_000, ratePercent: 15.0 },
  { maxRupiah: 43_850_000, ratePercent: 16.0 },
  { maxRupiah: 47_800_000, ratePercent: 17.0 },
  { maxRupiah: 51_400_000, ratePercent: 18.0 },
  { maxRupiah: 56_300_000, ratePercent: 19.0 },
  { maxRupiah: 62_200_000, ratePercent: 20.0 },
  { maxRupiah: 68_600_000, ratePercent: 21.0 },
  { maxRupiah: 77_500_000, ratePercent: 22.0 },
  { maxRupiah: 89_000_000, ratePercent: 23.0 },
  { maxRupiah: 103_000_000, ratePercent: 24.0 },
  { maxRupiah: 125_000_000, ratePercent: 25.0 },
  { maxRupiah: 157_000_000, ratePercent: 26.0 },
  { maxRupiah: 206_000_000, ratePercent: 27.0 },
  { maxRupiah: 337_000_000, ratePercent: 28.0 },
  { maxRupiah: 454_000_000, ratePercent: 29.0 },
  { maxRupiah: 550_000_000, ratePercent: 30.0 },
  { maxRupiah: 695_000_000, ratePercent: 31.0 },
  { maxRupiah: 910_000_000, ratePercent: 32.0 },
  { maxRupiah: 1_400_000_000, ratePercent: 33.0 },
  { maxRupiah: Infinity, ratePercent: 34.0 },
];

const TER_CATEGORY_B: TerBracket[] = [
  { maxRupiah: 6_200_000, ratePercent: 0 },
  { maxRupiah: 6_500_000, ratePercent: 0.25 },
  { maxRupiah: 6_850_000, ratePercent: 0.5 },
  { maxRupiah: 7_300_000, ratePercent: 0.75 },
  { maxRupiah: 9_200_000, ratePercent: 1.0 },
  { maxRupiah: 10_750_000, ratePercent: 1.5 },
  { maxRupiah: 11_250_000, ratePercent: 2.0 },
  { maxRupiah: 11_600_000, ratePercent: 2.5 },
  { maxRupiah: 12_600_000, ratePercent: 3.0 },
  { maxRupiah: 13_600_000, ratePercent: 4.0 },
  { maxRupiah: 14_950_000, ratePercent: 5.0 },
  { maxRupiah: 16_400_000, ratePercent: 6.0 },
  { maxRupiah: 18_450_000, ratePercent: 7.0 },
  { maxRupiah: 21_850_000, ratePercent: 8.0 },
  { maxRupiah: 26_000_000, ratePercent: 9.0 },
  { maxRupiah: 27_700_000, ratePercent: 10.0 },
  { maxRupiah: 29_350_000, ratePercent: 11.0 },
  { maxRupiah: 31_450_000, ratePercent: 12.0 },
  { maxRupiah: 33_950_000, ratePercent: 13.0 },
  { maxRupiah: 37_100_000, ratePercent: 14.0 },
  { maxRupiah: 41_100_000, ratePercent: 15.0 },
  { maxRupiah: 45_800_000, ratePercent: 16.0 },
  { maxRupiah: 49_500_000, ratePercent: 17.0 },
  { maxRupiah: 53_800_000, ratePercent: 18.0 },
  { maxRupiah: 58_500_000, ratePercent: 19.0 },
  { maxRupiah: 64_000_000, ratePercent: 20.0 },
  { maxRupiah: 71_000_000, ratePercent: 21.0 },
  { maxRupiah: 80_000_000, ratePercent: 22.0 },
  { maxRupiah: 93_000_000, ratePercent: 23.0 },
  { maxRupiah: 109_000_000, ratePercent: 24.0 },
  { maxRupiah: 129_000_000, ratePercent: 25.0 },
  { maxRupiah: 163_000_000, ratePercent: 26.0 },
  { maxRupiah: 211_000_000, ratePercent: 27.0 },
  { maxRupiah: 374_000_000, ratePercent: 28.0 },
  { maxRupiah: 459_000_000, ratePercent: 29.0 },
  { maxRupiah: 555_000_000, ratePercent: 30.0 },
  { maxRupiah: 704_000_000, ratePercent: 31.0 },
  { maxRupiah: 957_000_000, ratePercent: 32.0 },
  { maxRupiah: 1_405_000_000, ratePercent: 33.0 },
  { maxRupiah: Infinity, ratePercent: 34.0 },
];

const TER_CATEGORY_C: TerBracket[] = [
  { maxRupiah: 6_600_000, ratePercent: 0 },
  { maxRupiah: 6_950_000, ratePercent: 0.25 },
  { maxRupiah: 7_350_000, ratePercent: 0.5 },
  { maxRupiah: 7_800_000, ratePercent: 0.75 },
  { maxRupiah: 8_850_000, ratePercent: 1.0 },
  { maxRupiah: 9_800_000, ratePercent: 1.25 },
  { maxRupiah: 10_950_000, ratePercent: 1.5 },
  { maxRupiah: 11_200_000, ratePercent: 1.75 },
  { maxRupiah: 12_050_000, ratePercent: 2.0 },
  { maxRupiah: 12_950_000, ratePercent: 3.0 },
  { maxRupiah: 14_150_000, ratePercent: 4.0 },
  { maxRupiah: 15_550_000, ratePercent: 5.0 },
  { maxRupiah: 17_050_000, ratePercent: 6.0 },
  { maxRupiah: 19_500_000, ratePercent: 7.0 },
  { maxRupiah: 22_700_000, ratePercent: 8.0 },
  { maxRupiah: 26_600_000, ratePercent: 9.0 },
  { maxRupiah: 28_100_000, ratePercent: 10.0 },
  { maxRupiah: 30_100_000, ratePercent: 11.0 },
  { maxRupiah: 32_600_000, ratePercent: 12.0 },
  { maxRupiah: 35_400_000, ratePercent: 13.0 },
  { maxRupiah: 38_900_000, ratePercent: 14.0 },
  { maxRupiah: 43_000_000, ratePercent: 15.0 },
  { maxRupiah: 47_400_000, ratePercent: 16.0 },
  { maxRupiah: 51_200_000, ratePercent: 17.0 },
  { maxRupiah: 55_800_000, ratePercent: 18.0 },
  { maxRupiah: 60_400_000, ratePercent: 19.0 },
  { maxRupiah: 66_700_000, ratePercent: 20.0 },
  { maxRupiah: 74_500_000, ratePercent: 21.0 },
  { maxRupiah: 83_200_000, ratePercent: 22.0 },
  { maxRupiah: 95_600_000, ratePercent: 23.0 },
  { maxRupiah: 110_500_000, ratePercent: 24.0 },
  { maxRupiah: 134_000_000, ratePercent: 25.0 },
  { maxRupiah: 169_000_000, ratePercent: 26.0 },
  { maxRupiah: 221_000_000, ratePercent: 27.0 },
  { maxRupiah: 390_000_000, ratePercent: 28.0 },
  { maxRupiah: 463_000_000, ratePercent: 29.0 },
  { maxRupiah: 561_000_000, ratePercent: 30.0 },
  { maxRupiah: 709_000_000, ratePercent: 31.0 },
  { maxRupiah: 965_000_000, ratePercent: 32.0 },
  { maxRupiah: 1_419_000_000, ratePercent: 33.0 },
  { maxRupiah: Infinity, ratePercent: 34.0 },
];

export const PTKP_ANNUAL_RUPIAH: Record<PtkpStatus, number> = {
  TK_0: 54_000_000,
  TK_1: 58_500_000,
  K_0: 58_500_000,
  TK_2: 63_000_000,
  K_1: 63_000_000,
  TK_3: 67_500_000,
  K_2: 67_500_000,
  K_3: 72_000_000,
};

export function getTerCategory(ptkpStatus: PtkpStatus): TerCategory {
  if (ptkpStatus === 'TK_0' || ptkpStatus === 'TK_1' || ptkpStatus === 'K_0') {
    return 'A';
  }
  if (ptkpStatus === 'K_3') {
    return 'C';
  }
  return 'B';
}

export function getTerRatePercent(
  category: TerCategory,
  grossMonthlyRupiah: number,
): number {
  if (grossMonthlyRupiah <= 0) return 0;
  const table =
    category === 'A'
      ? TER_CATEGORY_A
      : category === 'B'
        ? TER_CATEGORY_B
        : TER_CATEGORY_C;
  const found = table.find((b) => grossMonthlyRupiah <= b.maxRupiah);
  return found ? found.ratePercent : 34.0;
}

export function calculateMonthlyTerPph21(input: {
  ptkpStatus: PtkpStatus;
  grossMonthlyRupiah: number;
}): {
  method: 'TER';
  category: TerCategory;
  ratePercent: number;
  grossMonthlyRupiah: number;
  taxRupiah: number;
} {
  const category = getTerCategory(input.ptkpStatus);
  const ratePercent = getTerRatePercent(category, input.grossMonthlyRupiah);
  const taxRupiah = Math.round((input.grossMonthlyRupiah * ratePercent) / 100);
  return {
    method: 'TER',
    category,
    ratePercent,
    grossMonthlyRupiah: Math.round(input.grossMonthlyRupiah),
    taxRupiah,
  };
}

export function calculatePasal17ProgressiveTax(pkpRupiah: number): number {
  if (pkpRupiah <= 0) return 0;
  const layers = [
    { limit: 60_000_000, rate: 0.05 },
    { limit: 250_000_000, rate: 0.15 },
    { limit: 500_000_000, rate: 0.25 },
    { limit: 5_000_000_000, rate: 0.3 },
    { limit: Infinity, rate: 0.35 },
  ];
  let remaining = pkpRupiah;
  let prevLimit = 0;
  let tax = 0;
  for (const layer of layers) {
    if (remaining <= 0) break;
    const span = layer.limit === Infinity ? remaining : layer.limit - prevLimit;
    const taxable = Math.min(remaining, span);
    tax += taxable * layer.rate;
    remaining -= taxable;
    prevLimit = layer.limit;
  }
  return Math.round(tax);
}

export function calculateDecemberPasal17Pph21(input: {
  ptkpStatus: PtkpStatus;
  annualGrossRupiah: number;
  annualBpjsEmployeeRupiah: number;
  janToNovWithheldRupiah: number;
  monthsWorked?: number;
}): {
  method: 'PASAL_17';
  annualGrossRupiah: number;
  biayaJabatanRupiah: number;
  annualBpjsEmployeeRupiah: number;
  netAnnualIncomeRupiah: number;
  ptkpRupiah: number;
  pkpRupiah: number;
  annualTaxRupiah: number;
  janToNovWithheldRupiah: number;
  taxRupiah: number;
  overwithheldRupiah: number;
} {
  const months = Math.min(12, Math.max(1, input.monthsWorked ?? 12));
  const biayaJabatanRupiah = Math.min(
    Math.round(input.annualGrossRupiah * 0.05),
    500_000 * months,
  );
  const netAnnualIncomeRupiah = Math.max(
    0,
    Math.round(
      input.annualGrossRupiah -
        biayaJabatanRupiah -
        input.annualBpjsEmployeeRupiah,
    ),
  );
  const ptkpRupiah = PTKP_ANNUAL_RUPIAH[input.ptkpStatus];
  const rawPkp = Math.max(0, netAnnualIncomeRupiah - ptkpRupiah);
  const pkpRupiah = Math.floor(rawPkp / 1000) * 1000;
  const annualTaxRupiah = calculatePasal17ProgressiveTax(pkpRupiah);
  const diff = annualTaxRupiah - Math.round(input.janToNovWithheldRupiah);
  return {
    method: 'PASAL_17',
    annualGrossRupiah: Math.round(input.annualGrossRupiah),
    biayaJabatanRupiah,
    annualBpjsEmployeeRupiah: Math.round(input.annualBpjsEmployeeRupiah),
    netAnnualIncomeRupiah,
    ptkpRupiah,
    pkpRupiah,
    annualTaxRupiah,
    janToNovWithheldRupiah: Math.round(input.janToNovWithheldRupiah),
    taxRupiah: Math.max(0, diff),
    overwithheldRupiah: Math.max(0, -diff),
  };
}
