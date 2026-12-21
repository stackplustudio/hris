'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { LoginResponse } from '@cahyodev/database';
import axios from 'axios';
import toast from 'react-hot-toast';
import { api } from '@/lib/axios';
import { clearLegacySession, sessionDestination } from '@/lib/session';
import { getErrorMessage } from '@/lib/error-messages';
import { AuthFrame } from '@/components/auth/auth-frame';
import { PasswordField } from '@/components/auth/password-field';
import { FormFailure } from '@/components/auth/form-failure';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const router = useRouter();
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true); setFailure(null);
    try {
      const response = await api.post<LoginResponse>('/auth/login', { email, password });
      clearLegacySession();
      toast.success('Berhasil masuk.');
      router.replace(response.data.user.mustChangePassword ? '/change-password' : sessionDestination(response.data.user.role));
      router.refresh();
    } catch (error) {
      const message = axios.isAxiosError(error) && error.response?.status === 401
        ? 'Email atau password tidak sesuai. Periksa kembali isian Anda.'
        : getErrorMessage(error);
      setFailure(message); toast.error(message);
    } finally { setSaving(false); }
  };
  return (
    <AuthFrame title="Masuk ke ruang kerja" description="Gunakan akun perusahaan untuk membuka layanan HR Anda." asideTitle="Urusan tim, dalam satu ruang kerja." asideDescription="Akses data karyawan, kehadiran, dan penggajian sesuai tanggung jawab Anda.">
      <form onSubmit={event => { void submit(event); }} className="space-y-5" aria-describedby={failure ? 'login-error' : undefined}>
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <div className="space-y-2">
            <label htmlFor="login-email" className="text-sm font-medium">Alamat email</label>
            <Input id="login-email" type="email" autoComplete="username" required maxLength={254} className="h-11" value={email} onChange={event => setEmail(event.target.value)} />
          </div>
          <PasswordField id="login-password" label="Password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required maxLength={72} />
          <div className="flex justify-end"><Link href="/forgot-password" className="auth-link">Lupa password?</Link></div>
          <FormFailure id="login-error" message={failure} />
          <Button size="lg" className="w-full" type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Memeriksa akun…' : 'Masuk'}</Button>
        </fieldset>
      </form>
      <div className="space-y-3 border-t border-brand-line pt-5 text-sm">
        <p className="text-brand-ink">Perusahaan baru? <Link href="/register" className="auth-link">Daftar akun perusahaan</Link></p>
        <p className="text-xs leading-relaxed text-brand-ink-muted">Belum memiliki akun karyawan? Hubungi admin HR perusahaan Anda.</p>
      </div>
    </AuthFrame>
  );
}
