import { SubscriptionPlan } from '@cahyodev/database';

export interface PlanDefinition {
  plan: SubscriptionPlan;
  label: string;
  maxEmployees: number;
  monthlyPriceRupiah: number;
}

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlan, PlanDefinition> = {
  TRIAL: {
    plan: 'TRIAL',
    label: 'Uji Coba 14 Hari',
    maxEmployees: 25,
    monthlyPriceRupiah: 0,
  },
  STARTER: {
    plan: 'STARTER',
    label: 'Starter',
    maxEmployees: 25,
    monthlyPriceRupiah: 299_000,
  },
  PRO: {
    plan: 'PRO',
    label: 'Pro',
    maxEmployees: 100,
    monthlyPriceRupiah: 799_000,
  },
  ENTERPRISE: {
    plan: 'ENTERPRISE',
    label: 'Enterprise',
    maxEmployees: 1000,
    monthlyPriceRupiah: 1_999_000,
  },
};

export type EffectiveSubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'EXPIRED';

export function evaluateSubscriptionStatus(
  tenant: {
    plan: SubscriptionPlan;
    isActive: boolean;
    deletedAt: Date | null;
    trialEndsAt: Date | null;
    subscriptionEnd: Date | null;
  },
  now: Date = new Date(),
): {
  status: EffectiveSubscriptionStatus;
  isExpired: boolean;
  expiresAt: Date | null;
} {
  if (!tenant.isActive || tenant.deletedAt) {
    return {
      status: 'EXPIRED',
      isExpired: true,
      expiresAt: tenant.subscriptionEnd ?? tenant.trialEndsAt ?? null,
    };
  }
  if (tenant.plan === 'TRIAL') {
    const expiresAt = tenant.trialEndsAt;
    const isExpired = !expiresAt || now.getTime() >= expiresAt.getTime();
    return {
      status: isExpired ? 'EXPIRED' : 'TRIAL',
      isExpired,
      expiresAt,
    };
  }
  if (tenant.subscriptionEnd) {
    const isExpired = now.getTime() >= tenant.subscriptionEnd.getTime();
    return {
      status: isExpired ? 'EXPIRED' : 'ACTIVE',
      isExpired,
      expiresAt: tenant.subscriptionEnd,
    };
  }
  if (tenant.trialEndsAt && now.getTime() >= tenant.trialEndsAt.getTime()) {
    return {
      status: 'EXPIRED',
      isExpired: true,
      expiresAt: tenant.trialEndsAt,
    };
  }
  return {
    status: 'ACTIVE',
    isExpired: false,
    expiresAt: null,
  };
}

export function addUtcMonths(base: Date, months: number): Date {
  const result = new Date(base.getTime());
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
}
