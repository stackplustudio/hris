import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class GeneratePayrollDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsString()
  @Length(4, 40)
  period!: string;
}
