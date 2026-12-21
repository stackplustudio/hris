import { AttendanceStatus } from '@cahyodev/database';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ACCEPTED_LIVENESS_METHODS } from '../geofence';

export class CreateAttendanceDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsOptional()
  @IsUUID()
  employeeId?: string;
  @IsOptional()
  @IsUUID()
  officeLocationId?: string;
  @IsOptional()
  @IsUUID()
  shiftId?: string;
  @IsOptional()
  @IsDateString()
  date?: string;
  @IsOptional()
  @IsDateString()
  checkIn?: string;
  @IsOptional()
  @IsDateString()
  checkOut?: string;
  @IsOptional()
  @IsEnum(AttendanceStatus)
  status?: AttendanceStatus;
  @IsOptional()
  @IsString()
  @MaxLength(500)
  location?: string;
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
  @IsOptional()
  @IsString()
  @MaxLength(3_000_000)
  selfieBase64?: string;
  @IsOptional()
  @IsBoolean()
  livenessVerified?: boolean;
  @IsOptional()
  @IsString()
  @IsIn(ACCEPTED_LIVENESS_METHODS)
  livenessMethod?: string;
  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}
