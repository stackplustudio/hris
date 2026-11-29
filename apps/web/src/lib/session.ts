import type { SessionProfile } from '@cahyodev/database';

export function sessionDestination(role: SessionProfile['role']): string {
  if (role === 'COMPANY_ADMIN') return '/admin';
  if (role === 'EMPLOYEE') return '/employee';
  return '/dashboard';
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
