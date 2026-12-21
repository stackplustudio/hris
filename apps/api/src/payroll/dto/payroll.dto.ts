import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';
import { ResourceQueryDto } from '../../common/query.dto';

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export function parsePayrollPeriod(input: {
  period?: string;
  periodMonth?: number;
  periodYear?: number;
}): { periodMonth: number; periodYear: number; periodLabel: string } {
  if (input.periodMonth && input.periodYear) {
    return {
      periodMonth: input.periodMonth,
      periodYear: input.periodYear,
      periodLabel: `${MONTH_NAMES_ID[input.periodMonth - 1]} ${input.periodYear}`,
    };
  }
  const raw = (input.period ?? '').trim();
  const isoMatch = /^(\d{4})-(0?[1-9]|1[0-2])$/.exec(raw);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    return {
      periodMonth: month,
      periodYear: year,
      periodLabel: `${MONTH_NAMES_ID[month - 1]} ${year}`,
    };
  }
  const lower = raw.toLowerCase();
  const yearMatch = /\b(20\d{2})\b/.exec(lower);
  const year = yearMatch ? Number(yearMatch[1]) : new Date().getUTCFullYear();
  const idx = MONTH_NAMES_ID.findIndex((m) => lower.includes(m.toLowerCase()));
  const month = idx >= 0 ? idx + 1 : new Date().getUTCMonth() + 1;
  return {
    periodMonth: month,
    periodYear: year,
    periodLabel: `${MONTH_NAMES_ID[month - 1]} ${year}`,
  };
}

export class GeneratePayrollDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @IsOptional()
  @IsString()
  @Length(4, 40)
  period?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  periodMonth?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  periodYear?: number;
}

export class PayrollQueryDto extends ResourceQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  periodMonth?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  periodYear?: number;
}

export class ExportPayrollQueryDto {
  @IsOptional()
  @IsIn(['CSV_UNIVERSAL', 'BCA_PAYROLL', 'MANDIRI_MCM'])
  format?: 'CSV_UNIVERSAL' | 'BCA_PAYROLL' | 'MANDIRI_MCM';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  periodMonth!: number;

  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  periodYear!: number;
}

export class DownloadPayslipDto {
  @IsOptional()
  @IsString()
  @Length(4, 16)
  pin?: string;
}
