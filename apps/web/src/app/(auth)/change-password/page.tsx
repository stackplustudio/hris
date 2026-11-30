'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { AuthFrame } from '@/components/auth/auth-frame';
import { PasswordField } from '@/components/auth/password-field';
import { FormFailure } from '@/components/auth/form-failure';
import { SessionStatus } from '@/components/session-status';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-messages';
import { logoutSession, sessionDestination } from '@/lib/session';

export default function ChangePasswordPage() {
  const { session, loading, error, reload } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  if (loading || !session) return <SessionStatus error={error} onRetry={reload} />;
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = newPassword !== confirmation;
    setMismatch(invalid);
    if (invalid) { setFailure('Konfirmasi password belum sesuai.'); return; }
    setSaving(true); setFailure(null);
    try {
      await api.patch('/auth/password', { currentPassword, newPassword });
      toast.success('Password diperbarui. Silakan masuk kembali.');
      router.replace('/login'); router.refresh();
    } catch (problem) { const message = getErrorMessage(problem); setFailure(message); toast.error(message); }
    finally { setSaving(false); }
  };
  const logout = async () => {
    setSaving(true);
    try { await logoutSession(); router.replace('/login'); router.refresh(); }
    catch (problem) { const message = getErrorMessage(problem); setFailure(message); toast.error(message); }
    finally { setSaving(false); }
  };
  return (
    <AuthFrame title="Perbarui password" description={session.mustChangePassword ? 'Ganti password sementara sebelum membuka ruang kerja.' : 'Setelah password diperbarui, semua sesi akun Anda akan berakhir.'} asideTitle="Akses akun tetap milik Anda." asideDescription="Gunakan password yang berbeda dari password sementara. Jangan membagikan password atau kode pemulihan kepada orang lain.">
      <form onSubmit={event => { void submit(event); }} className="space-y-5">
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <PasswordField id="current-password" label="Password saat ini" autoComplete="current-password" required maxLength={72} value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} />
          <PasswordField id="new-password" label="Password baru" autoComplete="new-password" required minLength={8} maxLength={72} value={newPassword} onChange={event => setNewPassword(event.target.value)} help="Gunakan 8–72 karakter yang berbeda dari password saat ini." />
          <PasswordField id="confirm-password" label="Konfirmasi password baru" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmation} onChange={event => { setConfirmation(event.target.value); setMismatch(false); }} aria-invalid={mismatch} aria-describedby={mismatch ? 'password-error' : undefined} />
          <FormFailure id="password-error" message={failure} />
          <Button size="lg" className="w-full" type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Menyimpan password…' : 'Simpan password baru'}</Button>
        </fieldset>
      </form>
      {!session.mustChangePassword && <Link className="auth-link" href={sessionDestination(session.role)}>Kembali ke ruang kerja</Link>}
      <Button variant="outline" className="min-h-11 w-full" disabled={saving} onClick={() => { void logout(); }}>Keluar akun</Button>
    </AuthFrame>
  );
}
