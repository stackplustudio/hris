'use client';

import { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import axios from 'axios';
import { api } from '@/lib/axios';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function NewEmployeePage() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    position: '',
    employmentStatus: 'ACTIVE',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.tenant?.id) return toast.error('Sesi tidak valid');
    
    setIsSubmitting(true);
    try {
      await api.post('/employees', {
        ...formData,
        tenantId: session.tenant.id,
      });

      toast.success('Karyawan berhasil didaftarkan dan akun portal aktif.');
      router.push('/dashboard/employees');
    } catch (error: unknown) {
      let message = 'Gagal menambahkan karyawan';
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        message = error.response.data.message;
      }
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return null;

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Pendaftaran Karyawan Baru</h1>
          <p className="text-sm text-brand-ink-muted">Buat profil kerja dan password sementara untuk akses portal.</p>
        </div>
        <Link 
          href="/dashboard/employees"
          className="px-4 py-2 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink font-medium rounded-lg border border-brand-line-strong transition-colors duration-150 ease-standard text-xs flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
        >
          <ArrowLeft aria-hidden="true" size={14} />
          <span>Kembali ke Direktori</span>
        </Link>
      </div>
      <div className="bg-brand-surface border border-brand-line p-6 md:p-8 rounded-xl shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-brand-ink-dark">1. Informasi Profil & Akses Portal</h2>
              <p className="text-xs text-brand-ink-muted">Informasi identitas dan kredensial akses karyawan</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-fullName">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  id="employee-fullName"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="Contoh: Pratama Arhan"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-email">Email Perusahaan (Untuk Login)</label>
                <input
                  type="email"
                  required
                  id="employee-email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="arhan@stackplustudio.com"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-password">Password Akun</label>
                <input
                  type="password"
                  required
                  id="employee-password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-position">Posisi / Jabatan</label>
                <input
                  type="text"
                  required
                  id="employee-position"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="Contoh: Senior Frontend Developer"
                />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-employmentStatus">Status Ikatan Kerja</label>
                <select
                  id="employee-employmentStatus"
                  value={formData.employmentStatus}
                  onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                >
                  <option value="ACTIVE">Karyawan Tetap (ACTIVE)</option>
                  <option value="PROBATION">Masa Percobaan (PROBATION)</option>
                  <option value="ON_LEAVE">Cuti Panjang (ON_LEAVE)</option>
                </select>
              </div>
            </div>
          </div>

          <p className="border-t border-brand-line pt-6 text-sm text-brand-ink-muted">Penyimpanan dokumen belum tersedia. Formulir ini menyimpan profil kerja dan akun masuk.</p>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-lg text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50 flex items-center gap-2"
            >
              <Check aria-hidden="true" size={16} />
              <span>{isSubmitting ? 'Mendaftarkan Akun…' : 'Simpan & Terbitkan Akun'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
