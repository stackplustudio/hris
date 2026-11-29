import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { pageArgs, pageMeta, PageQueryDto } from '../common/query.dto';
import type { CreateTenantDto } from './dto/create-tenant.dto';
import type { UpdateTenantDto } from './dto/update-tenant.dto';

const TENANT_SELECT = {
  id: true,
  name: true,
  subdomain: true,
  plan: true,
  isActive: true,
  trialEndsAt: true,
  subscriptionEnd: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}
  create(input: CreateTenantDto) {
    return this.prisma.tenant.create({
      data: { ...input, legacyPlan: input.plan },
      select: TENANT_SELECT,
    });
  }
  async findAll(query: PageQueryDto) {
    const where = { deletedAt: null };
    const [data, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where,
        select: TENANT_SELECT,
        ...pageArgs(query),
        orderBy: { id: 'asc' },
      }),
      this.prisma.tenant.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }
  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, deletedAt: null },
      select: TENANT_SELECT,
    });
    if (!tenant) throw new NotFoundException('Perusahaan tidak ditemukan.');
    return tenant;
  }
  async update(id: string, input: UpdateTenantDto) {
    await this.findOne(id);
    return this.prisma.tenant.update({
      where: { id, deletedAt: null },
      data: { ...input, legacyPlan: input.plan },
      select: TENANT_SELECT,
    });
  }
  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.tenant.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), isActive: false },
        select: { id: true },
      });
      await tx.authSession.updateMany({
        where: { user: { tenantId: id }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return result;
    });
  }
}
