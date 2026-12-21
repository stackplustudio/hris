BEGIN;

-- CreateEnum
CREATE TYPE "PtkpStatus" AS ENUM ('TK_0', 'TK_1', 'TK_2', 'TK_3', 'K_0', 'K_1', 'K_2', 'K_3');

-- CreateEnum
CREATE TYPE "ContractType" AS ENUM ('PERMANENT', 'CONTRACT', 'PROBATION', 'INTERN');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('PENDING', 'PAID', 'EXPIRED', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN "maxEmployees" INTEGER NOT NULL DEFAULT 25;

UPDATE "tenants" SET "maxEmployees" = CASE "subscription_plan"
  WHEN 'PRO' THEN 100
  WHEN 'ENTERPRISE' THEN 1000
  ELSE 25
END;

-- AlterTable
ALTER TABLE "users" ADD COLUMN "email_verified_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "employees" ADD COLUMN "employee_code" TEXT,
ADD COLUMN "nik_encrypted" TEXT,
ADD COLUMN "npwp" TEXT,
ADD COLUMN "ptkp_status" "PtkpStatus" NOT NULL DEFAULT 'TK_0',
ADD COLUMN "contract_type" "ContractType" NOT NULL DEFAULT 'PERMANENT',
ADD COLUMN "contract_start" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "contract_end" TIMESTAMP(3),
ADD COLUMN "base_salary_rupiah" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN "bank_name" TEXT,
ADD COLUMN "bank_account_encrypted" TEXT;

UPDATE "employees"
SET "employee_code" = 'EMP-' || upper(substring("id", 1, 8)),
    "contract_start" = "join_date"
WHERE "employee_code" IS NULL;

ALTER TABLE "employees" ALTER COLUMN "employee_code" SET NOT NULL;

-- CreateTable
CREATE TABLE "subscription_invoices" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "plan" "SubscriptionPlan" NOT NULL,
    "billing_cycle_months" INTEGER NOT NULL DEFAULT 1,
    "amount_rupiah" BIGINT NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'PENDING',
    "payment_method" TEXT,
    "midtrans_order_id" TEXT NOT NULL,
    "midtrans_snap_token" TEXT,
    "midtrans_redirect_url" TEXT,
    "midtrans_transaction_id" TEXT,
    "midtrans_status" TEXT,
    "paid_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3),
    "period_start" TIMESTAMP(3),
    "period_end" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_activation_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_activation_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employees_tenant_id_employee_code_key" ON "employees"("tenant_id", "employee_code");

-- CreateIndex
CREATE INDEX "employees_tenant_id_contract_end_idx" ON "employees"("tenant_id", "contract_end");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_invoices_invoice_number_key" ON "subscription_invoices"("invoice_number");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_invoices_midtrans_order_id_key" ON "subscription_invoices"("midtrans_order_id");

-- CreateIndex
CREATE INDEX "subscription_invoices_tenant_id_status_idx" ON "subscription_invoices"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "subscription_invoices_tenant_id_createdAt_idx" ON "subscription_invoices"("tenant_id", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "email_activation_tokens_token_hash_key" ON "email_activation_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "email_activation_tokens_user_id_consumed_at_idx" ON "email_activation_tokens"("user_id", "consumed_at");

-- CreateIndex
CREATE INDEX "email_activation_tokens_expires_at_idx" ON "email_activation_tokens"("expires_at");

-- AddForeignKey
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_activation_tokens" ADD CONSTRAINT "email_activation_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
