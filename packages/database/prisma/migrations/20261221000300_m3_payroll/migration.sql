-- AlterEnum
ALTER TYPE "PayrollStatus" ADD VALUE 'APPROVED';

-- AlterTable
ALTER TABLE "Payroll" ADD COLUMN "period_month" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "period_year" INTEGER NOT NULL DEFAULT 2026,
ADD COLUMN "overtime_pay_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "gross_salary_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "bpjs_kesehatan_co_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "bpjs_kesehatan_emp_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "bpjs_tk_co_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "bpjs_tk_emp_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "pph21_amount_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "rate_version" TEXT NOT NULL DEFAULT 'PMK-168-2023-v1',
ADD COLUMN "calculation_trace" JSONB,
ADD COLUMN "is_published" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "published_at" TIMESTAMP(3),
ADD COLUMN "company_approved_by_id" TEXT,
ADD COLUMN "company_approved_at" TIMESTAMP(3),
ADD COLUMN "finance_validated_by_id" TEXT,
ADD COLUMN "finance_validated_at" TIMESTAMP(3),
ADD COLUMN "paid_at" TIMESTAMP(3),
ADD COLUMN "slip_object_path" TEXT;

-- Backfill period_month and period_year from legacy period text
UPDATE "Payroll"
SET
  "period_month" = CASE
    WHEN lower("period") LIKE '%januari%' OR "period" ~ '^[0-9]{4}-01$' THEN 1
    WHEN lower("period") LIKE '%februari%' OR "period" ~ '^[0-9]{4}-02$' THEN 2
    WHEN lower("period") LIKE '%maret%' OR "period" ~ '^[0-9]{4}-03$' THEN 3
    WHEN lower("period") LIKE '%april%' OR "period" ~ '^[0-9]{4}-04$' THEN 4
    WHEN lower("period") LIKE '%mei%' OR "period" ~ '^[0-9]{4}-05$' THEN 5
    WHEN lower("period") LIKE '%juni%' OR "period" ~ '^[0-9]{4}-06$' THEN 6
    WHEN lower("period") LIKE '%juli%' OR "period" ~ '^[0-9]{4}-07$' THEN 7
    WHEN lower("period") LIKE '%agustus%' OR "period" ~ '^[0-9]{4}-08$' THEN 8
    WHEN lower("period") LIKE '%september%' OR "period" ~ '^[0-9]{4}-09$' THEN 9
    WHEN lower("period") LIKE '%oktober%' OR "period" ~ '^[0-9]{4}-10$' THEN 10
    WHEN lower("period") LIKE '%november%' OR "period" ~ '^[0-9]{4}-11$' THEN 11
    WHEN lower("period") LIKE '%desember%' OR "period" ~ '^[0-9]{4}-12$' THEN 12
    ELSE 1
  END,
  "period_year" = COALESCE(NULLIF(substring("period" FROM '([0-9]{4})'), '')::integer, 2026),
  "gross_salary_rupiah" = COALESCE("basicSalaryRupiah", 0) + COALESCE("allowanceRupiah", 0),
  "is_published" = ("status" = 'PAID');

-- AlterTable
ALTER TABLE "TaxBpjsConfig" ADD COLUMN "bpjs_kesehatan_co_rate" DOUBLE PRECISION NOT NULL DEFAULT 4.0,
ADD COLUMN "bpjs_kesehatan_cap_rupiah" BIGINT NOT NULL DEFAULT 12000000,
ADD COLUMN "bpjs_jkk_rate" DOUBLE PRECISION NOT NULL DEFAULT 0.24,
ADD COLUMN "bpjs_jkm_rate" DOUBLE PRECISION NOT NULL DEFAULT 0.30,
ADD COLUMN "bpjs_jht_co_rate" DOUBLE PRECISION NOT NULL DEFAULT 3.7,
ADD COLUMN "bpjs_jht_emp_rate" DOUBLE PRECISION NOT NULL DEFAULT 2.0,
ADD COLUMN "bpjs_jp_co_rate" DOUBLE PRECISION NOT NULL DEFAULT 2.0,
ADD COLUMN "bpjs_jp_emp_rate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
ADD COLUMN "bpjs_jp_cap_rupiah" BIGINT NOT NULL DEFAULT 10042300,
ADD COLUMN "rate_version" TEXT NOT NULL DEFAULT 'PMK-168-2023-v1',
ADD COLUMN "effective_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE UNIQUE INDEX "Payroll_tenantId_employeeId_period_year_period_month_key" ON "Payroll"("tenantId", "employeeId", "period_year", "period_month");

-- CreateIndex
CREATE INDEX "Payroll_tenantId_deletedAt_period_year_period_month_idx" ON "Payroll"("tenantId", "deletedAt", "period_year", "period_month");
