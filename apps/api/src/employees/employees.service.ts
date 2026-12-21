import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@cahyodev/database';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../common/access.service';
import { EncryptionService } from '../common/encryption.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import type { CreateEmployeeDto } from './dto/create-employee.dto';
import type { UpdateEmployeeDto } from './dto/update-employee.dto';

export const EMPLOYEE_SELECT = {
  id: true,
  tenantId: true,
  userId: true,
  employeeCode: true,
  fullName: true,
  npwp: true,
  ptkpStatus: true,
  contractType: true,
  contractStart: true,
  contractEnd: true,
  baseSalaryRupiah: true,
  bankName: true,
  nikEncrypted: true,
  bankAccountEncrypted: true,
  position: true,
  joinDate: true,
  employmentStatus: true,
  departmentId: true,
  managerId: true,
  createdAt: true,
  updatedAt: true,
  department: { select: { id: true, name: true } },
  manager: { select: { id: true, fullName: true } },
  user: { select: { email: true, role: true } },
} satisfies Prisma.EmployeeSelect;

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    @Optional() private readonly encryption?: EncryptionService,
  ) {}

  private formatEmployee<
    T extends {
      baseSalaryRupiah?: bigint | null;
      nikEncrypted?: string | null;
      bankAccountEncrypted?: string | null;
    },
  >(row: T) {
    const { nikEncrypted, bankAccountEncrypted, baseSalaryRupiah, ...rest } =
      row;
    const maskEncrypted = (encrypted?: string | null) => {
      if (!encrypted) return null;
      if (!this.encryption?.isConfigured()) return '****';
      try {
        return this.encryption.mask(this.encryption.decrypt(encrypted));
      } catch {
        return '****';
      }
    };
    return {
      ...rest,
      baseSalaryRupiah: baseSalaryRupiah?.toString() ?? '0',
      nikMasked: maskEncrypted(nikEncrypted),
      bankAccountMasked: maskEncrypted(bankAccountEncrypted),
    };
  }

  private encryptOptional(value?: string): string | undefined {
    if (!value) return undefined;
    if (!this.encryption?.isConfigured()) {
      throw new UnprocessableEntityException({
        code: 'ENCRYPTION_NOT_CONFIGURED',
        message: 'Kunci enkripsi data sensitif belum dikonfigurasi.',
      });
    }
    return this.encryption.encrypt(value);
  }

  private async checkRelations(
    user: AuthUser,
    input: { departmentId?: string; managerId?: string },
  ) {
    const tenantId = this.access.tenant(user);
    if (
      input.departmentId &&
      !(await this.prisma.department.findFirst({
        where: { id: input.departmentId, tenantId },
        select: { id: true },
      }))
    )
      throw new NotFoundException('Departemen tidak ditemukan.');
    if (input.managerId) await this.access.employee(user, input.managerId);
  }

  private async assertQuotaAvailable(
    tx: Prisma.TransactionClient,
    tenantId: string,
    incomingCount = 1,
  ) {
    // Lock tenant row so concurrent bulk imports cannot exceed maxEmployees.
    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`SELECT id FROM "tenants" WHERE id = ${tenantId} FOR UPDATE`;
    }
    const [tenant, currentCount] = await Promise.all([
      tx.tenant.findFirst({
        where: { id: tenantId, deletedAt: null },
        select: { maxEmployees: true },
      }),
      tx.employee.count({ where: { tenantId, deletedAt: null } }),
    ]);
    const maxEmployees = tenant?.maxEmployees ?? 25;
    if (currentCount + incomingCount > maxEmployees) {
      throw new UnprocessableEntityException({
        code: 'EMPLOYEE_QUOTA_EXCEEDED',
        message: `Kuota karyawan paket Anda (${maxEmployees} karyawan) telah tercapai.`,
      });
    }
  }

  async create(user: AuthUser, input: CreateEmployeeDto) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user, input.tenantId);
    await this.access.assertActiveSubscription(tenantId);
    await this.checkRelations(user, input);
    const nikEncrypted = this.encryptOptional(input.nik);
    const bankAccountEncrypted = this.encryptOptional(input.bankAccountNumber);
    const password = await bcrypt.hash(input.password, 10);
    const employeeCode =
      input.employeeCode ??
      `EMP-${randomBytes(4).toString('hex').toUpperCase()}`;
    const joinDate = input.joinDate ? new Date(input.joinDate) : new Date();
    const contractStart = input.contractStart
      ? new Date(input.contractStart)
      : joinDate;

    const created = await this.prisma.$transaction(async (tx) => {
      await this.assertQuotaAvailable(tx, tenantId, 1);
      const account = await tx.user.create({
        data: {
          email: input.email,
          password,
          role: 'EMPLOYEE',
          tenantId,
          mustChangePassword: true,
        },
        select: { id: true },
      });
      const employee = await tx.employee.create({
        data: {
          employeeCode,
          fullName: input.fullName,
          position: input.position,
          employmentStatus: input.employmentStatus ?? 'ACTIVE',
          contractType: input.contractType ?? 'PERMANENT',
          contractStart,
          contractEnd: input.contractEnd ? new Date(input.contractEnd) : null,
          ptkpStatus: input.ptkpStatus ?? 'TK_0',
          baseSalaryRupiah: BigInt(input.baseSalaryRupiah ?? 0),
          npwp: input.npwp,
          bankName: input.bankName,
          nikEncrypted,
          bankAccountEncrypted,
          tenantId,
          userId: account.id,
          departmentId: input.departmentId,
          managerId: input.managerId,
          joinDate,
        },
        select: EMPLOYEE_SELECT,
      });
      await tx.leaveBalance.create({
        data: {
          tenantId,
          employeeId: employee.id,
          leaveType: 'Cuti Tahunan',
          balance: 12,
          year: new Date().getUTCFullYear(),
        },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'CREATE_EMPLOYEE',
          entity: employee.id,
        },
        select: { id: true },
      });
      return employee;
    });
    return this.formatEmployee(created);
  }

  async createBulk(
    user: AuthUser,
    requestedTenant: string | undefined,
    employees: CreateEmployeeDto[],
  ) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user, requestedTenant);
    await this.access.assertActiveSubscription(tenantId);
    const results: {
      success: boolean;
      name: string;
      data?: unknown;
      error?: string;
    }[] = [];
    for (const employee of employees) {
      try {
        results.push({
          success: true,
          name: employee.fullName,
          data: await this.create(user, { ...employee, tenantId }),
        });
      } catch (err) {
        const message =
          err instanceof UnprocessableEntityException
            ? 'Kuota karyawan paket telah tercapai atau enkripsi belum siap.'
            : 'Karyawan gagal disimpan. Periksa email dan data terkait.';
        results.push({
          success: false,
          name: employee.fullName,
          error: message,
        });
      }
    }
    return results;
  }

  async findAll(user: AuthUser, query: ResourceQueryDto) {
    this.access.tenant(user, query.tenantId);
    const where = this.access.employeeScope(user, query.employeeId);
    const [data, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        select: EMPLOYEE_SELECT,
        ...pageArgs(query),
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.employee.count({ where }),
    ]);
    return {
      data: data.map((row) => this.formatEmployee(row)),
      meta: pageMeta(total, query),
    };
  }

  async findOne(user: AuthUser, id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: this.access.employeeScope(user, id),
      select: EMPLOYEE_SELECT,
    });
    if (!employee)
      throw new NotFoundException('Data karyawan tidak ditemukan.');
    return this.formatEmployee(employee);
  }

  async update(user: AuthUser, id: string, input: UpdateEmployeeDto) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    await this.access.employee(user, id);
    await this.checkRelations(user, input);
    const { nik, bankAccountNumber, baseSalaryRupiah, ...rest } = input;
    const nikEncrypted = this.encryptOptional(nik);
    const bankAccountEncrypted = this.encryptOptional(bankAccountNumber);

    const updated = await this.prisma.$transaction(async (tx) => {
      const employee = await tx.employee.update({
        where: { id, tenantId, deletedAt: null },
        data: {
          ...rest,
          ...(baseSalaryRupiah !== undefined
            ? { baseSalaryRupiah: BigInt(baseSalaryRupiah) }
            : {}),
          ...(nikEncrypted ? { nikEncrypted } : {}),
          ...(bankAccountEncrypted ? { bankAccountEncrypted } : {}),
          joinDate: input.joinDate ? new Date(input.joinDate) : undefined,
          contractStart: input.contractStart
            ? new Date(input.contractStart)
            : undefined,
          contractEnd: input.contractEnd
            ? new Date(input.contractEnd)
            : undefined,
        },
        select: EMPLOYEE_SELECT,
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'UPDATE_EMPLOYEE',
          entity: id,
        },
        select: { id: true },
      });
      return employee;
    });
    return this.formatEmployee(updated);
  }

  async remove(user: AuthUser, id: string) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    const employee = await this.access.employee(user, id);
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const account = await tx.user.findFirst({
        where: { id: employee.userId, tenantId },
        select: { role: true },
      });
      if (
        employee.userId === user.userId ||
        account?.role === 'COMPANY_ADMIN' ||
        account?.role === 'SUPER_ADMIN'
      ) {
        throw new ForbiddenException(
          'Akun sendiri dan pemilik perusahaan tidak dapat diarsipkan dari direktori karyawan.',
        );
      }
      const result = await tx.employee.update({
        where: { id, tenantId, deletedAt: null },
        data: { deletedAt: now, employmentStatus: 'RESIGNED' },
        select: { id: true },
      });
      await tx.user.update({
        where: { id: employee.userId, tenantId },
        data: { status: false, deletedAt: now },
        select: { id: true },
      });
      await tx.authSession.updateMany({
        where: { userId: employee.userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'ARCHIVE_EMPLOYEE',
          entity: id,
        },
        select: { id: true },
      });
      return result;
    });
  }
}
