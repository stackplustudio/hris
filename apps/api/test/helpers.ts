import { ConfigService } from '@nestjs/config';
import type { Role } from '@cahyodev/database';
import { randomUUID } from 'node:crypto';
import type { AuthUser } from '../src/auth/auth-user';
import type { PrismaService } from '../src/prisma/prisma.service';

export const TENANT = '11111111-1111-4111-8111-111111111111';
export const OTHER_TENANT = '22222222-2222-4222-8222-222222222222';
export const USER = '33333333-3333-4333-8333-333333333333';
export const EMPLOYEE = '44444444-4444-4444-8444-444444444444';
export const OTHER_EMPLOYEE = '55555555-5555-4555-8555-555555555555';
export const SESSION = '66666666-6666-4666-8666-666666666666';
export function actor(
  role: Role = 'COMPANY_ADMIN',
  extra: Partial<AuthUser> = {},
): AuthUser {
  return {
    userId: USER,
    tenantId: TENANT,
    employeeId: EMPLOYEE,
    role,
    sessionId: SESSION,
    mustChangePassword: false,
    ...extra,
  };
}
function delegate() {
  return {
    findFirst: jest.fn().mockResolvedValue(null),
    findUnique: jest.fn().mockResolvedValue(null),
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    create: jest
      .fn()
      .mockImplementation((input: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: randomUUID(), ...input.data }),
      ),
    update: jest.fn().mockResolvedValue({ id: EMPLOYEE }),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    upsert: jest.fn().mockResolvedValue({ id: EMPLOYEE, balance: 12 }),
    groupBy: jest.fn().mockResolvedValue([]),
  };
}
export function database() {
  const db = {
    user: delegate(),
    tenant: delegate(),
    employee: delegate(),
    department: delegate(),
    attendance: delegate(),
    leaveRequest: delegate(),
    leaveBalance: delegate(),
    payroll: delegate(),
    payrollComponent: delegate(),
    performanceGoal: delegate(),
    taxBpjsConfig: delegate(),
    candidate: delegate(),
    auditLog: delegate(),
    authSession: delegate(),
    passwordResetToken: delegate(),
    subscriptionInvoice: delegate(),
    emailActivationToken: delegate(),
    officeLocation: delegate(),
    shift: delegate(),
    shiftAssignment: delegate(),
    shiftSwapRequest: delegate(),
    overtimeRequest: delegate(),
    $queryRaw: jest.fn().mockResolvedValue([{ value: 1 }]),
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    $transaction: jest.fn(),
  };
  db.$transaction.mockImplementation((operation: unknown) => {
    if (typeof operation === 'function')
      return (operation as (transaction: typeof db) => Promise<unknown>)(db);
    return Promise.all(operation as Promise<unknown>[]);
  });
  return db;
}
export type TestDatabase = ReturnType<typeof database>;
export const prismaMock = (db: TestDatabase) => db as unknown as PrismaService;
export function config() {
  return new ConfigService({
    ...process.env,
    ACCESS_TOKEN_SECONDS: 900,
    REFRESH_TOKEN_SECONDS: 604800,
  });
}
export function employee(extra: Record<string, unknown> = {}) {
  return {
    id: EMPLOYEE,
    tenantId: TENANT,
    userId: USER,
    managerId: null,
    fullName: 'Karyawan uji',
    position: 'Posisi uji',
    deletedAt: null,
    ...extra,
  };
}
