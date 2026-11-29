import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateCandidateDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name!: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  role!: string;
}
export class UpdateStageDto {
  @IsIn(['APPLIED', 'INTERVIEW', 'OFFERED', 'HIRED', 'REJECTED'])
  stage!: string;
}
