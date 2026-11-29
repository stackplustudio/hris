import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { CreateEmployeeDto } from './create-employee.dto';

export class BulkEmployeesDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateEmployeeDto)
  employees!: CreateEmployeeDto[];
}
