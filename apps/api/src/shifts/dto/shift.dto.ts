import { ShiftType } from '@cahyodev/database';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateShiftDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsEnum(ShiftType)
  type?: ShiftType;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime!: string;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  endTime!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  lateGracePeriodMinutes?: number;

  @IsOptional()
  @IsBoolean()
  crossesMidnight?: boolean;

  @IsOptional()
  @IsBoolean()
  isFlexible?: boolean;
}

export class AssignShiftDto {
  @IsUUID()
  employeeId!: string;

  @IsUUID()
  shiftId!: string;

  @IsDateString()
  effectiveDate!: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class CreateShiftSwapDto {
  @IsUUID()
  targetEmployeeId!: string;

  @IsUUID()
  requesterShiftId!: string;

  @IsUUID()
  targetShiftId!: string;

  @IsDateString()
  swapDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class DecideShiftSwapDto {
  @IsBoolean()
  approve!: boolean;
}
