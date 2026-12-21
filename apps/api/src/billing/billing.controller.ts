import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser, Public, RawResponse, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/auth-user';
import { PageQueryDto } from '../common/query.dto';
import { BillingService, type MidtransWebhookPayload } from './billing.service';
import { CheckoutBillingDto } from './dto/checkout-billing.dto';

@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get('status')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN')
  status(@CurrentUser() user: AuthUser) {
    return this.billing.getStatus(user);
  }

  @Get('invoices')
  @Roles('COMPANY_ADMIN', 'FINANCE_ADMIN')
  invoices(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.billing.listInvoices(user, query);
  }

  @Post('checkout')
  @Roles('COMPANY_ADMIN')
  checkout(@CurrentUser() user: AuthUser, @Body() body: CheckoutBillingDto) {
    return this.billing.createCheckout(user, body);
  }

  @Post('webhook/midtrans')
  @Public()
  @RawResponse()
  midtransWebhook(@Body() body: MidtransWebhookPayload) {
    return this.billing.handleMidtransWebhook(body);
  }
}
