'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { SessionProfile } from '@cahyodev/database';
import { api, getAllPages } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-messages';
import { useAuth } from '@/hooks/useAuth';
import { roleLabels } from '@/lib/session';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordField } from './password-field';
import { FormFailure } from './form-failure';

type Account = { id: string; email: string; role: SessionProfile['role']; status: boolean };
type RecoveryCode = { token: string; expiresAt: string };
export function AccountRecovery() {
  const { session } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [code, setCode] = useState<RecoveryCode | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true); setLoadError(null);
      try {
        const rows = await getAllPages<Account>('/users', {}, controller.signal);
        if (!controller.signal.aborted) setAccounts(rows.filter(account => account.status && account.role !== 'SUPER_ADMIN'));
      } catch (error) { if (!controller.signal.aborted) setLoadError(getErrorMessage(error)); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    };
    void load();
    return () => controller.abort();
  }, [revision]);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true); setFailure(null); setCode(null);
    try {
      const response = await api.post<RecoveryCode>('/auth/password-reset-tokens', { userId, currentPassword: password });
      setCode(response.data); setPassword('');
      toast.success('Kode pemulihan dibuat. Bagikan hanya kepada pemilik akun.');
    } catch (error) { const message = getErrorMessage(error); setFailure(message); toast.error(message); }
    finally { setSaving(false); }
  };
  return (
    <div className="foundation-home max-w-3xl">
      <header className="space-y-3"><p className="text-sm font-medium text-brand-primary">{session?.tenant?.name}</p><h1 className="foundation-heading">Pemulihan akun perusahaan</h1><p className="max-w-2xl text-sm text-brand-ink">Buat kode sekali pakai untuk akun aktif di perusahaan Anda. Pastikan identitas pemilik akun sebelum membagikannya.</p></header>
      {loading ? <p role="status">Memuat akun perusahaan…</p> : loadError ? <section className="space-y-4"><p role="alert" className="text-sm text-danger-dark">{loadError}</p><Button variant="outline" className="min-h-11" onClick={() => setRevision(value => value + 1)}>Muat ulang akun</Button></section>
        : !accounts.length ? <p className="text-sm text-brand-ink">Belum ada akun aktif yang dapat dipulihkan. Periksa status akun karyawan terlebih dahulu.</p>
        : <form className="max-w-lg space-y-5" onSubmit={event => { void submit(event); }}>
          <fieldset disabled={saving} className="min-w-0 space-y-5">
            <div className="space-y-2"><label htmlFor="recovery-account" className="text-sm font-medium">Akun yang dipulihkan</label><select id="recovery-account" value={userId} required onChange={event => { setUserId(event.target.value); setCode(null); }} className="h-11 w-full min-w-0 rounded-md border border-brand-line-strong bg-brand-surface px-3 text-sm"><option value="">Pilih akun perusahaan</option>{accounts.map(account => <option key={account.id} value={account.id}>{account.email} · {roleLabels[account.role]}</option>)}</select></div>
            <PasswordField id="administrator-password" label="Password Anda saat ini" autoComplete="current-password" required minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} help="Konfirmasi password administrator untuk membuat kode." />
            <FormFailure id="issue-reset-error" message={failure} />
            <Button type="submit" size="lg" disabled={saving} aria-busy={saving}>{saving ? 'Membuat kode…' : 'Buat kode pemulihan'}</Button>
          </fieldset>
        </form>}
      {code && <section className="max-w-lg space-y-4 rounded-xl border border-brand-line-strong bg-brand-surface p-6" aria-label="Kode pemulihan baru" aria-live="polite">
        <div className="space-y-2"><label htmlFor="issued-code" className="text-sm font-medium">Kode sekali pakai</label><Input id="issued-code" readOnly autoComplete="off" value={code.token} onFocus={event => event.target.select()} className="h-11" /></div>
        <p className="text-sm text-brand-ink">Berlaku sampai {new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(code.expiresAt))}. Kode baru menggantikan kode sebelumnya untuk akun ini.</p>
        <p className="text-xs text-brand-ink-muted">Salin dan kirim melalui saluran privat kepada pemilik akun. Kode hilang ketika Anda meninggalkan halaman ini.</p>
        <Button variant="outline" className="min-h-11" onClick={() => setCode(null)}>Sembunyikan kode</Button>
      </section>}
    </div>
  );
}
