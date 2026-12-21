import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsEmail,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;
  @IsString()
  @MinLength(8)
  @IsByteLength(8, 72)
  password!: string;
}
export class RegisterTenantDto {
  @IsString()
  @Length(2, 120)
  companyName!: string;
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @Matches(/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/)
  subdomain!: string;
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  adminEmail!: string;
  @IsString()
  @MinLength(8)
  @IsByteLength(8, 72)
  adminPassword!: string;
}
export class ResetPasswordDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  token!: string;
  @IsString()
  @MinLength(8)
  @IsByteLength(8, 72)
  newPassword!: string;
}
export class ChangePasswordDto {
  @IsString()
  @MinLength(8)
  @IsByteLength(8, 72)
  currentPassword!: string;
  @IsString()
  @MinLength(8)
  @IsByteLength(8, 72)
  newPassword!: string;
}
export class IssueResetDto {
  @IsUUID()
  userId!: string;
  @IsString()
  @MinLength(8)
  @IsByteLength(8, 72)
  currentPassword!: string;
}
export class ActivateEmailDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  token!: string;
}
