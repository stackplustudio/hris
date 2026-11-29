import type { Role } from '@prisma/client';

export type SessionProfile = {
  userId: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
  tenant: { id: string; name: string } | null;
  employee: { id: string; fullName: string } | null;
};
export type LoginResponse = {
  message: string;
  user: { id: string; email: string; role: Role; mustChangePassword: boolean };
};
export type PageMeta = { total: number; page: number; limit: number; totalPages: number };
export type Page<T> = { data: T[]; meta: PageMeta };
