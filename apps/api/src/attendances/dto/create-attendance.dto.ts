import { AttendanceStatus } from '@cahyodev/database';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateAttendanceDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsOptional()
  @IsUUID()
  employeeId?: string;
  @IsDateString()
  date!: string;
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
}
