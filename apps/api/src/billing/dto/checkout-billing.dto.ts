import { IsIn, IsInt, IsOptional, IsString } from 'class-validator';

export class CheckoutBillingDto {
  @IsIn(['STARTER', 'PRO', 'ENTERPRISE'])
  plan!: 'STARTER' | 'PRO' | 'ENTERPRISE';

  @IsOptional()
  @IsInt()
  @IsIn([1, 3, 12])
  billingCycleMonths?: number;

  @IsOptional()
  @IsString()
  @IsIn(['VA', 'QRIS', 'CARD'])
  paymentMethod?: 'VA' | 'QRIS' | 'CARD';
}
