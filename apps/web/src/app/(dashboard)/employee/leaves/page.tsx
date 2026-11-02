'use client';

import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { api } from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface Leave {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  status: string;
  reason: string;
}

const STATUS_MAP: Record<string, { label: string; badge: string }> = {
  PENDING: { label: 'Menunggu Persetujuan', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Disetujui', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Ditolak', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function EmployeeLeavesPage() {
  const { session, loading: authLoading } = useAuth();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyLeaves = async () => {
      if (!session?.tenant?.id || !session?.employee?.id) return;

      try {
        const res = await api.get(`/leaves?tenantId=${session.tenant.id}`);
        const myLeaves = res.data.filter((l: any) => l.employeeId === session.employee.id);
        setLeaves(myLeaves);
      } catch {
        // Gagal memuat data
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) fetchMyLeaves();
  }, [session, authLoading]);

  if (authLoading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 md:p-8">
        <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight mb-1">Riwayat Pengajuan Cuti</h1>
        <p className="text-brand-ink-light text-sm">Pantau status persetujuan dari HRD secara transparan.</p>
      </div>

      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-brand-line bg-brand-surface-secondary/50 text-xs text-brand-ink-light">
                <th className="px-5 py-3.5 font-medium">Jenis Cuti</th>
                <th className="px-5 py-3.5 font-medium">Tanggal Pelaksanaan</th>
                <th className="px-5 py-3.5 font-medium">Keterangan</th>
                <th className="px-5 py-3.5 font-medium">Status Validasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-line text-sm">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-brand-ink-light font-medium">Menyinkronkan data…</td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-brand-ink-light">
                    <CalendarDays aria-hidden="true" className="mx-auto mb-3 text-brand-ink-light/40" size={36} strokeWidth={1.5} />
                    <p className="font-medium">Anda belum pernah mengajukan cuti</p>
                  </td>
                </tr>
              ) : (
                leaves.map((leave) => {
                  const statusInfo = STATUS_MAP[leave.status] || { label: leave.status, badge: 'bg-brand-surface-secondary text-brand-ink border-brand-line' };

                  return (
                    <tr key={leave.id} className="hover:bg-brand-surface-secondary/40 transition-colors">
                      <td className="px-5 py-4 font-medium text-brand-ink-dark">{leave.leaveType}</td>
                      <td className="px-5 py-4 text-brand-ink tabular-nums">
                        {new Date(leave.startDate).toLocaleDateString('id-ID')} - {new Date(leave.endDate).toLocaleDateString('id-ID')}
                      </td>
                      <td className="px-5 py-4 text-brand-ink-light max-w-xs truncate">{leave.reason}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusInfo.badge}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
