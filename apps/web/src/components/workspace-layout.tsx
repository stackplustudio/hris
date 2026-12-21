'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import DashboardShell from '@/components/dashboard-shell';
import { SessionStatus } from '@/components/session-status';
import { SessionContext, useAuth } from '@/hooks/useAuth';
import { canAccessWorkspace, logoutSession, roleLabels, sessionDestination } from '@/lib/session';
import { workspaceNavigation } from '@/lib/workspace-navigation';

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const { session, loading, error, reload } = auth;
  const path = usePathname();
  const router = useRouter();
  const destination = session ? sessionDestination(session.role) : null;
  const landingRedirect = path === '/dashboard' && destination !== '/dashboard';
  useEffect(() => {
    if (!loading && session && !session.mustChangePassword && landingRedirect && destination) router.replace(destination);
  }, [loading, session, landingRedirect, destination, router]);
  if (loading || !session || session.mustChangePassword || landingRedirect) return <SessionStatus error={error} onRetry={reload} />;
  if (!canAccessWorkspace(session.role, path)) return (
    <main className="grid min-h-dvh place-items-center bg-brand-background p-6">
      <section className="max-w-lg space-y-4">
        <p className="text-sm font-medium text-brand-primary">Akses dibatasi</p>
        <h1 className="text-2xl font-semibold">Halaman ini di luar akses akun Anda</h1>
        <p className="text-sm text-brand-ink">Anda masuk sebagai {roleLabels[session.role].toLowerCase()}. Buka ruang kerja yang sesuai dengan peran Anda.</p>
        <Link href={destination!} className="inline-flex min-h-11 items-center rounded-lg bg-brand-primary px-4 font-medium text-white hover:bg-brand-primary-dark">Buka ruang kerja saya</Link>
      </section>
    </main>
  );
  const portal = path.startsWith('/portal');
  return (
    <SessionContext.Provider value={auth}>
      <DashboardShell groups={workspaceNavigation(session.role, portal)} userName={session.employee?.fullName || session.email}
        context={session.role === 'SUPER_ADMIN' ? 'Administrasi platform' : session.tenant?.name || 'Perusahaan belum terhubung'}
        roleLabel={roleLabels[session.role]} experience={portal ? 'portal' : session.role === 'SUPER_ADMIN' ? 'platform' : 'admin'}
        onLogout={async () => { await logoutSession(); router.replace('/login'); router.refresh(); }}>
        {children}
      </DashboardShell>
    </SessionContext.Provider>
  );
}
