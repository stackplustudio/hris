import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { match } from '../../test/matchers';
import { BillingService } from './billing.service';
import { AccessService } from '../common/access.service';
import { actor, database, prismaMock, TENANT } from '../../test/helpers';
import { evaluateSubscriptionStatus } from './subscription-plans';

describe('BillingService & Subscription Lifecycle', () => {
  const serverKey = 'SB-Mid-server-test-key-0001';

  const setup = () => {
    const db = database();
    const prisma = prismaMock(db);
    const access = new AccessService(prisma);
    const config = new ConfigService({
      MIDTRANS_SERVER_KEY: serverKey,
      MIDTRANS_CLIENT_KEY: 'SB-Mid-client-test-key',
      MIDTRANS_IS_PRODUCTION: false,
    });
    return { db, service: new BillingService(prisma, access, config) };
  };

  it('evaluates trial before, at, and after expiry accurately', () => {
    const trialEndsAt = new Date('2026-12-20T00:00:00.000Z');
    const tenant = {
      plan: 'TRIAL' as const,
      isActive: true,
      deletedAt: null,
      trialEndsAt,
      subscriptionEnd: null,
    };

    expect(
      evaluateSubscriptionStatus(tenant, new Date('2026-12-19T23:59:59.000Z')),
    ).toMatchObject({ status: 'TRIAL', isExpired: false });

    expect(
      evaluateSubscriptionStatus(tenant, new Date('2026-12-20T00:00:00.000Z')),
    ).toMatchObject({ status: 'EXPIRED', isExpired: true });

    expect(
      evaluateSubscriptionStatus(tenant, new Date('2026-12-21T00:00:00.000Z')),
    ).toMatchObject({ status: 'EXPIRED', isExpired: true });
  });

  it('rejects invalid Midtrans webhook signatures', async () => {
    const { service } = setup();
    await expect(
      service.handleMidtransWebhook({
        order_id: 'ORD-1',
        status_code: '200',
        gross_amount: '799000.00',
        signature_key: 'invalid',
        transaction_status: 'settlement',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('renews subscription idempotently on valid settlement webhook', async () => {
    const { db, service } = setup();
    const orderId = 'SUB-11111111-123-ABC';
    const grossAmount = '799000.00';
    const signature = createHash('sha512')
      .update(`${orderId}200${grossAmount}${serverKey}`)
      .digest('hex');

    db.subscriptionInvoice.findUnique.mockResolvedValue({
      id: 'inv-1',
      tenantId: TENANT,
      plan: 'PRO',
      billingCycleMonths: 1,
      amountRupiah: BigInt(799000),
      status: 'PENDING',
      paymentMethod: 'VA',
      midtransOrderId: orderId,
    });
    db.tenant.findUnique.mockResolvedValue({ subscriptionEnd: null });

    const first = await service.handleMidtransWebhook({
      order_id: orderId,
      status_code: '200',
      gross_amount: grossAmount,
      signature_key: signature,
      transaction_status: 'settlement',
      transaction_id: 'mid-tx-1',
      payment_type: 'bank_transfer',
    });
    expect(first).toMatchObject({
      ok: true,
      idempotent: false,
      status: 'PAID',
    });
    expect(db.tenant.update).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          plan: 'PRO',
          maxEmployees: 100,
          isActive: true,
        }),
      }),
    );

    db.subscriptionInvoice.findUnique.mockResolvedValue({
      id: 'inv-1',
      tenantId: TENANT,
      plan: 'PRO',
      billingCycleMonths: 1,
      amountRupiah: BigInt(799000),
      status: 'PAID',
      midtransOrderId: orderId,
    });
    const replay = await service.handleMidtransWebhook({
      order_id: orderId,
      status_code: '200',
      gross_amount: grossAmount,
      signature_key: signature,
      transaction_status: 'settlement',
    });
    expect(replay).toEqual({ ok: true, idempotent: true, status: 'PAID' });
  });

  it('rejects webhook when amount mismatches invoice', async () => {
    const { db, service } = setup();
    const orderId = 'SUB-11111111-123-ABC';
    const grossAmount = '1000.00';
    const signature = createHash('sha512')
      .update(`${orderId}200${grossAmount}${serverKey}`)
      .digest('hex');

    db.subscriptionInvoice.findUnique.mockResolvedValue({
      id: 'inv-1',
      tenantId: TENANT,
      plan: 'PRO',
      billingCycleMonths: 1,
      amountRupiah: BigInt(799000),
      status: 'PENDING',
      midtransOrderId: orderId,
    });

    await expect(
      service.handleMidtransWebhook({
        order_id: orderId,
        status_code: '200',
        gross_amount: grossAmount,
        signature_key: signature,
        transaction_status: 'settlement',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns billing status and quota for tenant admin', async () => {
    const { db, service } = setup();
    db.tenant.findFirst.mockResolvedValue({
      id: TENANT,
      name: 'PT Uji',
      subdomain: 'pt-uji',
      plan: 'TRIAL',
      maxEmployees: 25,
      isActive: true,
      deletedAt: null,
      trialEndsAt: new Date(Date.now() + 86400000),
      subscriptionEnd: null,
    });
    db.employee.count.mockResolvedValue(5);

    const status = await service.getStatus(actor('COMPANY_ADMIN'));
    expect(status).toMatchObject({
      plan: 'TRIAL',
      subscriptionStatus: 'TRIAL',
      isExpired: false,
      maxEmployees: 25,
      activeEmployees: 5,
    });
  });
});
