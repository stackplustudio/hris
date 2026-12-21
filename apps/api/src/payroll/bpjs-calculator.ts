export interface BpjsRatesConfig {
  bpjsKesehatanCoRate: number;
  bpjsKesehatanEmpRate: number;
  bpjsKesehatanCapRupiah: number;
  bpjsJkkRate: number;
  bpjsJkmRate: number;
  bpjsJhtCoRate: number;
  bpjsJhtEmpRate: number;
  bpjsJpCoRate: number;
  bpjsJpEmpRate: number;
  bpjsJpCapRupiah: number;
}

export const DEFAULT_BPJS_RATES: BpjsRatesConfig = {
  bpjsKesehatanCoRate: 4.0,
  bpjsKesehatanEmpRate: 1.0,
  bpjsKesehatanCapRupiah: 12_000_000,
  bpjsJkkRate: 0.24,
  bpjsJkmRate: 0.3,
  bpjsJhtCoRate: 3.7,
  bpjsJhtEmpRate: 2.0,
  bpjsJpCoRate: 2.0,
  bpjsJpEmpRate: 1.0,
  bpjsJpCapRupiah: 10_042_300,
};

export function calculateBpjs(
  baseSalaryRupiah: number,
  overrides: Partial<BpjsRatesConfig> = {},
) {
  const cfg: BpjsRatesConfig = { ...DEFAULT_BPJS_RATES };
  for (const key of Object.keys(overrides) as (keyof BpjsRatesConfig)[]) {
    const val = overrides[key];
    if (val !== undefined && val !== null) {
      cfg[key] = val;
    }
  }
  if (!Number.isFinite(baseSalaryRupiah) || baseSalaryRupiah <= 0) {
    return {
      kesehatanBasisRupiah: 0,
      jpBasisRupiah: 0,
      kesehatanCoRupiah: 0,
      kesehatanEmpRupiah: 0,
      jkkCoRupiah: 0,
      jkmCoRupiah: 0,
      jhtCoRupiah: 0,
      jhtEmpRupiah: 0,
      jpCoRupiah: 0,
      jpEmpRupiah: 0,
      tkCoTotalRupiah: 0,
      tkEmpTotalRupiah: 0,
      taxableEmployerBenefitRupiah: 0,
      totalEmployeeDeductionRupiah: 0,
      totalCompanyContributionRupiah: 0,
    };
  }

  const kesehatanBasisRupiah = Math.min(
    baseSalaryRupiah,
    cfg.bpjsKesehatanCapRupiah,
  );
  const jpBasisRupiah = Math.min(baseSalaryRupiah, cfg.bpjsJpCapRupiah);

  const kesehatanCoRupiah = Math.round(
    (kesehatanBasisRupiah * cfg.bpjsKesehatanCoRate) / 100,
  );
  const kesehatanEmpRupiah = Math.round(
    (kesehatanBasisRupiah * cfg.bpjsKesehatanEmpRate) / 100,
  );

  const jkkCoRupiah = Math.round((baseSalaryRupiah * cfg.bpjsJkkRate) / 100);
  const jkmCoRupiah = Math.round((baseSalaryRupiah * cfg.bpjsJkmRate) / 100);
  const jhtCoRupiah = Math.round((baseSalaryRupiah * cfg.bpjsJhtCoRate) / 100);
  const jhtEmpRupiah = Math.round(
    (baseSalaryRupiah * cfg.bpjsJhtEmpRate) / 100,
  );
  const jpCoRupiah = Math.round((jpBasisRupiah * cfg.bpjsJpCoRate) / 100);
  const jpEmpRupiah = Math.round((jpBasisRupiah * cfg.bpjsJpEmpRate) / 100);

  const tkCoTotalRupiah = jkkCoRupiah + jkmCoRupiah + jhtCoRupiah + jpCoRupiah;
  const tkEmpTotalRupiah = jhtEmpRupiah + jpEmpRupiah;
  const taxableEmployerBenefitRupiah =
    kesehatanCoRupiah + jkkCoRupiah + jkmCoRupiah;

  return {
    kesehatanBasisRupiah,
    jpBasisRupiah,
    kesehatanCoRupiah,
    kesehatanEmpRupiah,
    jkkCoRupiah,
    jkmCoRupiah,
    jhtCoRupiah,
    jhtEmpRupiah,
    jpCoRupiah,
    jpEmpRupiah,
    tkCoTotalRupiah,
    tkEmpTotalRupiah,
    taxableEmployerBenefitRupiah,
    totalEmployeeDeductionRupiah: kesehatanEmpRupiah + tkEmpTotalRupiah,
    totalCompanyContributionRupiah: kesehatanCoRupiah + tkCoTotalRupiah,
  };
}
