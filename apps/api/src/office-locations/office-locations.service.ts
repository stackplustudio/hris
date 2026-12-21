import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { AccessService } from '../common/access.service';
import { pageArgs, pageMeta, PageQueryDto } from '../common/query.dto';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateOfficeLocationDto,
  UpdateOfficeLocationDto,
} from './dto/office-location.dto';

@Injectable()
export class OfficeLocationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async create(user: AuthUser, input: CreateOfficeLocationDto) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    await this.access.assertActiveSubscription(tenantId);
    return this.prisma.officeLocation.create({
      data: {
        tenantId,
        name: input.name,
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        geofenceRadiusMeters: input.geofenceRadiusMeters ?? 50,
        timezone: input.timezone ?? 'Asia/Jakarta',
        isActive: input.isActive ?? true,
      },
    });
  }

  async findAll(user: AuthUser, query: PageQueryDto) {
    const tenantId = this.access.tenant(user);
    const where = { tenantId };
    const [data, total] = await Promise.all([
      this.prisma.officeLocation.findMany({
        where,
        ...pageArgs(query),
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      }),
      this.prisma.officeLocation.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }

  async update(user: AuthUser, id: string, input: UpdateOfficeLocationDto) {
    this.access.assertHr(user);
    const tenantId = this.access.tenant(user);
    const existing = await this.prisma.officeLocation.findFirst({
      where: { id, tenantId },
      select: { id: true },
    });
    if (!existing)
      throw new NotFoundException('Lokasi kantor tidak ditemukan.');
    return this.prisma.officeLocation.update({
      where: { id },
      data: input,
    });
  }
}
