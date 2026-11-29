'use client';

import { useEffect, useState } from 'react';
import { getAllPages } from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface MyGoalItem {
  id: string;
  period: string;
  objective: string;
  score: number;
  status: string;
}

const STATUS_MAP: Record<string, { label: string; badge: string }> = {
  EXCELLENT: { label: 'Sangat Baik', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  GOOD: { label: 'Baik', badge: 'bg-brand-primary-light text-brand-primary border-brand-line' },
  AVERAGE: { label: 'Cukup', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  POOR: { label: 'Perlu Perbaikan', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function EmployeePerformancePage() {
  const { session, loading: authLoading } = useAuth();
  const [goals, setGoals] = useState<MyGoalItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMyGoals = async () => {
      try {
        const rows = await getAllPages<MyGoalItem>('/performance/my-goals');
        setGoals(rows);
      } catch {
        // Gagal memuat target
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading) fetchMyGoals();
  }, [session, authLoading]);

  if (authLoading) return null;

  // Hitung rata-rata skor performa
  const averageScore = goals.length > 0
    ? Math.round(goals.reduce((acc, curr) => acc + curr.score, 0) / goals.length)
    : 0;

  const getPredicate = (score: number) => {
    if (score >= 90) return 'Luar Biasa (Excellent)';
    if (score >= 75) return 'Baik (Good)';
    if (score >= 60) return 'Cukup (Average)';
    if (score > 0) return 'Perlu Ditingkatkan (Poor)';
    return 'Sedang Berjalan (On Progress)';
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 md:p-8">
        <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight mb-1">Target & Pencapaian Kinerja</h1>
        <p className="text-brand-ink-light text-sm">Pantau Key Performance Indicators (KPI) dan catatan capaian kerja dari manajemen.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Skor Keseluruhan */}
        <div className="lg:col-span-1">
          <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 text-center">
            <p className="text-xs font-medium text-brand-ink-light mb-4">Rata-Rata Skor Kinerja</p>

            <div className={`inline-flex items-center justify-center w-32 h-32 rounded-full border-4 mb-4 ${
              averageScore >= 75 ? 'border-emerald-200 text-emerald-700 bg-emerald-50/50' : 'border-brand-line text-brand-primary bg-brand-primary-light/50'
            }`}>
              <span className="text-4xl font-semibold tabular-nums">{averageScore}</span>
            </div>

            <p className="text-base font-semibold text-brand-ink-dark">{getPredicate(averageScore)}</p>
            <p className="text-xs text-brand-ink-light mt-1.5 tabular-nums">{goals.length} target terdaftar</p>
          </div>
        </div>

        {/* Daftar Target */}
        <div className="lg:col-span-2">
          <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6">
            <h2 className="text-base md:text-lg font-semibold text-brand-ink-dark mb-4">Daftar Target & Objektif</h2>

            {isLoading ? (
              <p className="text-brand-ink-light text-sm text-center py-8">Memuat target kinerja…</p>
            ) : goals.length === 0 ? (
              <div className="text-center py-10 text-brand-ink-light text-sm bg-brand-surface-secondary rounded-lg border border-brand-line">
                Belum ada target KPI yang ditetapkan oleh HR untuk periode ini.
              </div>
            ) : (
              <div className="space-y-3">
                {goals.map((goal) => {
                  const statusInfo = STATUS_MAP[goal.status] || { label: goal.status, badge: 'bg-brand-surface-secondary text-brand-ink border-brand-line' };

                  return (
                    <div key={goal.id} className="bg-brand-surface-secondary/40 p-4 rounded-lg border border-brand-line flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-brand-line-strong transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 bg-brand-primary-light text-brand-primary font-medium text-xs rounded border border-brand-line">
                            {goal.period}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded text-xs font-medium border ${statusInfo.badge}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-brand-ink-dark pt-1">{goal.objective}</h3>
                      </div>

                      <div className="text-left md:text-right shrink-0">
                        <p className="text-xs text-brand-ink-light">Skor Nilai</p>
                        <p className="text-2xl font-semibold text-brand-primary tabular-nums">{goal.score}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
