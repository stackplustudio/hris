import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateLeaveDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsOptional()
  @IsUUID()
  employeeId?: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  leaveType!: string;
  @IsDateString()
  startDate!: string;
  @IsDateString()
  endDate!: string;
  @IsOptional()
  @IsIn(['PENDING'])
  status?: 'PENDING';
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;
}
