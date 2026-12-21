-- AlterEnum
ALTER TYPE "AttendanceStatus" ADD VALUE 'ON_LEAVE';
ALTER TYPE "AttendanceStatus" ADD VALUE 'HOLIDAY';

-- CreateEnum
CREATE TYPE "ShiftType" AS ENUM ('MORNING', 'MID', 'NIGHT', 'FLEXIBLE');

-- CreateEnum
CREATE TYPE "ShiftSwapStatus" AS ENUM ('PENDING_TARGET', 'PENDING_MANAGER', 'APPROVED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OvertimeDayType" AS ENUM ('WORKDAY', 'WEEKEND_HOLIDAY');

-- CreateEnum
CREATE TYPE "OvertimeStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "employees" ADD COLUMN "office_location_id" TEXT;

-- AlterTable
ALTER TABLE "attendances" ADD COLUMN "office_location_id" TEXT,
ADD COLUMN "shift_id" TEXT,
ADD COLUMN "check_in_lat" DOUBLE PRECISION,
ADD COLUMN "check_in_lng" DOUBLE PRECISION,
ADD COLUMN "check_out_lat" DOUBLE PRECISION,
ADD COLUMN "check_out_lng" DOUBLE PRECISION,
ADD COLUMN "distance_meters" INTEGER,
ADD COLUMN "selfie_object_path" TEXT,
ADD COLUMN "liveness_verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "liveness_method" TEXT,
ADD COLUMN "is_late" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "late_minutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "notes" TEXT;

-- CreateTable
CREATE TABLE "office_locations" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "geofence_radius_meters" INTEGER NOT NULL DEFAULT 50,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Jakarta',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "office_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shifts" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "ShiftType" NOT NULL DEFAULT 'MORNING',
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "late_grace_period_minutes" INTEGER NOT NULL DEFAULT 15,
    "crosses_midnight" BOOLEAN NOT NULL DEFAULT false,
    "is_flexible" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shift_assignments" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "shift_id" TEXT NOT NULL,
    "effective_date" DATE NOT NULL,
    "end_date" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shift_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shift_swap_requests" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "requester_id" TEXT NOT NULL,
    "target_employee_id" TEXT NOT NULL,
    "requester_shift_id" TEXT NOT NULL,
    "target_shift_id" TEXT NOT NULL,
    "swap_date" DATE NOT NULL,
    "reason" TEXT,
    "status" "ShiftSwapStatus" NOT NULL DEFAULT 'PENDING_TARGET',
    "approved_by_id" TEXT,
    "decided_at" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shift_swap_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "overtime_requests" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "day_type" "OvertimeDayType" NOT NULL DEFAULT 'WORKDAY',
    "reason" TEXT NOT NULL,
    "status" "OvertimeStatus" NOT NULL DEFAULT 'PENDING',
    "approved_by_id" TEXT,
    "decided_at" TIMESTAMP(3),
    "calculated_pay_rupiah" BIGINT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "overtime_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "office_locations_tenant_id_id_key" ON "office_locations"("tenant_id", "id");

-- CreateIndex
CREATE INDEX "office_locations_tenant_id_is_active_idx" ON "office_locations"("tenant_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "shifts_tenant_id_id_key" ON "shifts"("tenant_id", "id");

-- CreateIndex
CREATE INDEX "shifts_tenant_id_idx" ON "shifts"("tenant_id");

-- CreateIndex
CREATE INDEX "shift_assignments_tenant_id_employee_id_effective_date_idx" ON "shift_assignments"("tenant_id", "employee_id", "effective_date");

-- CreateIndex
CREATE INDEX "shift_swap_requests_tenant_id_swap_date_status_idx" ON "shift_swap_requests"("tenant_id", "swap_date", "status");

-- CreateIndex
CREATE INDEX "shift_swap_requests_tenant_id_requester_id_idx" ON "shift_swap_requests"("tenant_id", "requester_id");

-- CreateIndex
CREATE INDEX "shift_swap_requests_tenant_id_target_employee_id_idx" ON "shift_swap_requests"("tenant_id", "target_employee_id");

-- CreateIndex
CREATE INDEX "overtime_requests_tenant_id_employee_id_date_idx" ON "overtime_requests"("tenant_id", "employee_id", "date");

-- CreateIndex
CREATE INDEX "overtime_requests_tenant_id_status_idx" ON "overtime_requests"("tenant_id", "status");

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_tenant_id_office_location_id_fkey" FOREIGN KEY ("tenant_id", "office_location_id") REFERENCES "office_locations"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_tenant_id_office_location_id_fkey" FOREIGN KEY ("tenant_id", "office_location_id") REFERENCES "office_locations"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_tenant_id_shift_id_fkey" FOREIGN KEY ("tenant_id", "shift_id") REFERENCES "shifts"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "office_locations" ADD CONSTRAINT "office_locations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_assignments" ADD CONSTRAINT "shift_assignments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_assignments" ADD CONSTRAINT "shift_assignments_tenant_id_employee_id_fkey" FOREIGN KEY ("tenant_id", "employee_id") REFERENCES "employees"("tenant_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_assignments" ADD CONSTRAINT "shift_assignments_tenant_id_shift_id_fkey" FOREIGN KEY ("tenant_id", "shift_id") REFERENCES "shifts"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_swap_requests" ADD CONSTRAINT "shift_swap_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "overtime_requests" ADD CONSTRAINT "overtime_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "overtime_requests" ADD CONSTRAINT "overtime_requests_tenant_id_employee_id_fkey" FOREIGN KEY ("tenant_id", "employee_id") REFERENCES "employees"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
