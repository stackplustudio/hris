'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { SessionProfile } from '@cahyodev/database';
import { Button } from '@/components/ui/button';
import { SessionStatus } from '@/components/session-status';
import { useAuth } from '@/hooks/useAuth';
import { logoutSession, sessionDestination } from '@/lib/session';
import { getErrorMessage } from '@/lib/error-messages';

const labels: Record<SessionProfile['role'], string> = {
  SUPER_ADMIN: 'Administrator platform', COMPANY_ADMIN: 'Administrator perusahaan',
  HR_ADMIN: 'Administrator HR', FINANCE_ADMIN: 'Administrator keuangan', MANAGER: 'Manajer', EMPLOYEE: 'Karyawan',
};

export default function Dashboard() {
  const { session, loading, error, reload } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const router = useRouter();
  if (loading || !session) return <SessionStatus error={error} onRetry={reload} />;
  const destination = sessionDestination(session.role);
  const logout = async () => {
    setLeaving(true);
    try { await logoutSession(); router.replace('/login'); router.refresh(); }
    catch (problem) { setFailure(getErrorMessage(problem)); }
    finally { setLeaving(false); }
  };
  return (
    <main className="min-h-dvh bg-brand-background p-4 text-brand-ink-dark sm:p-6">
      <section className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">Ruang kerja</h1>
          <p className="text-sm text-brand-ink">{session.email}</p>
          <p className="text-sm text-brand-ink-muted">{labels[session.role]}</p>
        </header>
        {destination !== '/dashboard' ? <Link className="inline-flex min-h-11 items-center rounded-lg bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-primary-dark" href={destination}>Buka ruang kerja</Link> : <p className="text-sm text-brand-ink">Belum ada menu operasional yang tersedia untuk peran ini.</p>}
        {failure && <p role="alert" className="text-sm text-danger-dark">{failure}</p>}
        <div><Button variant="outline" className="min-h-11" disabled={leaving} aria-busy={leaving} onClick={() => { void logout(); }}>{leaving ? 'Mengakhiri sesi...' : 'Keluar akun'}</Button></div>
      </section>
    </main>
  );
}
