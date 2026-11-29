import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { EmploymentStatus } from '@cahyodev/database';

export class CreateEmployeeDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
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
  @IsUUID()
  departmentId?: string;
  @IsOptional()
  @IsUUID()
  managerId?: string;
}
