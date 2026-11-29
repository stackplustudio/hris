import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateLeaveDto } from './create-leave.dto';

export class UpdateLeaveDto extends PartialType(
  OmitType(CreateLeaveDto, ['tenantId', 'employeeId', 'status'] as const),
) {}
