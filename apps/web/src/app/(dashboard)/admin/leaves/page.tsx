'use client';

import { useEffect, useState } from 'react';
import { api, getAllPages } from '@/lib/axios';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';

interface Leave {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  status: string;
  reason: string;
  employee?: { fullName: string; department?: { name: string } };
}

export default function AdminLeavesPage() {
  const { session, loading: authLoading } = useAuth();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [revision, setRevision] = useState(0);
  const fetchLeaves = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const tenantId = session?.tenant?.id;
      if (!tenantId) return;
      try {
        const rows = await getAllPages<Leave>('/leaves', { tenantId }, controller.signal);
        if (!controller.signal.aborted) setLeaves(rows);
      } catch {
        if (!controller.signal.aborted) toast.error('Pengajuan cuti gagal dimuat. Muat ulang halaman.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    if (!authLoading) void load();
    return () => controller.abort();
  }, [session, authLoading, revision]);

  const handleUpdateStatus = async (id: string, newStatus: 'APPROVED' | 'REJECTED') => {
    try {
      await api.patch(`/leaves/${id}/status`, { 
        status: newStatus
      });
      toast.success(`Cuti berhasil ${newStatus === 'APPROVED' ? 'disetujui dan saldo cuti disesuaikan' : 'ditolak'}`);
      fetchLeaves();
    } catch {
      toast.error('Gagal memperbarui status cuti');
    }
  };

  if (authLoading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs">
        <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Persetujuan Cuti</h1>
        <p className="text-sm text-brand-ink-muted mt-1">Validasi pengajuan ketidakhadiran karyawan dan pantau kuota cuti.</p>
      </div>

      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-brand-line bg-brand-surface-alt text-xs font-semibold text-brand-ink-muted">
                <th className="p-4">Karyawan</th>
                <th className="p-4">Jenis Cuti</th>
                <th className="p-4">Rentang Waktu</th>
                <th className="p-4">Alasan</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-line">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-brand-ink-muted font-medium">
                    Menyinkronkan data permohonan cuti…
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-brand-ink-muted font-medium">
                    Belum ada permohonan cuti yang diajukan.
                  </td>
                </tr>
              ) : (
                leaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-brand-surface-alt/50 transition-colors duration-150 ease-standard">
                    <td className="p-4">
                      <p className="font-medium text-brand-ink-dark">{leave.employee?.fullName || 'Karyawan'}</p>
                      <p className="text-xs text-brand-primary font-medium mt-0.5">{leave.employee?.department?.name || 'Staf'}</p>
                    </td>

                    <td className="p-4 font-medium text-brand-ink">{leave.leaveType}</td>

                    <td className="p-4 text-sm text-brand-ink">
                      {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(leave.startDate))} sampai {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(leave.endDate))}
                    </td>

                    <td className="p-4 text-sm text-brand-ink-muted max-w-xs truncate" title={leave.reason}>
                      {leave.reason || '-'}
                    </td>

                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        leave.status === 'APPROVED' ? 'bg-success-soft text-success border border-success/30' : 
                        leave.status === 'REJECTED' ? 'bg-danger-soft text-danger-dark border border-danger/30' : 
                        'bg-warning-soft text-warning border border-warning/30'
                      }`}>
                        {leave.status === 'APPROVED' ? 'Disetujui' : leave.status === 'REJECTED' ? 'Ditolak' : 'Menunggu'}
                      </span>
                    </td>

                    <td className="p-4 text-right">
                      {leave.status === 'PENDING' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleUpdateStatus(leave.id, 'APPROVED')}
                            className="px-3 py-1.5 bg-success hover:bg-success/90 text-white rounded-md font-medium text-xs transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-success focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50"
                          >
                            Setujui
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(leave.id, 'REJECTED')}
                            className="px-3 py-1.5 bg-danger hover:bg-danger-dark text-white rounded-md font-medium text-xs transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-danger focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-brand-ink-muted italic">Selesai ditinjau</span>
                      )}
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
