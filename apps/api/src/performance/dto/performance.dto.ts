import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateGoalDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;
  @IsUUID()
  employeeId!: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  period!: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  objective!: string;
}
export class UpdateScoreDto {
  @IsInt()
  @Min(0)
  @Max(100)
  score!: number;
}
