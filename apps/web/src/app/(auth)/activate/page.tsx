'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import axios from 'axios';
import { AuthFrame } from '@/components/auth/auth-frame';
import { api } from '@/lib/axios';

function ActivateContent() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [message, setMessage] = useState(
    token ? 'Memverifikasi tautan aktivasi…' : 'Token aktivasi tidak ditemukan.',
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    api
      .post('/auth/activate', { token })
      .then((res) => {
        if (!active) return;
        setState('success');
        setMessage(res.data?.data?.message ?? 'Email berhasil diverifikasi.');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState('error');
        let msg = 'Tautan aktivasi tidak valid atau sudah kedaluwarsa.';
        if (axios.isAxiosError(err) && err.response?.data?.message) {
          msg = String(err.response.data.message);
        }
        setMessage(msg);
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="space-y-4">
      <div
        role={state === 'error' ? 'alert' : 'status'}
        className={`rounded-xl border p-4 text-sm ${
          state === 'error'
            ? 'border-danger bg-danger-soft text-danger-dark'
            : 'border-brand-line bg-brand-surface-alt text-brand-ink-dark'
        }`}
      >
        {message}
      </div>
      <Link href="/login" className="auth-primary-link w-full">
        Masuk ke akun
      </Link>
    </div>
  );
}

export default function ActivatePage() {
  return (
    <AuthFrame
      title="Aktivasi Akun"
      description="Konfirmasi alamat email perusahaan Anda untuk mulai menggunakan ruang kerja."
      asideTitle="Satu akun untuk seluruh operasi SDM."
      asideDescription="Verifikasi email memastikan pengingat kontrak, slip gaji, dan pemulihan akun terkirim ke alamat yang tepat."
    >
      <Suspense fallback={<p className="text-sm text-brand-ink-muted">Memuat…</p>}>
        <ActivateContent />
      </Suspense>
    </AuthFrame>
  );
}
