import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { pageArgs, pageMeta, PageQueryDto } from '../common/query.dto';
import {
  evaluateSubscriptionStatus,
  SUBSCRIPTION_PLANS,
} from '../billing/subscription-plans';
import type { CreateTenantDto } from './dto/create-tenant.dto';
import type { UpdateTenantDto } from './dto/update-tenant.dto';

const TENANT_SELECT = {
  id: true,
  name: true,
  subdomain: true,
  plan: true,
  maxEmployees: true,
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
    const plan = input.plan ?? 'STARTER';
    const planDef = SUBSCRIPTION_PLANS[plan];
    return this.prisma.tenant.create({
      data: {
        ...input,
        plan,
        legacyPlan: plan,
        maxEmployees: planDef.maxEmployees,
        trialEndsAt:
          plan === 'TRIAL' ? new Date(Date.now() + 14 * 86400000) : null,
      },
      select: TENANT_SELECT,
    });
  }
  async getMetrics() {
    const tenants = await this.prisma.tenant.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        plan: true,
        isActive: true,
        deletedAt: true,
        trialEndsAt: true,
        subscriptionEnd: true,
      },
    });
    const now = new Date();
    let activeTenants = 0;
    let trialTenants = 0;
    let paidTenants = 0;
    let expiredTenants = 0;
    let monthlyRecurringRevenueRupiah = 0;
    for (const tenant of tenants) {
      const evaluated = evaluateSubscriptionStatus(tenant, now);
      if (evaluated.isExpired) {
        expiredTenants += 1;
        continue;
      }
      activeTenants += 1;
      if (tenant.plan === 'TRIAL') {
        trialTenants += 1;
      } else {
        paidTenants += 1;
        monthlyRecurringRevenueRupiah +=
          SUBSCRIPTION_PLANS[tenant.plan].monthlyPriceRupiah;
      }
    }
    const totalTenants = tenants.length;
    const retentionRatePercent =
      totalTenants === 0
        ? 100
        : Number(((activeTenants / totalTenants) * 100).toFixed(2));
    return {
      totalTenants,
      activeTenants,
      trialTenants,
      paidTenants,
      expiredTenants,
      monthlyRecurringRevenueRupiah,
      retentionRatePercent,
    };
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
