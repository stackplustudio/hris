'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface PayslipItem {
  id: string;
  period: string;
  basicSalary: number;
  allowance: number;
  deduction: number;
  netSalary: number;
  status: string;
  employee?: {
    fullName: string;
    position?: string;
  };
}

export default function EmployeePayslipsPage() {
  const { session, loading } = useAuth();
  const [payslips, setPayslips] = useState<PayslipItem[]>([]);
  const [selectedSlip, setSelectedSlip] = useState<PayslipItem | null>(null);

  useEffect(() => {
    const fetchMyPayslips = async () => {
      try {
        const res = await api.get('/payroll/my-payslips');
        setPayslips(res.data);
      } catch {
        // Gagal memuat data
      }
    };
    if (!loading) fetchMyPayslips();
  }, [loading]);

  const formatRupiah = (angka: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
  };

  const handlePrintSlip = () => {
    window.print();
  };

  if (loading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 md:p-8">
        <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight mb-1">Slip Gaji Elektronik</h1>
        <p className="text-brand-ink-light text-sm">Lihat dan cetak dokumen distribusi kompensasi bulanan Anda secara mandiri.</p>
      </div>

      {/* Grid Slip Gaji */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {payslips.length === 0 ? (
          <div className="col-span-full p-12 text-center text-brand-ink-light bg-brand-surface border border-brand-line rounded-xl">
            Belum ada slip gaji yang diterbitkan untuk akun Anda.
          </div>
        ) : (
          payslips.map((slip) => (
            <div key={slip.id} className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 flex flex-col justify-between hover:border-brand-line-strong transition-colors">
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2.5 bg-brand-primary-light text-brand-primary rounded-lg">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <span className="px-2.5 py-0.5 bg-brand-surface-secondary text-brand-ink-dark border border-brand-line rounded-full text-xs font-medium">
                    {slip.status === 'PAID' ? 'Lunas' : slip.status}
                  </span>
                </div>

                <div className="space-y-1 mb-6">
                  <p className="text-xs text-brand-ink-light font-medium">Periode Penggajian</p>
                  <p className="text-lg font-semibold text-brand-ink-dark">{slip.period}</p>
                  <p className="text-xl font-semibold text-brand-primary pt-1 tabular-nums">{formatRupiah(slip.netSalary)}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSlip(slip)}
                className="w-full h-10 bg-brand-surface-secondary text-brand-ink-dark border border-brand-line rounded-lg font-medium text-sm hover:bg-brand-surface transition-colors flex justify-center items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary active:scale-[0.98] disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <span className="whitespace-nowrap">Lihat dan Cetak Slip</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* MODAL / VIEW SLIP GAJI FORMAL CETAK */}
      {selectedSlip && (
        <div className="fixed inset-0 bg-brand-ink-dark/50 z-50 flex items-center justify-center p-4">
          <div className="bg-brand-surface border border-brand-line rounded-xl max-w-xl w-full p-6 md:p-8 space-y-6 relative print:p-0 print:shadow-none print:border-none">
            {/* Header Slip */}
            <div className="border-b border-brand-line pb-4 text-center">
              <p className="text-xs font-semibold text-brand-primary">
                {session?.tenant?.name || 'StackPlus Studio'}
              </p>
              <h2 className="text-xl font-semibold text-brand-ink-dark mt-1">Slip Gaji Karyawan</h2>
              <p className="text-xs text-brand-ink-light mt-1">Periode: {selectedSlip.period}</p>
            </div>

            {/* Identitas Karyawan */}
            <div className="grid grid-cols-2 gap-4 text-sm bg-brand-surface-secondary border border-brand-line p-4 rounded-lg">
              <div>
                <p className="text-xs text-brand-ink-light">Nama Karyawan</p>
                <p className="font-medium text-brand-ink-dark">{selectedSlip.employee?.fullName || session?.employee?.fullName || 'Karyawan'}</p>
              </div>
              <div>
                <p className="text-xs text-brand-ink-light">Posisi atau Jabatan</p>
                <p className="font-medium text-brand-ink-dark">{selectedSlip.employee?.position || 'Staff'}</p>
              </div>
            </div>

            {/* Rincian Komponen Gaji */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-brand-line">
                <span className="text-brand-ink-light">Gaji Pokok (Basic Salary)</span>
                <span className="font-medium text-brand-ink-dark tabular-nums">{formatRupiah(selectedSlip.basicSalary)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-brand-line">
                <span className="text-brand-ink-light">Tunjangan (Allowances)</span>
                <span className="font-medium text-emerald-600 tabular-nums">+ {formatRupiah(selectedSlip.allowance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-brand-line">
                <span className="text-brand-ink-light">Potongan (Deductions)</span>
                <span className="font-medium text-rose-600 tabular-nums">- {formatRupiah(selectedSlip.deduction)}</span>
              </div>
              <div className="flex justify-between py-3 border-t-2 border-brand-line-strong text-base">
                <span className="font-semibold text-brand-ink-dark">Gaji Bersih (Take Home Pay)</span>
                <span className="font-semibold text-brand-primary text-lg tabular-nums">{formatRupiah(selectedSlip.netSalary)}</span>
              </div>
            </div>

            {/* Tombol Aksi Modal */}
            <div className="flex gap-3 pt-2 print:hidden">
              <button
                type="button"
                onClick={handlePrintSlip}
                className="flex-1 h-10 bg-brand-primary text-white rounded-lg font-medium text-sm hover:bg-brand-primary-hover active:scale-[0.98] transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                <span className="whitespace-nowrap">Cetak atau Simpan PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedSlip(null)}
                className="h-10 px-5 bg-brand-surface-secondary text-brand-ink-dark border border-brand-line rounded-lg font-medium text-sm hover:bg-brand-surface transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary disabled:opacity-50"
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
