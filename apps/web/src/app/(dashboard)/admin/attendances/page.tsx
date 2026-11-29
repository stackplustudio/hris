'use client';

import { useEffect, useState } from 'react';
import { api, getAllPages } from '@/lib/axios';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';

interface Attendance {
  id: string;
  date: string;
  checkIn: string;
  checkOut?: string;
  status: string;
  employee?: { fullName: string };
}

export default function AdminAttendancesPage() {
  const { session, loading: authLoading } = useAuth();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [revision, setRevision] = useState(0);
  const fetchAttendances = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const tenantId = session?.tenant?.id;
      if (!tenantId) return;
      try {
        const rows = await getAllPages<Attendance>('/attendances', { tenantId }, controller.signal);
        if (!controller.signal.aborted) setAttendances(rows);
      } catch {
        if (!controller.signal.aborted) toast.error('Log kehadiran gagal dimuat. Muat ulang halaman.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    if (!authLoading) void load();
    return () => controller.abort();
  }, [session, authLoading, revision]);

  // Koreksi manual status kehadiran oleh HR
  const handleCorrection = async (id: string, currentStatus: string) => {
    const newStatus = prompt('Koreksi status (Ketik: PRESENT, LATE, atau ABSENT):', currentStatus);
    if (!newStatus) return;

    const upperStatus = newStatus.toUpperCase().trim();
    if (!['PRESENT', 'LATE', 'ABSENT'].includes(upperStatus)) {
      return toast.error('Pilihan status tidak valid. Gunakan PRESENT, LATE, atau ABSENT.');
    }

    try {
      await api.patch(`/attendances/${id}`, { status: upperStatus });
      toast.success(`Status absensi berhasil dikoreksi menjadi ${upperStatus}`);
      fetchAttendances();
    } catch {
      toast.error('Gagal mengoreksi data absensi');
    }
  };

  if (authLoading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Log Kehadiran</h1>
          <p className="text-sm text-brand-ink-muted">Pantau dan koreksi rekam jejak presensi harian seluruh karyawan perusahaan.</p>
        </div>
        <div className="bg-brand-surface-alt px-3.5 py-1.5 rounded-lg border border-brand-line font-medium text-xs text-brand-ink">
          Hari ini: {new Intl.DateTimeFormat('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date())}
        </div>
      </div>

      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-brand-line bg-brand-surface-alt text-xs font-semibold text-brand-ink-muted">
                <th className="p-4">Karyawan</th>
                <th className="p-4">Tanggal</th>
                <th className="p-4">Check-In</th>
                <th className="p-4">Check-Out</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-line">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-brand-ink-muted font-medium">
                    Menyinkronkan data presensi…
                  </td>
                </tr>
              ) : attendances.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-brand-ink-muted font-medium">
                    Belum ada rekam kehadiran yang tercatat.
                  </td>
                </tr>
              ) : (
                attendances.map((record) => (
                  <tr key={record.id} className="hover:bg-brand-surface-alt/50 transition-colors duration-150 ease-standard">
                    <td className="p-4 font-medium text-brand-ink-dark">{record.employee?.fullName || 'Karyawan'}</td>
                    <td className="p-4 text-brand-ink">
                      {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(record.date))}
                    </td>
                    <td className="p-4">
                      <span className="font-medium text-brand-primary bg-brand-primary-soft px-2.5 py-1 rounded-md text-xs tabular-nums">
                        {record.checkIn ? new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(record.checkIn)) : '-'}
                      </span>
                    </td>
                    <td className="p-4">
                      {record.checkOut ? (
                        <span className="font-medium text-brand-ink bg-brand-surface-alt px-2.5 py-1 rounded-md text-xs tabular-nums">
                          {new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(record.checkOut))}
                        </span>
                      ) : (
                        <span className="text-brand-ink-muted text-xs italic">Belum pulang</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        record.status === 'PRESENT' ? 'bg-success-soft text-success border border-success/30' : 
                        record.status === 'LATE' ? 'bg-warning-soft text-warning border border-warning/30' : 
                        'bg-danger-soft text-danger-dark border border-danger/30'
                      }`}>
                        {record.status === 'PRESENT' ? 'Hadir' : record.status === 'LATE' ? 'Terlambat' : 'Tidak hadir'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleCorrection(record.id, record.status)}
                        className="px-3 py-1.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink border border-brand-line-strong rounded-md font-medium text-xs transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50"
                      >
                        Koreksi
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
