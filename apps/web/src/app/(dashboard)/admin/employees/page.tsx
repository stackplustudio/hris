'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  Copy,
  Download,
  Search,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { api, getAllPages } from '@/lib/axios';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';

interface EmployeeItem {
  id: string;
  fullName: string;
  position: string;
  employmentStatus: string;
  joinDate: string;
  department?: { name: string } | null;
  user?: { email: string; role: string } | null;
}

export default function AdminEmployeesPage() {
  const { session, loading: authLoading } = useAuth();
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [revision, setRevision] = useState(0);
  const fetchEmployees = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const tenantId = session?.tenant?.id;
      if (!tenantId) return;
      try {
        const rows = await getAllPages<EmployeeItem>('/employees', { tenantId }, controller.signal);
        if (!controller.signal.aborted) setEmployees(rows);
      } catch {
        if (!controller.signal.aborted) toast.error('Direktori karyawan gagal dimuat. Muat ulang halaman.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    if (!authLoading) void load();
    return () => controller.abort();
  }, [session, authLoading, revision]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus data karyawan ${name}?`)) return;

    try {
      await api.delete(`/employees/${id}`);
      toast.success(`Karyawan ${name} berhasil dihapus`);
      fetchEmployees();
    } catch {
      toast.error('Gagal menghapus karyawan');
    }
  };

  const handleCopyInvite = async (emp: EmployeeItem) => {
    const message = `Halo ${emp.fullName},\n\nAkun StackPlus HRIS Anda telah dibuat.\nTautan masuk: ${window.location.origin}/login\nEmail: ${emp.user?.email ?? ''}\n\nMinta password sementara kepada admin melalui saluran pribadi. Anda wajib menggantinya saat pertama masuk.`;
    try {
      await navigator.clipboard.writeText(message);
      toast.success('Tautan masuk dan email berhasil disalin.');
    } catch {
      toast.error('Tautan gagal disalin. Salin alamat halaman login secara manual.');
    }
  };

  // Unduh contoh template CSV
  const handleDownloadTemplate = () => {
    const template = 'fullName,email,password,position,employmentStatus';
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Template_Import_Karyawan.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Proses upload berkas CSV karyawan massal
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const tenantId = session?.tenant?.id;
    if (!tenantId) return toast.error('Sesi tidak valid');

    setIsImporting(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);

        if (lines.length <= 1) {
          toast.error('Berkas CSV kosong atau hanya berisi baris judul');
          setIsImporting(false);
          return;
        }

        const dataRows = lines.slice(1);
        const payload: {
          fullName: string;
          email: string;
          password: string;
          position: string;
          employmentStatus: string;
        }[] = [];

        for (const row of dataRows) {
          const cols = row.split(',').map((c) => c.replace(/(^"|"$)/g, '').trim());
          if (cols.length >= 4) {
            const [fullName, email, password, position, employmentStatus] = cols;
            payload.push({
              fullName,
              email,
              password,
              position,
              employmentStatus: employmentStatus || 'ACTIVE',
            });
          }
        }

        if (payload.length === 0) {
          toast.error('Format data CSV tidak valid');
          setIsImporting(false);
          return;
        }

        const res = await api.post('/employees/bulk', {
          tenantId,
          employees: payload,
        });

        const successList = (res.data as { success: boolean }[]).filter((r) => r.success);
        toast.success(`Berhasil mengimpor ${successList.length} dari ${payload.length} karyawan.`);
        setIsImportModalOpen(false);
        fetchEmployees();
      } catch {
        toast.error('Gagal memproses berkas CSV');
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.readAsText(file);
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchSearch =
      emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.user?.email && emp.user.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchStatus = statusFilter === 'ALL' || emp.employmentStatus === statusFilter;

    return matchSearch && matchStatus;
  });

  if (authLoading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Direktori Karyawan</h1>
          <p className="text-sm text-brand-ink-muted">Kelola master data, profil posisi, dan akun akses staf perusahaan.</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-4 py-2 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink rounded-lg font-medium text-sm border border-brand-line-strong transition-colors duration-150 ease-standard flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50"
          >
            <Upload aria-hidden="true" size={16} className="text-brand-primary" />
            <span>Import CSV</span>
          </button>

          <Link
            href="/dashboard/employees/new"
            className="px-4 py-2 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-lg text-sm transition-colors duration-150 ease-standard flex items-center gap-2 shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
          >
            <UserPlus aria-hidden="true" size={16} />
            <span>Tambah Karyawan</span>
          </Link>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="bg-brand-surface border border-brand-line p-4 rounded-xl shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search aria-hidden="true" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink-muted" />
          <input
            type="text"
            placeholder="Cari nama, posisi, atau email…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto">
          {[
            { id: 'ALL', label: 'Semua' },
            { id: 'ACTIVE', label: 'Aktif' },
            { id: 'PROBATION', label: 'Percobaan' },
            { id: 'ON_LEAVE', label: 'Sedang Cuti' },
          ].map(({ id: status, label }) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] ${
                statusFilter === status
                  ? 'bg-brand-primary text-white shadow-xs'
                  : 'bg-brand-surface-alt hover:bg-brand-line text-brand-ink border border-brand-line'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Karyawan */}
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-brand-line bg-brand-surface-alt text-xs font-semibold text-brand-ink-muted">
                <th className="p-4">Karyawan</th>
                <th className="p-4">Posisi & Departemen</th>
                <th className="p-4">Status</th>
                <th className="p-4">Tanggal Masuk</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-line">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-brand-ink-muted font-medium">
                    Memuat direktori karyawan…
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-brand-ink-muted font-medium">
                    Tidak ada data karyawan yang cocok.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-brand-surface-alt/50 transition-colors duration-150 ease-standard">
                    <td className="p-4">
                      <p className="font-medium text-brand-ink-dark">{emp.fullName}</p>
                      <p className="text-xs text-brand-ink-muted">{emp.user?.email || '-'}</p>
                    </td>

                    <td className="p-4">
                      <p className="font-medium text-brand-ink">{emp.position}</p>
                      <p className="text-xs text-brand-primary font-medium mt-0.5">{emp.department?.name || 'Umum'}</p>
                    </td>

                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        emp.employmentStatus === 'ACTIVE'
                          ? 'bg-success-soft text-success border border-success/30'
                          : emp.employmentStatus === 'PROBATION'
                          ? 'bg-warning-soft text-warning border border-warning/30'
                          : 'bg-brand-surface-alt text-brand-ink-muted border border-brand-line'
                      }`}>
                        {emp.employmentStatus === 'ACTIVE' ? 'Aktif' : emp.employmentStatus === 'PROBATION' ? 'Percobaan' : emp.employmentStatus}
                      </span>
                    </td>

                    <td className="p-4 font-normal text-brand-ink text-sm">
                      {new Intl.DateTimeFormat('id-ID', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(emp.joinDate))}
                    </td>

                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Tombol Salin Kredensial */}
                        <button
                          onClick={() => handleCopyInvite(emp)}
                          className="px-2.5 py-1.5 bg-brand-primary-soft hover:bg-brand-primary/20 text-brand-primary rounded-md font-medium text-xs border border-brand-primary/20 transition-colors duration-150 ease-standard flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                          title="Salin tautan undangan dan kredensial"
                        >
                          <Copy aria-hidden="true" size={14} />
                          <span>Undang</span>
                        </button>

                        {/* Tombol Hapus */}
                        <button
                          onClick={() => handleDelete(emp.id, emp.fullName)}
                          className="p-1.5 text-danger hover:bg-danger-soft rounded-md transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-danger focus-visible:outline-offset-2 active:scale-[0.98]"
                          title="Hapus karyawan"
                          aria-label={`Hapus ${emp.fullName}`}
                        >
                          <Trash2 aria-hidden="true" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL IMPORT KARYAWAN MASSAL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 bg-overlay z-50 flex items-center justify-center p-4">
          <div className="bg-brand-surface rounded-xl max-w-lg w-full p-6 border border-brand-line shadow-lg space-y-5">
            <div className="border-b border-brand-line pb-3.5 space-y-1">
              <h2 className="text-xl font-bold text-brand-ink-dark">Import Karyawan Massal (CSV)</h2>
              <p className="text-xs text-brand-ink-muted">Unggah berkas CSV untuk mendaftarkan banyak karyawan sekaligus.</p>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 bg-brand-primary-soft border border-brand-primary/20 rounded-lg flex justify-between items-center gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-brand-primary-dark">Belum punya template?</p>
                  <p className="text-xs text-brand-ink-muted">Gunakan format kolom yang sudah ditentukan.</p>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="px-3 py-1.5 bg-brand-surface text-brand-primary font-medium text-xs rounded-md shadow-xs border border-brand-line-strong hover:bg-brand-surface-alt transition-colors duration-150 ease-standard flex items-center gap-1.5 shrink-0 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                >
                  <Download aria-hidden="true" size={14} />
                  <span>Unduh Template</span>
                </button>
              </div>

              <div className="border border-dashed border-brand-line-strong rounded-lg p-6 text-center space-y-3 bg-brand-surface-alt/50">
                <Upload aria-hidden="true" size={32} className="text-brand-ink-muted mx-auto" />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-brand-ink-dark">Pilih berkas CSV dari komputer</p>
                  <p className="text-xs text-brand-ink-muted">Format: .csv (Maksimal 100 baris)</p>
                </div>
                <input
                  type="file"
                  accept=".csv"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  disabled={isImporting}
                  className="block w-full text-xs text-brand-ink file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-brand-primary file:text-white hover:file:bg-brand-primary-dark cursor-pointer transition-colors duration-150 ease-standard"
                />
              </div>

              {isImporting && (
                <div className="flex items-center justify-center gap-2 py-2 text-brand-primary font-medium text-sm">
                  <div className="w-4 h-4 border-2 border-brand-primary border-t-transparent rounded-full motion-safe:animate-spin" aria-hidden="true" />
                  <span>Memproses import ke sistem…</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-brand-line">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                disabled={isImporting}
                className="px-4 py-2 rounded-lg border border-brand-line-strong text-brand-ink font-medium text-sm hover:bg-brand-surface-alt transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
