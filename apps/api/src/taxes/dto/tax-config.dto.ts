import { IsInt, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class TaxConfigDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsNumber()
  @Min(0)
  @Max(100)
  bpjsKesehatan!: number;
  @IsNumber()
  @Min(0)
  @Max(100)
  bpjsKetenagakerjaan!: number;
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  ptkpDasar!: number;
}
