import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  page = 1;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
export class ResourceQueryDto extends PageQueryDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsOptional()
  @IsUUID()
  employeeId?: string;
  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;
}
export class IdParamDto {
  @IsUUID()
  id!: string;
}
export function pageMeta(total: number, query: PageQueryDto) {
  return {
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.ceil(total / query.limit),
  };
}
export function pageArgs(query: PageQueryDto) {
  return { take: query.limit, skip: (query.page - 1) * query.limit };
}
