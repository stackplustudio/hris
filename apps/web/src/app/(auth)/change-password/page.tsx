'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SessionStatus } from '@/components/session-status';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-messages';
import { sessionDestination } from '@/lib/session';
import toast from 'react-hot-toast';

export default function ChangePasswordPage() {
  const { session, loading, error, reload } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  if (loading || !session) return <SessionStatus error={error} onRetry={reload} />;
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmation) { setFailure('Konfirmasi password belum sesuai.'); return; }
    setSaving(true);
    setFailure(null);
    try {
      await api.patch('/auth/password', { currentPassword, newPassword });
      toast.success('Password diperbarui. Silakan masuk kembali.');
      router.replace('/login');
      router.refresh();
    } catch (problem) { setFailure(getErrorMessage(problem)); }
    finally { setSaving(false); }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-background p-4 sm:p-6">
      <section className="w-full max-w-md space-y-6 rounded-xl border border-brand-line bg-brand-surface p-6 text-brand-ink-dark">
        <header className="space-y-2">
          <p className="text-sm font-medium text-brand-primary">StackPlus HRIS</p>
          <h1 className="text-2xl font-semibold">Perbarui password</h1>
          <p className="text-sm text-brand-ink">{session.mustChangePassword ? 'Ganti password sementara sebelum membuka ruang kerja.' : 'Setelah password diperbarui, semua sesi akun Anda akan berakhir.'}</p>
        </header>
        <form onSubmit={event => { void submit(event); }} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="current-password" className="text-sm font-medium">Password saat ini</label>
            <Input className="min-h-11" id="current-password" type="password" autoComplete="current-password" required minLength={8} maxLength={72} value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="new-password" className="text-sm font-medium">Password baru</label>
            <Input className="min-h-11" id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} aria-describedby="password-help" value={newPassword} onChange={event => setNewPassword(event.target.value)} />
            <p id="password-help" className="text-xs text-brand-ink-muted">Minimal 8 karakter. Gunakan password yang berbeda dari password saat ini.</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="confirm-password" className="text-sm font-medium">Konfirmasi password baru</label>
            <Input className="min-h-11" id="confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmation} onChange={event => setConfirmation(event.target.value)} />
          </div>
          {failure && <p role="alert" className="text-sm text-danger-dark">{failure}</p>}
          <Button className="min-h-11 w-full" type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Menyimpan password...' : 'Simpan password baru'}</Button>
        </form>
        {!session.mustChangePassword && <Link className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-brand-primary hover:underline" href={sessionDestination(session.role)}>Kembali ke ruang kerja</Link>}
      </section>
    </main>
  );
}
