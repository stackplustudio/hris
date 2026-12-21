import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';
import { CreateAttendanceDto } from './create-attendance.dto';

export class UpdateAttendanceDto extends PartialType(
  OmitType(CreateAttendanceDto, ['tenantId', 'employeeId'] as const),
) {
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  checkOutLat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  checkOutLng?: number;
}
