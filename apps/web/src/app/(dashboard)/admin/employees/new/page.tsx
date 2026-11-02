'use client';

import { useState } from 'react';
import { ArrowLeft, Check, FileText, IdCard, ReceiptText } from 'lucide-react';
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
    nik: '',
    npwp: '',
  });

  // State Dokumen Karyawan
  const [documents, setDocuments] = useState({
    contractFile: null as string | null,
    ktpFile: null as string | null,
    npwpFile: null as string | null,
  });

  const handleFileUpload = (type: 'contractFile' | 'ktpFile' | 'npwpFile', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran berkas maksimal 5MB');
      return;
    }

    setDocuments((prev) => ({
      ...prev,
      [type]: file.name,
    }));
    toast.success(`Berkas ${file.name} siap diunggah.`);
  };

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
      router.push('/admin/employees');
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
      {/* Header */}
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Pendaftaran Karyawan Baru</h1>
          <p className="text-sm text-brand-ink-muted">Buat profil kerja, akun kredensial portal, dan unggah dokumen pendukung.</p>
        </div>
        <Link 
          href="/admin/employees" 
          className="px-4 py-2 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink font-medium rounded-lg border border-brand-line-strong transition-colors duration-150 ease-standard text-xs flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
        >
          <ArrowLeft aria-hidden="true" size={14} />
          <span>Kembali ke Direktori</span>
        </Link>
      </div>

      {/* Form Card */}
      <div className="bg-brand-surface border border-brand-line p-6 md:p-8 rounded-xl shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Bagian 1: Data Utama Karyawan */}
          <div className="space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-brand-ink-dark">1. Informasi Profil & Akses Portal</h2>
              <p className="text-xs text-brand-ink-muted">Informasi identitas dan kredensial akses karyawan</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Nama Lengkap */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="Contoh: Pratama Arhan"
                />
              </div>

              {/* Email Perusahaan */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink">Email Perusahaan (Untuk Login)</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="arhan@stackplustudio.com"
                />
              </div>

              {/* Password Awal */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink">Password Akun</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="Minimal 6 karakter"
                />
              </div>

              {/* Posisi / Jabatan */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink">Posisi / Jabatan</label>
                <input
                  type="text"
                  required
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  placeholder="Contoh: Senior Frontend Developer"
                />
              </div>

              {/* Status Karyawan */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-brand-ink">Status Ikatan Kerja</label>
                <select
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

          {/* Bagian 2: Upload Dokumen Karyawan */}
          <div className="space-y-4 pt-6 border-t border-brand-line">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-brand-ink-dark">2. Dokumen Legalitas Karyawan</h2>
              <p className="text-xs text-brand-ink-muted">Unggah berkas kontrak kerja, identitas KTP, dan NPWP untuk arsip kepatuhan.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Berkas Kontrak Kerja */}
              <div className="bg-brand-surface-alt/50 border border-dashed border-brand-line-strong rounded-lg p-5 text-center space-y-3">
                <div className="w-10 h-10 bg-brand-primary-soft text-brand-primary rounded-lg flex items-center justify-center mx-auto">
                  <FileText aria-hidden="true" size={20} strokeWidth={1.8} />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-brand-ink-dark">Surat Perjanjian Kerja</p>
                  <p className="text-xs text-brand-ink-muted">Format PDF (Maks. 5MB)</p>
                </div>
                {documents.contractFile ? (
                  <p className="text-xs font-medium text-success truncate flex items-center justify-center gap-1">
                    <Check aria-hidden="true" size={14} />
                    <span>{documents.contractFile}</span>
                  </p>
                ) : (
                  <label className="inline-flex items-center justify-center px-3.5 py-1.5 bg-brand-surface text-brand-primary font-medium text-xs rounded-md shadow-xs border border-brand-line-strong cursor-pointer hover:bg-brand-surface-alt transition-colors duration-150 ease-standard focus-within:outline-2 focus-within:outline-brand-primary focus-within:outline-offset-2 active:scale-[0.98]">
                    <span>Pilih Berkas</span>
                    <input 
                      type="file" 
                      accept=".pdf" 
                      className="hidden" 
                      onChange={(e) => handleFileUpload('contractFile', e)}
                    />
                  </label>
                )}
              </div>

              {/* Berkas KTP */}
              <div className="bg-brand-surface-alt/50 border border-dashed border-brand-line-strong rounded-lg p-5 text-center space-y-3">
                <div className="w-10 h-10 bg-success-soft text-success rounded-lg flex items-center justify-center mx-auto">
                  <IdCard aria-hidden="true" size={20} strokeWidth={1.8} />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-brand-ink-dark">Scan / Foto KTP</p>
                  <p className="text-xs text-brand-ink-muted">Format JPG, PNG, PDF</p>
                </div>
                {documents.ktpFile ? (
                  <p className="text-xs font-medium text-success truncate flex items-center justify-center gap-1">
                    <Check aria-hidden="true" size={14} />
                    <span>{documents.ktpFile}</span>
                  </p>
                ) : (
                  <label className="inline-flex items-center justify-center px-3.5 py-1.5 bg-brand-surface text-brand-primary font-medium text-xs rounded-md shadow-xs border border-brand-line-strong cursor-pointer hover:bg-brand-surface-alt transition-colors duration-150 ease-standard focus-within:outline-2 focus-within:outline-brand-primary focus-within:outline-offset-2 active:scale-[0.98]">
                    <span>Pilih Berkas</span>
                    <input 
                      type="file" 
                      accept=".jpg,.jpeg,.png,.pdf" 
                      className="hidden" 
                      onChange={(e) => handleFileUpload('ktpFile', e)}
                    />
                  </label>
                )}
              </div>

              {/* Berkas NPWP */}
              <div className="bg-brand-surface-alt/50 border border-dashed border-brand-line-strong rounded-lg p-5 text-center space-y-3">
                <div className="w-10 h-10 bg-warning-soft text-warning rounded-lg flex items-center justify-center mx-auto">
                  <ReceiptText aria-hidden="true" size={20} strokeWidth={1.8} />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-brand-ink-dark">Kartu NPWP</p>
                  <p className="text-xs text-brand-ink-muted">Format JPG, PNG, PDF</p>
                </div>
                {documents.npwpFile ? (
                  <p className="text-xs font-medium text-success truncate flex items-center justify-center gap-1">
                    <Check aria-hidden="true" size={14} />
                    <span>{documents.npwpFile}</span>
                  </p>
                ) : (
                  <label className="inline-flex items-center justify-center px-3.5 py-1.5 bg-brand-surface text-brand-primary font-medium text-xs rounded-md shadow-xs border border-brand-line-strong cursor-pointer hover:bg-brand-surface-alt transition-colors duration-150 ease-standard focus-within:outline-2 focus-within:outline-brand-primary focus-within:outline-offset-2 active:scale-[0.98]">
                    <span>Pilih Berkas</span>
                    <input 
                      type="file" 
                      accept=".jpg,.jpeg,.png,.pdf" 
                      className="hidden" 
                      onChange={(e) => handleFileUpload('npwpFile', e)}
                    />
                  </label>
                )}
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
