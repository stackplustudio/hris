import { OvertimeDayType } from '@cahyodev/database';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateOvertimeDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @IsOptional()
  @IsUUID()
  employeeId?: string;

  @IsDateString()
  date!: string;

  @IsNumber()
  @Min(0.5)
  @Max(12)
  hours!: number;

  @IsOptional()
  @IsEnum(OvertimeDayType)
  dayType?: OvertimeDayType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}

export class DecideOvertimeDto {
  @IsBoolean()
  approve!: boolean;
}
