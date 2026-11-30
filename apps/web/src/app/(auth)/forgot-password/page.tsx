'use client';

import { useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import toast from 'react-hot-toast';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-messages';
import { AuthFrame } from '@/components/auth/auth-frame';
import { PasswordField } from '@/components/auth/password-field';
import { FormFailure } from '@/components/auth/form-failure';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ForgotPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = password !== confirmation;
    setMismatch(invalid);
    if (invalid) { setFailure('Konfirmasi password belum sesuai.'); return; }
    setSaving(true); setFailure(null);
    try {
      await api.patch('/auth/reset-password', { token: token.trim(), newPassword: password });
      setPassword(''); setConfirmation(''); setToken(''); setSuccess(true);
      toast.success('Password diperbarui. Silakan masuk kembali.');
    } catch (error) {
      const message = axios.isAxiosError(error) && error.response?.status === 401
        ? 'Kode pemulihan tidak berlaku atau sudah digunakan. Minta kode baru kepada admin perusahaan.'
        : getErrorMessage(error);
      setFailure(message); toast.error(message);
    } finally { setSaving(false); }
  };
  return (
    <AuthFrame title={success ? 'Password diperbarui' : 'Pulihkan akses akun'} description={success ? 'Semua sesi sebelumnya telah diakhiri. Masuk menggunakan password baru Anda.' : 'Masukkan kode sekali pakai dari admin perusahaan, lalu buat password baru.'} asideTitle="Kembali ke pekerjaan Anda." asideDescription="Kode pemulihan berlaku selama 15 menit dan hanya dapat digunakan sekali. Minta kode baru jika sudah kedaluwarsa.">
      {success ? <Link href="/login" className="auth-primary-link">Masuk dengan password baru</Link> : <>
        <form onSubmit={event => { void submit(event); }} className="space-y-5">
          <fieldset disabled={saving} className="min-w-0 space-y-5">
            <div className="space-y-2">
              <label htmlFor="recovery-code" className="text-sm font-medium">Kode pemulihan</label>
              <Input id="recovery-code" className="h-11" autoComplete="off" spellCheck={false} autoCapitalize="none" required pattern="[a-f0-9]{64}" maxLength={64} value={token} onChange={event => setToken(event.target.value)} aria-describedby="recovery-help" title="Kode berisi 64 karakter: angka 0–9 dan huruf a–f." />
              <p id="recovery-help" className="text-xs text-brand-ink-muted">Belum menerima kode? Hubungi admin perusahaan Anda.</p>
            </div>
            <PasswordField id="recovery-password" label="Password baru" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} help="Gunakan 8–72 karakter." />
            <PasswordField id="recovery-confirmation" label="Konfirmasi password baru" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmation} onChange={event => { setConfirmation(event.target.value); setMismatch(false); }} aria-invalid={mismatch} aria-describedby={mismatch ? 'recovery-error' : undefined} />
            <FormFailure id="recovery-error" message={failure} />
            <Button size="lg" className="w-full" type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Menyimpan password…' : 'Simpan password baru'}</Button>
          </fieldset>
        </form>
        <Link href="/login" className="auth-link">Kembali ke halaman masuk</Link>
      </>}
    </AuthFrame>
  );
}
