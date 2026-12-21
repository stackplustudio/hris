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
    employeeCode: '',
    fullName: '',
    email: '',
    password: '',
    position: '',
    employmentStatus: 'ACTIVE',
    contractType: 'PERMANENT',
    contractStart: new Date().toISOString().slice(0, 10),
    contractEnd: '',
    ptkpStatus: 'TK_0',
    baseSalaryRupiah: '0',
    nik: '',
    npwp: '',
    bankName: '',
    bankAccountNumber: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.tenant?.id) return toast.error('Sesi tidak valid');
    
    setIsSubmitting(true);
    try {
      await api.post('/employees', {
        tenantId: session.tenant.id,
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
        position: formData.position,
        employmentStatus: formData.employmentStatus,
        contractType: formData.contractType,
        ptkpStatus: formData.ptkpStatus,
        baseSalaryRupiah: Number(formData.baseSalaryRupiah) || 0,
        ...(formData.employeeCode.trim() ? { employeeCode: formData.employeeCode.trim() } : {}),
        ...(formData.contractStart ? { contractStart: formData.contractStart } : {}),
        ...(formData.contractEnd ? { contractEnd: formData.contractEnd } : {}),
        ...(formData.nik.trim() ? { nik: formData.nik.trim() } : {}),
        ...(formData.npwp.trim() ? { npwp: formData.npwp.trim() } : {}),
        ...(formData.bankName.trim() ? { bankName: formData.bankName.trim() } : {}),
        ...(formData.bankAccountNumber.trim() ? { bankAccountNumber: formData.bankAccountNumber.trim() } : {}),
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
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-employmentStatus">Status Ikatan Kerja</label>
                <select
                  id="employee-employmentStatus"
                  value={formData.employmentStatus}
                  onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                >
                  <option value="ACTIVE">Karyawan Aktif (ACTIVE)</option>
                  <option value="PROBATION">Masa Percobaan (PROBATION)</option>
                  <option value="ON_LEAVE">Cuti Panjang (ON_LEAVE)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-code">Kode Karyawan (Opsional)</label>
                <input
                  type="text"
                  id="employee-code"
                  value={formData.employeeCode}
                  onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="Otomatis jika dikosongkan"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-brand-line pt-6">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-brand-ink-dark">2. Kontrak, Pajak &amp; Kompensasi</h2>
              <p className="text-xs text-brand-ink-muted">Data inti penggajian, status PTKP, dan identitas terenkripsi.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-contractType">Jenis Kontrak</label>
                <select
                  id="employee-contractType"
                  value={formData.contractType}
                  onChange={(e) => setFormData({ ...formData, contractType: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                >
                  <option value="PERMANENT">Karyawan Tetap (PKWTT)</option>
                  <option value="CONTRACT">Kontrak (PKWT)</option>
                  <option value="PROBATION">Masa Percobaan</option>
                  <option value="INTERN">Magang</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-ptkpStatus">Status PTKP</label>
                <select
                  id="employee-ptkpStatus"
                  value={formData.ptkpStatus}
                  onChange={(e) => setFormData({ ...formData, ptkpStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                >
                  <option value="TK_0">TK/0</option>
                  <option value="TK_1">TK/1</option>
                  <option value="TK_2">TK/2</option>
                  <option value="TK_3">TK/3</option>
                  <option value="K_0">K/0</option>
                  <option value="K_1">K/1</option>
                  <option value="K_2">K/2</option>
                  <option value="K_3">K/3</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-contractStart">Mulai Kontrak</label>
                <input
                  type="date"
                  id="employee-contractStart"
                  value={formData.contractStart}
                  onChange={(e) => setFormData({ ...formData, contractStart: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-contractEnd">Berakhir Kontrak (PKWT)</label>
                <input
                  type="date"
                  id="employee-contractEnd"
                  value={formData.contractEnd}
                  onChange={(e) => setFormData({ ...formData, contractEnd: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-baseSalary">Gaji Pokok (Rupiah)</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  id="employee-baseSalary"
                  value={formData.baseSalaryRupiah}
                  onChange={(e) => setFormData({ ...formData, baseSalaryRupiah: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-nik">NIK KTP (16 Digit, Terenkripsi)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={16}
                  id="employee-nik"
                  value={formData.nik}
                  onChange={(e) => setFormData({ ...formData, nik: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                  placeholder="Opsional"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-npwp">NPWP</label>
                <input
                  type="text"
                  id="employee-npwp"
                  value={formData.npwp}
                  onChange={(e) => setFormData({ ...formData, npwp: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                  placeholder="Opsional"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-bankName">Nama Bank</label>
                <input
                  type="text"
                  id="employee-bankName"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                  placeholder="Contoh: BCA / Mandiri"
                />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink" htmlFor="employee-bankAccount">Nomor Rekening (Terenkripsi)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  id="employee-bankAccount"
                  value={formData.bankAccountNumber}
                  onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark"
                  placeholder="Opsional"
                />
              </div>
            </div>
          </div>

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
