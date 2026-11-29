import { IsIn } from 'class-validator';
export const ASSIGNABLE_ROLES = [
  'HR_ADMIN',
  'FINANCE_ADMIN',
  'MANAGER',
  'EMPLOYEE',
] as const;
export class ChangeRoleDto {
  @IsIn(ASSIGNABLE_ROLES)
  role!: (typeof ASSIGNABLE_ROLES)[number];
}
