import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@cahyodev/database';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import {
  AccessService,
  EMPLOYEE_SUMMARY,
  HR_ROLES,
} from '../common/access.service';
import { StorageService } from '../common/storage.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import type { CreateAttendanceDto } from './dto/create-attendance.dto';
import type { UpdateAttendanceDto } from './dto/update-attendance.dto';
import {
  evaluateLateness,
  haversineMeters,
  parseSelfieAndLiveness,
  resolveWorkDate,
} from './geofence';

const ATTENDANCE_SELECT = {
  id: true,
  tenantId: true,
  employeeId: true,
  officeLocationId: true,
  shiftId: true,
  date: true,
  checkIn: true,
  checkOut: true,
  checkInLat: true,
  checkInLng: true,
  checkOutLat: true,
  checkOutLng: true,
  distanceMeters: true,
  selfieObjectPath: true,
  livenessVerified: true,
  livenessMethod: true,
  isLate: true,
  lateMinutes: true,
  status: true,
  location: true,
  notes: true,
  employee: { select: EMPLOYEE_SUMMARY },
} satisfies Prisma.AttendanceSelect;

@Injectable()
export class AttendancesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    @Optional() private readonly storage?: StorageService,
  ) {}

  async create(user: AuthUser, input: CreateAttendanceDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    await this.access.assertActiveSubscription(tenantId);
    const employeeId = input.employeeId ?? user.employeeId;
    const isHr = HR_ROLES.some((role) => role === user.role);
    if (!employeeId) throw new BadRequestException('Karyawan wajib dipilih.');
    if (!isHr && employeeId !== user.employeeId)
      throw new ForbiddenException(
        'Anda hanya dapat mencatat kehadiran sendiri.',
      );
    await this.access.employee(user, employeeId);
    const now = new Date();
    const checkIn = isHr && input.checkIn ? new Date(input.checkIn) : now;

    const officeLocation =
      typeof this.prisma.officeLocation?.findFirst === 'function'
        ? await this.prisma.officeLocation.findFirst({
            where: input.officeLocationId
              ? { id: input.officeLocationId, tenantId, isActive: true }
              : { tenantId, isActive: true },
          })
        : null;

    if (!isHr && officeLocation) {
      if (input.latitude === undefined || input.longitude === undefined) {
        throw new UnprocessableEntityException({
          code: 'LOCATION_REQUIRED',
          message: 'Koordinat GPS wajib dikirim untuk absensi kantor.',
        });
      }
      const distance = haversineMeters(
        input.latitude,
        input.longitude,
        officeLocation.latitude,
        officeLocation.longitude,
      );
      if (distance > officeLocation.geofenceRadiusMeters) {
        throw new UnprocessableEntityException({
          code: 'OUT_OF_GEOFENCE_RADIUS',
          message: `Anda berada di luar jangkauan lokasi kantor (${distance}m).`,
          distanceMeters: distance,
          maxRadiusMeters: officeLocation.geofenceRadiusMeters,
        });
      }
    }

    const distanceMeters =
      officeLocation &&
      input.latitude !== undefined &&
      input.longitude !== undefined
        ? haversineMeters(
            input.latitude,
            input.longitude,
            officeLocation.latitude,
            officeLocation.longitude,
          )
        : null;

    const timezone = officeLocation?.timezone ?? 'Asia/Jakarta';
    const workDate =
      isHr && input.date
        ? new Date(input.date)
        : resolveWorkDate(checkIn, timezone);

    const assignment =
      typeof this.prisma.shiftAssignment?.findFirst === 'function'
        ? await this.prisma.shiftAssignment.findFirst({
            where: {
              tenantId,
              employeeId,
              effectiveDate: { lte: workDate },
              OR: [{ endDate: null }, { endDate: { gte: workDate } }],
            },
            include: { shift: true },
            orderBy: { effectiveDate: 'desc' },
          })
        : null;

    const shift = assignment?.shift ?? null;
    const effectiveWorkDate =
      isHr && input.date
        ? new Date(input.date)
        : resolveWorkDate(checkIn, timezone, shift);

    let selfieObjectPath: string | null = null;
    let livenessVerified = false;
    let livenessMethod: string | null = null;

    if (
      !isHr &&
      (input.selfieBase64 !== undefined ||
        input.livenessMethod !== undefined ||
        input.livenessVerified !== undefined)
    ) {
      const selfie = parseSelfieAndLiveness({
        selfieBase64: input.selfieBase64,
        livenessVerified: input.livenessVerified,
        livenessMethod: input.livenessMethod,
      });
      const dateStr = effectiveWorkDate.toISOString().slice(0, 10);
      const objectPath = `${tenantId}/attendances/${employeeId}/${dateStr}-${randomBytes(4).toString('hex')}.${selfie.extension}`;
      if (this.storage?.isConfigured()) {
        const uploaded = await this.storage.uploadPrivate(
          objectPath,
          selfie.buffer,
          selfie.contentType,
        );
        selfieObjectPath = uploaded.path;
      } else {
        selfieObjectPath = objectPath;
      }
      livenessVerified = true;
      livenessMethod = selfie.method;
    }

    const lateness = evaluateLateness(checkIn, timezone, shift);

    return this.prisma.$transaction(async (tx) => {
      const archived = await tx.attendance.findFirst({
        where: {
          tenantId,
          employeeId,
          date: effectiveWorkDate,
          deletedAt: { not: null },
        },
        select: { id: true },
      });

      const payload = {
        officeLocationId: officeLocation?.id ?? input.officeLocationId ?? null,
        shiftId: shift?.id ?? input.shiftId ?? null,
        checkIn,
        checkOut: isHr && input.checkOut ? new Date(input.checkOut) : null,
        checkInLat: input.latitude ?? null,
        checkInLng: input.longitude ?? null,
        distanceMeters,
        selfieObjectPath,
        livenessVerified,
        livenessMethod,
        isLate:
          isHr && input.status ? input.status === 'LATE' : lateness.isLate,
        lateMinutes:
          isHr && input.status && input.status !== 'LATE'
            ? 0
            : lateness.lateMinutes,
        status: isHr ? (input.status ?? lateness.status) : lateness.status,
        location: input.location ?? officeLocation?.name ?? null,
        notes: input.notes ?? null,
        deletedAt: null,
      };

      const result = archived
        ? await tx.attendance.update({
            where: { id: archived.id },
            data: payload,
            select: ATTENDANCE_SELECT,
          })
        : await tx.attendance.create({
            data: {
              tenantId,
              employeeId,
              date: effectiveWorkDate,
              ...payload,
            },
            select: ATTENDANCE_SELECT,
          });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'CREATE_ATTENDANCE',
          entity: result.id,
        },
        select: { id: true },
      });
      return result;
    });
  }

  async findAll(user: AuthUser, query: ResourceQueryDto) {
    const tenantId = this.access.tenant(user, query.tenantId);
    const where = {
      tenantId,
      deletedAt: null,
      employee: this.access.employeeScope(user, query.employeeId),
    };
    const [data, total] = await Promise.all([
      this.prisma.attendance.findMany({
        where,
        select: ATTENDANCE_SELECT,
        ...pageArgs(query),
        orderBy: [{ date: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.attendance.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }

  async update(user: AuthUser, id: string, input: UpdateAttendanceDto) {
    const tenantId = this.access.tenant(user);
    const isHr = HR_ROLES.some((role) => role === user.role);
    const allowedEmployeeKeys = new Set([
      'checkOut',
      'checkOutLat',
      'checkOutLng',
    ]);
    if (
      !isHr &&
      Object.keys(input).some((key) => !allowedEmployeeKeys.has(key))
    )
      throw new ForbiddenException(
        'Anda hanya dapat mencatat waktu pulang sendiri.',
      );
    const record = await this.prisma.attendance.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
        employee: this.access.employeeScope(user),
      },
      select: ATTENDANCE_SELECT,
    });
    if (!record) throw new NotFoundException('Data kehadiran tidak ditemukan.');
    if (!isHr && record.employeeId !== user.employeeId)
      throw new ForbiddenException();
    if (!isHr && (!record.checkIn || record.checkOut || !input.checkOut))
      throw new ConflictException(
        'Kehadiran ini tidak dapat dicatat pulang kembali.',
      );
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.attendance.update({
        where: {
          id,
          tenantId,
          deletedAt: null,
          ...(!isHr ? { checkOut: null } : {}),
        },
        data: isHr
          ? {
              ...input,
              date: input.date ? new Date(input.date) : undefined,
              checkIn: input.checkIn ? new Date(input.checkIn) : undefined,
              checkOut: input.checkOut ? new Date(input.checkOut) : undefined,
            }
          : {
              checkOut: new Date(),
              ...(input.checkOutLat !== undefined
                ? { checkOutLat: input.checkOutLat }
                : {}),
              ...(input.checkOutLng !== undefined
                ? { checkOutLng: input.checkOutLng }
                : {}),
            },
        select: ATTENDANCE_SELECT,
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actorId: user.userId,
          action: 'UPDATE_ATTENDANCE',
          entity: id,
        },
        select: { id: true },
      });
      return result;
    });
  }

  async remove(user: AuthUser, id: string) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    return this.prisma.attendance.update({
      where: { id, tenantId, deletedAt: null },
      data: { deletedAt: new Date() },
      select: { id: true },
    });
  }
}
