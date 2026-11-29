'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, X } from 'lucide-react';
import { api, getAllPages } from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface PerformanceGoalItem {
  id: string;
  period: string;
  objective: string;
  score: number;
  status: string;
  employee?: {
    id: string;
    fullName: string;
    position: string;
  };
}

interface EmployeeOption {
  id: string;
  fullName: string;
  position: string;
}

export default function AdminPerformancePage() {
  const { session, loading: authLoading } = useAuth();
  const [goals, setGoals] = useState<PerformanceGoalItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);

  // Form tambah KPI baru
  const [newGoal, setNewGoal] = useState({
    employeeId: '',
    period: 'Q3 2026',
    objective: '',
  });

  const tenantId = session?.tenant?.id;

  const [revision, setRevision] = useState(0);
  const fetchData = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      if (!tenantId) return;
      try {
        const [goalRows, employeeRows] = await Promise.all([
          getAllPages<PerformanceGoalItem>('/performance', { tenantId }, controller.signal),
          getAllPages<EmployeeOption>('/employees', { tenantId }, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        setGoals(goalRows);
        setEmployees(employeeRows);
        if (employeeRows.length > 0) setNewGoal(previous => ({ ...previous, employeeId: previous.employeeId || employeeRows[0].id }));
      } catch {
        if (!controller.signal.aborted) toast.error('Target kinerja gagal dimuat. Muat ulang halaman.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    if (!authLoading) void load();
    return () => controller.abort();
  }, [session, authLoading, tenantId, revision]);

  // Tambah Goal baru
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId || !newGoal.employeeId || !newGoal.objective) {
      return toast.error('Lengkapi semua data objektif');
    }

    try {
      await api.post('/performance', {
        tenantId,
        ...newGoal,
      });
      toast.success('Target KPI baru berhasil ditetapkan.');
      setNewGoal({ employeeId: employees[0]?.id || '', period: 'Q3 2026', objective: '' });
      setIsAdding(false);
      fetchData();
    } catch {
      toast.error('Gagal menetapkan target KPI');
    }
  };

  // Update Skor KPI
  const handleUpdateScore = async (id: string, currentScore: number) => {
    const input = prompt('Masukkan skor baru (0 - 100):', String(currentScore));
    if (input === null) return;

    const numScore = Number(input);
    if (isNaN(numScore) || numScore < 0 || numScore > 100) {
      return toast.error('Skor harus bernilai angka antara 0 hingga 100');
    }

    try {
      await api.patch(`/performance/${id}/score`, { score: numScore });
      toast.success('Skor dan predikat evaluasi berhasil diperbarui.');
      fetchData();
    } catch {
      toast.error('Gagal memperbarui skor KPI');
    }
  };

  if (authLoading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Manajemen Kinerja (KPI)</h1>
          <p className="text-sm text-brand-ink-muted">Tetapkan target objektif dan evaluasi skor performa karyawan secara berkala.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-brand-primary hover:bg-brand-primary-dark text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors duration-150 ease-standard shadow-xs flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] whitespace-nowrap disabled:opacity-50"
        >
          {isAdding ? (
            <>
              <X aria-hidden="true" size={16} />
              <span className="whitespace-nowrap">Tutup</span>
            </>
          ) : (
            <>
              <Plus aria-hidden="true" size={16} />
              <span className="whitespace-nowrap">Tambah KPI</span>
            </>
          )}
        </button>
      </div>

      {/* Form Tambah KPI */}
      {isAdding && (
        <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-brand-ink-dark">Tetapkan Target Baru untuk Karyawan</h2>
            <p className="text-xs text-brand-ink-muted">Isi target sasaran kuartalan untuk ditinjau saat evaluasi</p>
          </div>
          <form onSubmit={handleCreateGoal} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-brand-ink">Pilih Karyawan</label>
              <select
                value={newGoal.employeeId}
                onChange={(e) => setNewGoal({ ...newGoal, employeeId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.position})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-brand-ink">Periode Evaluasi</label>
              <input
                type="text"
                required
                value={newGoal.period}
                onChange={(e) => setNewGoal({ ...newGoal, period: e.target.value })}
                placeholder="Contoh: Q3 2026 atau Semester 2"
                className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="block text-xs font-medium text-brand-ink">Deskripsi Objektif / Target Kinerja</label>
              <input
                type="text"
                required
                value={newGoal.objective}
                onChange={(e) => setNewGoal({ ...newGoal, objective: e.target.value })}
                placeholder="Contoh: Menyelesaikan arsitektur sistem HRIS dan mencapai 99% uptime"
                className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
              />
            </div>

            <div className="md:col-span-3 flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-lg text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
              >
                Simpan Target KPI
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabel Evaluasi Kinerja */}
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-brand-line bg-brand-surface-alt text-xs font-semibold text-brand-ink-muted">
                <th className="p-4">Karyawan</th>
                <th className="p-4">Target Utama (Objectives)</th>
                <th className="p-4">Periode</th>
                <th className="p-4">Skor (0-100)</th>
                <th className="p-4">Predikat</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-line">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-brand-ink-muted font-medium">
                    Memuat data target KPI…
                  </td>
                </tr>
              ) : goals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-brand-ink-muted font-medium">
                    Belum ada target KPI yang ditetapkan. Klik tombol di atas untuk menambah.
                  </td>
                </tr>
              ) : (
                goals.map((kpi) => (
                  <tr key={kpi.id} className="hover:bg-brand-surface-alt/50 transition-colors duration-150 ease-standard">
                    <td className="p-4">
                      <p className="font-medium text-brand-ink-dark">{kpi.employee?.fullName || 'Karyawan'}</p>
                      <p className="text-xs text-brand-ink-muted">{kpi.employee?.position || '-'}</p>
                    </td>
                    <td className="p-4 text-sm text-brand-ink max-w-md">
                      {kpi.objective}
                    </td>
                    <td className="p-4 font-medium text-brand-ink">
                      {kpi.period}
                    </td>
                    <td className="p-4">
                      <span className="text-base font-semibold text-brand-primary tabular-nums">{kpi.score}</span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        kpi.status === 'EXCELLENT' ? 'bg-success-soft text-success border border-success/30' :
                        kpi.status === 'GOOD' ? 'bg-brand-primary-soft text-brand-primary border border-brand-primary/30' :
                        kpi.status === 'AVERAGE' ? 'bg-warning-soft text-warning border border-warning/30' :
                        'bg-danger-soft text-danger-dark border border-danger/30'
                      }`}>
                        {kpi.status === 'EXCELLENT' ? 'Istimewa' : kpi.status === 'GOOD' ? 'Baik' : kpi.status === 'AVERAGE' ? 'Cukup' : kpi.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => handleUpdateScore(kpi.id, kpi.score)}
                        className="px-3 py-1.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink border border-brand-line-strong rounded-md font-medium text-xs transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                      >
                        Beri Nilai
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
