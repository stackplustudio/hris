'use client';

import { useEffect, useState } from 'react';
import { Calculator, CheckCircle2, Download, FileText, Printer } from 'lucide-react';
import { api, getAllPages } from '@/lib/axios';
import { formatRupiah } from '@/lib/money';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';

interface PayrollItem {
  id: string;
  period: string;
  periodMonth?: number;
  periodYear?: number;
  basicSalary: string | number;
  allowance: string | number;
  overtimePayRupiah?: string | number;
  bpjsKesehatanEmpRupiah?: string | number;
  bpjsTkEmpRupiah?: string | number;
  pph21AmountRupiah?: string | number;
  deduction: string | number;
  netSalary: string | number;
  status: string;
  employee?: {
    fullName: string;
    position: string;
  };
}

export default function AdminPayrollPage() {
  const { session, loading } = useAuth();
  const [payrolls, setPayrolls] = useState<PayrollItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedSlip, setSelectedSlip] = useState<PayrollItem | null>(null);

  const [revision, setRevision] = useState(0);
  const fetchPayrolls = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const tenantId = session?.tenant?.id;
      if (!tenantId) return;
      try {
        const rows = await getAllPages<PayrollItem>('/payroll', { tenantId }, controller.signal);
        if (!controller.signal.aborted) setPayrolls(rows);
      } catch {
        if (!controller.signal.aborted) toast.error('Data payroll gagal dimuat. Muat ulang halaman.');
      }
    };
    if (!loading) void load();
    return () => controller.abort();
  }, [session, loading, revision]);

  const handleGeneratePayroll = async () => {
    if (!session?.tenant?.id) return;
    setIsProcessing(true);
    
    const period = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date());

    try {
      const res = await api.post('/payroll/generate', { tenantId: session.tenant.id, period });
      toast.success(res.data.message || 'Kalkulasi payroll berhasil diproses.');
      fetchPayrolls();
    } catch {
      toast.error('Gagal memproses kalkulasi payroll');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrintSlip = () => {
    window.print();
  };

  const handleApproveCompany = async (id: string) => {
    try {
      await api.patch(`/payroll/${id}/approve`, {});
      toast.success('Payroll disetujui dan dikunci untuk Finance.');
      fetchPayrolls();
    } catch {
      toast.error('Gagal menyetujui payroll.');
    }
  };

  const handleValidateFinance = async (id: string) => {
    try {
      await api.patch(`/payroll/${id}/validate-finance`, {});
      toast.success('Pencairan divalidasi dan slip gaji diterbitkan.');
      fetchPayrolls();
    } catch {
      toast.error('Gagal memvalidasi pencairan payroll.');
    }
  };

  const handleExportBank = async (format: 'CSV_UNIVERSAL' | 'BCA_PAYROLL' | 'MANDIRI_MCM') => {
    const now = new Date();
    const periodMonth = now.getUTCMonth() + 1;
    const periodYear = now.getUTCFullYear();
    try {
      const res = await api.get('/payroll/export-bank', {
        params: { format, periodMonth, periodYear },
      });
      const payload = res.data?.data;
      if (!payload?.content) {
        toast.error('Tidak ada data payroll yang disetujui untuk diekspor.');
        return;
      }
      const blob = new Blob([payload.content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = payload.filename || 'payroll-export.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Ekspor ${payload.rowCount} baris berhasil.`);
    } catch {
      toast.error('Gagal mengekspor data transfer bank.');
    }
  };

  if (loading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Manajemen Penggajian (Payroll)</h1>
          <p className="text-sm text-brand-ink-muted">
            Kelola kalkulasi gaji periode {new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date())}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(session?.role === 'COMPANY_ADMIN' || session?.role === 'FINANCE_ADMIN') && (
            <>
              <button
                type="button"
                onClick={() => void handleExportBank('BCA_PAYROLL')}
                className="min-h-11 px-3 py-2 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink border border-brand-line-strong rounded-lg font-medium text-xs flex items-center gap-1.5"
              >
                <Download aria-hidden="true" size={14} />
                <span>Ekspor BCA</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportBank('MANDIRI_MCM')}
                className="min-h-11 px-3 py-2 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink border border-brand-line-strong rounded-lg font-medium text-xs flex items-center gap-1.5"
              >
                <Download aria-hidden="true" size={14} />
                <span>Ekspor Mandiri</span>
              </button>
            </>
          )}
          {(session?.role === 'COMPANY_ADMIN' || session?.role === 'HR_ADMIN') && <button
            onClick={handleGeneratePayroll}
            disabled={isProcessing}
            className="min-h-11 bg-brand-primary hover:bg-brand-primary-dark text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-colors duration-150 ease-standard shadow-xs disabled:opacity-50 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
          >
            <Calculator aria-hidden="true" size={16} />
            <span>{isProcessing ? 'Menghitung…' : 'Hitung Payroll Bulan Ini'}</span>
          </button>}
        </div>
      </div>

      {/* Tabel Data Payroll */}
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-brand-line bg-brand-surface-alt text-xs font-semibold text-brand-ink-muted">
                <th className="p-4">Karyawan</th>
                <th className="p-4">Periode</th>
                <th className="p-4">Gaji Pokok</th>
                <th className="p-4">Tunjangan</th>
                <th className="p-4">Gaji Bersih (Net)</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-line">
              {payrolls.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-brand-ink-muted font-medium">
                    Belum ada data gaji yang di-generate. Silakan klik tombol di atas.
                  </td>
                </tr>
              ) : payrolls.map((pay) => (
                <tr key={pay.id} className="hover:bg-brand-surface-alt/50 transition-colors duration-150 ease-standard">
                  <td className="p-4">
                    <p className="font-medium text-brand-ink-dark">{pay.employee?.fullName}</p>
                    <p className="text-xs text-brand-ink-muted">{pay.employee?.position}</p>
                  </td>
                  <td className="p-4 font-medium text-brand-ink">{pay.period}</td>
                  <td className="p-4 font-normal text-brand-ink tabular-nums">{formatRupiah(pay.basicSalary)}</td>
                  <td className="p-4 font-normal text-success tabular-nums">+{formatRupiah(pay.allowance)}</td>
                  <td className="p-4 font-semibold text-brand-primary tabular-nums">{formatRupiah(pay.netSalary)}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      pay.status === 'PAID'
                        ? 'bg-success-soft text-success border border-success/30'
                        : pay.status === 'APPROVED'
                          ? 'bg-info-soft text-info border border-info/30'
                          : 'bg-warning-soft text-warning border border-warning/30'
                    }`}>
                      {pay.status === 'PAID' ? 'Lunas' : pay.status === 'APPROVED' ? 'Disetujui' : 'Draf'}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <div className="inline-flex flex-wrap items-center justify-center gap-2">
                      {pay.status === 'DRAFT' && session?.role === 'COMPANY_ADMIN' && (
                        <button
                          type="button"
                          onClick={() => void handleApproveCompany(pay.id)}
                          className="min-h-11 px-3 py-1.5 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-md text-xs inline-flex items-center gap-1"
                        >
                          <CheckCircle2 aria-hidden="true" size={14} />
                          <span>Setujui</span>
                        </button>
                      )}
                      {pay.status === 'APPROVED' && (session?.role === 'FINANCE_ADMIN' || session?.role === 'COMPANY_ADMIN') && (
                        <button
                          type="button"
                          onClick={() => void handleValidateFinance(pay.id)}
                          className="min-h-11 px-3 py-1.5 bg-success text-white font-medium rounded-md text-xs inline-flex items-center gap-1"
                        >
                          <CheckCircle2 aria-hidden="true" size={14} />
                          <span>Validasi Finance</span>
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedSlip(pay)}
                        className="min-h-11 px-3 py-1.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-primary font-medium rounded-md border border-brand-line-strong transition-colors duration-150 ease-standard text-xs inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                      >
                        <FileText aria-hidden="true" size={14} />
                        <span>Slip Gaji (PDF)</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Pratinjau & Cetak Slip Gaji */}
      {selectedSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay print:p-0 print:bg-white">
          <div className="bg-brand-surface rounded-xl p-6 max-w-2xl w-full border border-brand-line shadow-lg space-y-5 print:shadow-none print:border-none print:w-full print:max-w-none">
            {/* Kop Slip */}
            <div className="border-b border-brand-line pb-4 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-brand-primary text-white rounded-md flex items-center justify-center font-bold text-xs">
                    S+
                  </div>
                  <span className="font-bold text-lg text-brand-ink-dark">
                    {session?.tenant?.name || 'StackPlus HRIS'}
                  </span>
                </div>
                <p className="text-xs text-brand-ink-muted mt-1 font-normal">Slip Gaji Resmi Karyawan (Rahasia)</p>
              </div>

              <div className="text-right space-y-1">
                <span className="px-2.5 py-0.5 bg-success-soft text-success font-medium text-xs rounded-full border border-success/30">
                  {selectedSlip.status === 'PAID' ? 'Lunas' : 'Draf'}
                </span>
                <p className="text-xs text-brand-ink-muted">Periode: {selectedSlip.period}</p>
              </div>
            </div>

            {/* Informasi Penerima */}
            <div className="grid grid-cols-2 gap-4 bg-brand-surface-alt p-4 rounded-lg text-sm border border-brand-line">
              <div className="space-y-0.5">
                <p className="text-xs text-brand-ink-muted">Nama karyawan</p>
                <p className="font-semibold text-brand-ink-dark text-sm">{selectedSlip.employee?.fullName}</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-brand-ink-muted">Posisi atau jabatan</p>
                <p className="font-medium text-brand-ink text-sm">{selectedSlip.employee?.position}</p>
              </div>
            </div>

            {/* Rincian Komponen Gaji */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-brand-ink-muted">Rincian Komponen Gaji</p>
              
              <div className="space-y-2 text-sm border-t border-b border-brand-line py-3">
                <div className="flex justify-between">
                  <span className="text-brand-ink-muted">Gaji Pokok (Basic Salary)</span>
                  <span className="font-medium text-brand-ink tabular-nums">{formatRupiah(selectedSlip.basicSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-ink-muted">Upah Lembur (PP 35/2021)</span>
                  <span className="font-medium text-success tabular-nums">+{formatRupiah(selectedSlip.overtimePayRupiah ?? 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-ink-muted">Tunjangan Operasional (Allowance)</span>
                  <span className="font-medium text-success tabular-nums">+{formatRupiah(selectedSlip.allowance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-ink-muted">BPJS Kesehatan &amp; TK (Karyawan)</span>
                  <span className="font-medium text-danger-dark tabular-nums">
                    -{formatRupiah(Number(selectedSlip.bpjsKesehatanEmpRupiah ?? 0) + Number(selectedSlip.bpjsTkEmpRupiah ?? 0))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-ink-muted">PPh 21</span>
                  <span className="font-medium text-danger-dark tabular-nums">-{formatRupiah(selectedSlip.pph21AmountRupiah ?? 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-ink-muted">Total Potongan (Deduction)</span>
                  <span className="font-medium text-danger-dark tabular-nums">-{formatRupiah(selectedSlip.deduction)}</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="text-sm font-semibold text-brand-ink-dark">Total Gaji Bersih (Take Home Pay)</span>
                <span className="text-xl font-bold text-brand-primary tabular-nums">{formatRupiah(selectedSlip.netSalary)}</span>
              </div>
            </div>

            {/* Tanda Tangan Digital */}
            <div className="pt-4 border-t border-brand-line flex justify-between items-end text-xs text-brand-ink-muted">
              <div className="space-y-0.5">
                <p>Dokumen ini diterbitkan otomatis oleh StackPlus HRIS Engine.</p>
                <p>Dicetak pada: {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date())}</p>
              </div>
              <div className="text-right space-y-6">
                <p className="font-medium text-brand-ink">Disetujui Oleh,</p>
                <p className="font-semibold text-brand-ink-dark">Finance & People Operations</p>
              </div>
            </div>

            {/* Tombol Aksi */}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-brand-line print:hidden">
              <button
                onClick={() => setSelectedSlip(null)}
                className="px-4 py-2 bg-brand-surface hover:bg-brand-surface-alt border border-brand-line-strong text-brand-ink font-medium rounded-lg text-xs transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
              >
                Tutup
              </button>
              <button
                onClick={handlePrintSlip}
                className="px-4 py-2 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-lg text-xs transition-colors duration-150 ease-standard shadow-xs flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
              >
                <Printer aria-hidden="true" size={14} />
                <span>Cetak / Simpan PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
