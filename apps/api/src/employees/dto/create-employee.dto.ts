import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ContractType, EmploymentStatus, PtkpStatus } from '@cahyodev/database';

export class CreateEmployeeDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9._-]{2,40}$/)
  employeeCode?: string;
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;
  @IsString()
  @MinLength(8)
  @IsByteLength(8, 72)
  password!: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  fullName!: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  position!: string;
  @IsOptional()
  @IsDateString()
  joinDate?: string;
  @IsOptional()
  @IsEnum(EmploymentStatus)
  employmentStatus?: EmploymentStatus;
  @IsOptional()
  @IsEnum(ContractType)
  contractType?: ContractType;
  @IsOptional()
  @IsDateString()
  contractStart?: string;
  @IsOptional()
  @IsDateString()
  contractEnd?: string;
  @IsOptional()
  @IsEnum(PtkpStatus)
  ptkpStatus?: PtkpStatus;
  @IsOptional()
  @IsInt()
  @Min(0)
  baseSalaryRupiah?: number;
  @IsOptional()
  @IsString()
  @Matches(/^\d{16}$/)
  nik?: string;
  @IsOptional()
  @IsString()
  @Matches(/^[0-9.-]{15,20}$/)
  npwp?: string;
  @IsOptional()
  @IsString()
  @MaxLength(80)
  bankName?: string;
  @IsOptional()
  @IsString()
  @Matches(/^\d{6,30}$/)
  bankAccountNumber?: string;
  @IsOptional()
  @IsUUID()
  departmentId?: string;
  @IsOptional()
  @IsUUID()
  managerId?: string;
}
