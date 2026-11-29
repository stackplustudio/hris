'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { getAllPages } from '@/lib/axios';
import { csvCell } from '@/lib/csv';

interface AttendanceExport { id: string; date: string; checkIn: string | null; checkOut: string | null; status: string; location: string | null; employee: { fullName: string } | null }
interface PayrollExport { id: string; period: string; basicSalary: string | number; allowance: string | number; deduction: string | number; netSalary: string | number; status: string; employee: { fullName: string } | null }
import { useAuth } from '@/hooks/useAuth';

export default function AdminReportsPage() {
  const { session, loading } = useAuth();
  const [isExportingAttendance, setIsExportingAttendance] = useState(false);
  const [isExportingPayroll, setIsExportingPayroll] = useState(false);

  const downloadCSV = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportAttendance = async () => {
    const tenantId = session?.tenant?.id;
    if (!tenantId) return toast.error('Sesi tidak valid');

    setIsExportingAttendance(true);
    try {
      const data = await getAllPages<AttendanceExport>('/attendances', { tenantId });

      if (!data || data.length === 0) {
        return toast.error('Belum ada data presensi untuk diekspor');
      }

          const headers = ['ID Presensi', 'Nama Karyawan', 'Tanggal', 'Jam Masuk', 'Jam Pulang', 'Status Kehadiran', 'Lokasi'];
      const rows = data.map((item) => [
        item.id,
        item.employee?.fullName ?? '',
        item.date ? new Date(item.date).toLocaleDateString('id-ID') : '-',
        item.checkIn ? new Date(item.checkIn).toLocaleTimeString('id-ID') : '-',
        item.checkOut ? new Date(item.checkOut).toLocaleTimeString('id-ID') : 'Belum Pulang',
        item.status,
        item.location ?? '',
      ]);

      const csvContent = [headers.join(','), ...rows.map((row) => row.map(csvCell).join(','))].join('\n');
      const dateStr = new Date().toISOString().split('T')[0];
      downloadCSV(csvContent, `Laporan_Presensi_${dateStr}.csv`);

      toast.success('Laporan kehadiran (CSV) berhasil diunduh');
    } catch {
      toast.error('Gagal mengekspor data kehadiran');
    } finally {
      setIsExportingAttendance(false);
    }
  };

  const handleExportPayroll = async () => {
    const tenantId = session?.tenant?.id;
    if (!tenantId) return toast.error('Sesi tidak valid');

    setIsExportingPayroll(true);
    try {
      const data = await getAllPages<PayrollExport>('/payroll', { tenantId });

      if (!data || data.length === 0) {
        return toast.error('Belum ada data penggajian untuk diekspor');
      }

          const headers = ['ID Payroll', 'Nama Karyawan', 'Periode', 'Gaji Pokok', 'Tunjangan', 'Potongan', 'Gaji Bersih', 'Status'];
      const rows = data.map((item) => [
        item.id,
        item.employee?.fullName ?? '',
        item.period,
        item.basicSalary,
        item.allowance,
        item.deduction,
        item.netSalary,
        item.status,
      ]);

      const csvContent = [headers.join(','), ...rows.map((row) => row.map(csvCell).join(','))].join('\n');
      const dateStr = new Date().toISOString().split('T')[0];
      downloadCSV(csvContent, `Laporan_Penggajian_${dateStr}.csv`);

      toast.success('Laporan penggajian (CSV) berhasil diunduh');
    } catch {
      toast.error('Gagal mengekspor data penggajian');
    } finally {
      setIsExportingPayroll(false);
    }
  };

  if (loading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 md:p-8">
        <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">Laporan & Ekspor Data</h1>
        <p className="text-brand-ink-light text-sm mt-1">
          Unduh rekapitulasi data kehadiran dan penggajian karyawan dalam format CSV untuk kebutuhan audit dan akuntansi.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Modul Export Kehadiran */}
        <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 bg-brand-primary-light text-brand-primary rounded-lg flex items-center justify-center mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-base md:text-lg font-semibold text-brand-ink-dark mb-1">Rekap Kehadiran (Presensi)</h2>
            <p className="text-brand-ink-light text-sm mb-6 leading-relaxed">
              Ekspor catatan nama karyawan, tanggal, jam masuk, jam pulang, dan status keterlambatan langsung dari basis data.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportAttendance}
            disabled={isExportingAttendance}
            className="w-full h-11 bg-brand-primary text-white rounded-lg font-medium text-sm hover:bg-brand-primary-hover active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span className="whitespace-nowrap">{isExportingAttendance ? 'Mengunduh Data...' : 'Unduh CSV Kehadiran'}</span>
          </button>
        </div>

        {/* Modul Export Payroll */}
        <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-base md:text-lg font-semibold text-brand-ink-dark mb-1">Rekap Penggajian (Payroll)</h2>
            <p className="text-brand-ink-light text-sm mb-6 leading-relaxed">
              Ekspor rincian gaji pokok, tunjangan, potongan PPh21/BPJS, dan gaji bersih untuk kebutuhan transfer bank.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportPayroll}
            disabled={isExportingPayroll}
            className="w-full h-11 bg-brand-ink-dark text-brand-surface rounded-lg font-medium text-sm hover:opacity-90 active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span className="whitespace-nowrap">{isExportingPayroll ? 'Mengunduh Data...' : 'Unduh CSV Payroll'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
