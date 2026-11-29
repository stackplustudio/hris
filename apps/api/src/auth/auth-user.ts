import type { Role } from '@cahyodev/database';

export type AuthUser = {
  userId: string;
  tenantId: string | null;
  employeeId: string | null;
  role: Role;
  sessionId: string;
  mustChangePassword: boolean;
};
