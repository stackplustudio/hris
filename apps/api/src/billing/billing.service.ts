import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { AuthUser } from '../auth/auth-user';
import { AccessService } from '../common/access.service';
import { pageArgs, pageMeta, PageQueryDto } from '../common/query.dto';
import { PrismaService } from '../prisma/prisma.service';
import type { CheckoutBillingDto } from './dto/checkout-billing.dto';
import {
  addUtcMonths,
  evaluateSubscriptionStatus,
  SUBSCRIPTION_PLANS,
} from './subscription-plans';

export interface MidtransWebhookPayload {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  transaction_id?: string;
  payment_type?: string;
  fraud_status?: string;
}

@Injectable()
export class BillingService {
  private readonly serverKey: string;
  private readonly clientKey: string;
  private readonly isProduction: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    config: ConfigService,
  ) {
    this.serverKey = (config.get<string>('MIDTRANS_SERVER_KEY') ?? '').trim();
    this.clientKey = (config.get<string>('MIDTRANS_CLIENT_KEY') ?? '').trim();
    this.isProduction = Boolean(config.get<boolean>('MIDTRANS_IS_PRODUCTION'));
  }

  async getStatus(user: AuthUser) {
    const tenantId = this.access.tenant(user);
    const [tenant, activeEmployees] = await Promise.all([
      this.prisma.tenant.findFirst({
        where: { id: tenantId, deletedAt: null },
        select: {
          id: true,
          name: true,
          subdomain: true,
          plan: true,
          maxEmployees: true,
          isActive: true,
          deletedAt: true,
          trialEndsAt: true,
          subscriptionEnd: true,
        },
      }),
      this.prisma.employee.count({
        where: { tenantId, deletedAt: null },
      }),
    ]);
    if (!tenant) throw new NotFoundException('Perusahaan tidak ditemukan.');
    const evaluated = evaluateSubscriptionStatus(tenant);
    return {
      tenantId: tenant.id,
      companyName: tenant.name,
      subdomain: tenant.subdomain,
      plan: tenant.plan,
      subscriptionStatus: evaluated.status,
      isExpired: evaluated.isExpired,
      expiresAt: evaluated.expiresAt,
      trialEndsAt: tenant.trialEndsAt,
      subscriptionEnd: tenant.subscriptionEnd,
      maxEmployees: tenant.maxEmployees,
      activeEmployees,
      availablePlans: Object.values(SUBSCRIPTION_PLANS).filter(
        (item) => item.plan !== 'TRIAL',
      ),
    };
  }

  async listInvoices(user: AuthUser, query: PageQueryDto) {
    const tenantId = this.access.tenant(user);
    const where = { tenantId };
    const [rows, total] = await Promise.all([
      this.prisma.subscriptionInvoice.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...pageArgs(query),
      }),
      this.prisma.subscriptionInvoice.count({ where }),
    ]);
    return {
      data: rows.map((row) => ({
        ...row,
        amountRupiah: Number(row.amountRupiah),
      })),
      meta: pageMeta(total, query),
    };
  }

  async createCheckout(user: AuthUser, input: CheckoutBillingDto) {
    const tenantId = this.access.tenant(user);
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!tenant) throw new NotFoundException('Perusahaan tidak ditemukan.');
    if (!this.serverKey) {
      throw new ServiceUnavailableException(
        'Konfigurasi Midtrans server key belum tersedia.',
      );
    }

    const planDef = SUBSCRIPTION_PLANS[input.plan];
    const months = input.billingCycleMonths ?? 1;
    const amountRupiah = planDef.monthlyPriceRupiah * months;
    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = randomBytes(3).toString('hex').toUpperCase();
    const invoiceNumber = `INV-${dateStamp}-${suffix}`;
    const midtransOrderId = `SUB-${tenantId.slice(0, 8)}-${now.getTime()}-${suffix}`;

    const snapEndpoint = this.isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

    const enabledPayments =
      input.paymentMethod === 'QRIS'
        ? ['gopay', 'qris']
        : input.paymentMethod === 'CARD'
          ? ['credit_card']
          : input.paymentMethod === 'VA'
            ? ['bca_va', 'bni_va', 'bri_va', 'permata_va', 'other_va']
            : undefined;

    const snapResponse = await fetch(snapEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.serverKey}:`).toString('base64')}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: midtransOrderId,
          gross_amount: amountRupiah,
        },
        item_details: [
          {
            id: input.plan,
            price: planDef.monthlyPriceRupiah,
            quantity: months,
            name: `StackPlus HRIS ${planDef.label} (${months} bulan)`,
          },
        ],
        customer_details: {
          first_name: tenant.name,
        },
        ...(enabledPayments ? { enabled_payments: enabledPayments } : {}),
      }),
    });

    if (!snapResponse.ok) {
      throw new ServiceUnavailableException(
        'Gagal membuat transaksi pembayaran Midtrans.',
      );
    }

    const snapData = (await snapResponse.json()) as {
      token?: string;
      redirect_url?: string;
    };
    if (!snapData.token) {
      throw new ServiceUnavailableException(
        'Respons token Midtrans tidak valid.',
      );
    }

    const invoice = await this.prisma.subscriptionInvoice.create({
      data: {
        tenantId,
        invoiceNumber,
        plan: input.plan,
        billingCycleMonths: months,
        amountRupiah: BigInt(amountRupiah),
        status: 'PENDING',
        paymentMethod: input.paymentMethod ?? null,
        midtransOrderId,
        midtransSnapToken: snapData.token,
        midtransRedirectUrl: snapData.redirect_url ?? null,
        expiresAt: new Date(now.getTime() + 24 * 3600 * 1000),
      },
    });

    return {
      invoice: {
        ...invoice,
        amountRupiah: Number(invoice.amountRupiah),
      },
      snapToken: snapData.token,
      redirectUrl: snapData.redirect_url ?? null,
      clientKey: this.clientKey,
      isProduction: this.isProduction,
    };
  }

  private verifyMidtransSignature(payload: MidtransWebhookPayload): void {
    if (!this.serverKey) {
      throw new ServiceUnavailableException(
        'Midtrans server key belum diatur.',
      );
    }
    const orderId = String(payload.order_id ?? '');
    const statusCode = String(payload.status_code ?? '');
    const grossAmount = String(payload.gross_amount ?? '');
    const provided = String(payload.signature_key ?? '');
    if (!orderId || !statusCode || !grossAmount || !provided) {
      throw new BadRequestException(
        'Payload notifikasi Midtrans tidak lengkap.',
      );
    }
    const expected = createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${this.serverKey}`)
      .digest('hex');
    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(provided.toLowerCase(), 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !timingSafeEqual(expectedBuf, providedBuf)
    ) {
      throw new ForbiddenException(
        'Tanda tangan notifikasi Midtrans tidak valid.',
      );
    }
  }

  async handleMidtransWebhook(payload: MidtransWebhookPayload) {
    this.verifyMidtransSignature(payload);
    const orderId = String(payload.order_id);
    const invoice = await this.prisma.subscriptionInvoice.findUnique({
      where: { midtransOrderId: orderId },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice tidak ditemukan.');
    }

    const grossAmount = Number(payload.gross_amount);
    if (
      !Number.isFinite(grossAmount) ||
      Math.round(grossAmount) !== Number(invoice.amountRupiah)
    ) {
      throw new BadRequestException('Nominal pembayaran tidak sesuai invoice.');
    }

    if (invoice.status === 'PAID') {
      return { ok: true, idempotent: true, status: 'PAID' };
    }

    const txStatus = String(payload.transaction_status ?? '').toLowerCase();
    const fraudStatus = String(payload.fraud_status ?? '').toLowerCase();
    const isPaid =
      txStatus === 'settlement' ||
      (txStatus === 'capture' && fraudStatus !== 'challenge');

    if (isPaid) {
      const now = new Date();
      return this.prisma.$transaction(async (tx) => {
        const updated = await tx.subscriptionInvoice.updateMany({
          where: { id: invoice.id, status: { not: 'PAID' } },
          data: {
            status: 'PAID',
            paidAt: now,
            paymentMethod: payload.payment_type ?? invoice.paymentMethod,
            midtransTransactionId: payload.transaction_id ?? null,
            midtransStatus: txStatus,
          },
        });
        if (updated.count === 0) {
          return { ok: true, idempotent: true, status: 'PAID' };
        }
        const tenant = await tx.tenant.findUnique({
          where: { id: invoice.tenantId },
          select: { subscriptionEnd: true },
        });
        const baseDate =
          tenant?.subscriptionEnd && tenant.subscriptionEnd > now
            ? tenant.subscriptionEnd
            : now;
        const periodEnd = addUtcMonths(baseDate, invoice.billingCycleMonths);
        const planDef = SUBSCRIPTION_PLANS[invoice.plan];

        await tx.subscriptionInvoice.update({
          where: { id: invoice.id },
          data: { periodStart: baseDate, periodEnd },
        });
        await tx.tenant.update({
          where: { id: invoice.tenantId },
          data: {
            plan: invoice.plan,
            legacyPlan: invoice.plan,
            maxEmployees: planDef.maxEmployees,
            subscriptionEnd: periodEnd,
            isActive: true,
          },
        });
        await tx.auditLog.create({
          data: {
            tenantId: invoice.tenantId,
            actorId: 'midtrans-webhook',
            action: 'SUBSCRIPTION_RENEWED',
            entity: invoice.id,
          },
        });
        return { ok: true, idempotent: false, status: 'PAID', periodEnd };
      });
    }

    const mappedStatus =
      txStatus === 'expire'
        ? 'EXPIRED'
        : txStatus === 'cancel'
          ? 'CANCELLED'
          : txStatus === 'deny' || txStatus === 'failure'
            ? 'FAILED'
            : 'PENDING';

    await this.prisma.subscriptionInvoice.update({
      where: { id: invoice.id },
      data: {
        status: mappedStatus,
        midtransTransactionId: payload.transaction_id ?? null,
        midtransStatus: txStatus || null,
      },
    });
    return { ok: true, idempotent: false, status: mappedStatus };
  }
}
