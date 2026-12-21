import type { SessionProfile } from '@cahyodev/database';

export function sessionDestination(role: SessionProfile['role']): string {
  if (role === 'SUPER_ADMIN') return '/superadmin';
  if (role === 'EMPLOYEE') return '/portal';
  if (role === 'MANAGER') return '/dashboard/team';
  if (role === 'FINANCE_ADMIN') return '/dashboard/payroll';
  return '/dashboard';
}
export const roleLabels: Record<SessionProfile['role'], string> = {
  SUPER_ADMIN: 'Administrator platform', COMPANY_ADMIN: 'Administrator perusahaan',
  HR_ADMIN: 'Administrator HR', FINANCE_ADMIN: 'Administrator keuangan', MANAGER: 'Manajer', EMPLOYEE: 'Karyawan',
};
const within = (path: string, root: string) => path === root || path.startsWith(`${root}/`);
export function canAccessWorkspace(role: SessionProfile['role'], path: string): boolean {
  if (within(path, '/superadmin')) return role === 'SUPER_ADMIN';
  if (within(path, '/portal')) return role === 'EMPLOYEE' || role === 'MANAGER';
  if (!within(path, '/dashboard')) return false;
  if (within(path, '/dashboard/access') || within(path, '/dashboard/billing')) return role === 'COMPANY_ADMIN';
  if (role === 'COMPANY_ADMIN' || role === 'HR_ADMIN') return true;
  if (role === 'FINANCE_ADMIN') return within(path, '/dashboard/payroll') || within(path, '/dashboard/claims');
  if (role === 'MANAGER') return within(path, '/dashboard/team');
  return false;
}
export function clearLegacySession(): void {
  try { window.localStorage.removeItem('token'); }
  catch { /* Legacy storage cleanup does not establish or validate a session. */ }
}
export async function logoutSession(): Promise<void> {
  const { api } = await import('./axios');
  await api.post('/auth/logout', {});
  clearLegacySession();
}
