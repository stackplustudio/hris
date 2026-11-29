'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api, getAllPages } from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface Candidate {
  id: string;
  name: string;
  role: string;
  stage: string;
}

const STAGE_CONFIG: Record<string, { label: string; badge: string }> = {
  APPLIED: { label: 'Lamaran Masuk', badge: 'bg-brand-surface-secondary text-brand-ink-light border-brand-line' },
  INTERVIEW: { label: 'Wawancara', badge: 'bg-brand-primary-light text-brand-primary border-brand-line' },
  OFFERED: { label: 'Penawaran', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  HIRED: { label: 'Diterima', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export default function AdminRecruitmentPage() {
  const { session, loading } = useAuth();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [newCandidate, setNewCandidate] = useState({ name: '', role: '' });
  const [isAdding, setIsAdding] = useState(false);

  const [revision, setRevision] = useState(0);
  const fetchCandidates = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const tenantId = session?.tenant?.id;
      if (!tenantId) return;
      try {
        const rows = await getAllPages<Candidate>('/recruitment', { tenantId }, controller.signal);
        if (!controller.signal.aborted) setCandidates(rows);
      } catch {
        if (!controller.signal.aborted) toast.error('Daftar kandidat gagal dimuat. Muat ulang halaman.');
      }
    };
    if (!loading) void load();
    return () => controller.abort();
  }, [session, loading, revision]);

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.tenant?.id || !newCandidate.name || !newCandidate.role) return;

    try {
      await api.post('/recruitment', {
        tenantId: session.tenant.id,
        ...newCandidate,
      });
      toast.success('Kandidat berhasil ditambahkan');
      setNewCandidate({ name: '', role: '' });
      setIsAdding(false);
      fetchCandidates();
    } catch {
      toast.error('Gagal menambahkan kandidat');
    }
  };

  const handleMoveStage = async (id: string, currentStage: string) => {
    const stages = ['APPLIED', 'INTERVIEW', 'OFFERED', 'HIRED'];
    const currentIndex = stages.indexOf(currentStage);
    if (currentIndex === stages.length - 1) return;

    const nextStage = stages[currentIndex + 1];
    try {
      await api.patch(`/recruitment/${id}/stage`, { stage: nextStage });
      const nextLabel = STAGE_CONFIG[nextStage]?.label || nextStage;
      toast.success(`Kandidat dipindahkan ke tahap ${nextLabel}`);
      fetchCandidates();
    } catch {
      toast.error('Gagal memperbarui status kandidat');
    }
  };

  if (loading) return null;

  const stageKeys = ['APPLIED', 'INTERVIEW', 'OFFERED', 'HIRED'];

  return (
    <div className="p-6 md:p-8 max-w-full mx-auto h-full flex flex-col space-y-6">
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">Applicant Tracking System (ATS)</h1>
          <p className="text-brand-ink-light text-sm mt-1">Kelola pipa rekrutmen dan lacak perkembangan kandidat secara terpusat.</p>
        </div>
        <button
          type="button"
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center justify-center bg-brand-ink-dark text-brand-surface px-4 py-2.5 rounded-lg font-medium text-sm hover:opacity-90 active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <span className="whitespace-nowrap">{isAdding ? 'Batal' : '+ Tambah Kandidat'}</span>
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddCandidate} className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 flex flex-col md:flex-row gap-4 items-end">
          <div className="w-full md:flex-1">
            <label htmlFor="candidate-name" className="block text-xs font-medium text-brand-ink mb-1.5">Nama Kandidat</label>
            <input
              id="candidate-name"
              required
              type="text"
              value={newCandidate.name}
              onChange={e => setNewCandidate({...newCandidate, name: e.target.value})}
              placeholder="Contoh: Rian Pratama"
              className="w-full h-10 px-3.5 py-2 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-light/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            />
          </div>
          <div className="w-full md:flex-1">
            <label htmlFor="candidate-role" className="block text-xs font-medium text-brand-ink mb-1.5">Posisi (Role)</label>
            <input
              id="candidate-role"
              required
              type="text"
              value={newCandidate.role}
              onChange={e => setNewCandidate({...newCandidate, role: e.target.value})}
              placeholder="Contoh: Frontend Engineer"
              className="w-full h-10 px-3.5 py-2 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-light/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            />
          </div>
          <button
            type="submit"
            className="w-full md:w-auto h-10 px-6 bg-brand-primary text-white rounded-lg font-medium text-sm hover:bg-brand-primary-hover active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:opacity-50"
          >
            Simpan
          </button>
        </form>
      )}

      {/* Kanban Board Container */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 overflow-x-auto pb-4">
        {stageKeys.map((stageName) => {
          const filtered = candidates.filter((c) => c.stage === stageName);
          const config = STAGE_CONFIG[stageName] || { label: stageName, badge: 'bg-brand-surface-secondary text-brand-ink border-brand-line' };

          return (
            <div key={stageName} className="bg-brand-surface-secondary border border-brand-line rounded-xl p-4 flex flex-col min-w-[280px]">
              <div className="flex items-center justify-between mb-3 px-1">
                <h3 className="font-semibold text-sm text-brand-ink-dark">
                  {config.label}
                </h3>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border tabular-nums ${config.badge}`}>
                  {filtered.length}
                </span>
              </div>
              <div className="space-y-3 flex-1">
                {filtered.map((c) => (
                  <div key={c.id} className="bg-brand-surface p-4 rounded-lg border border-brand-line shadow-xs group relative hover:border-brand-line-strong transition-colors">
                    <p className="font-medium text-sm text-brand-ink-dark">{c.name}</p>
                    <span className="text-xs font-medium text-brand-primary bg-brand-primary-light inline-block px-2 py-0.5 rounded mt-2">
                      {c.role}
                    </span>

                    {stageName !== 'HIRED' && (
                      <button
                        type="button"
                        onClick={() => handleMoveStage(c.id, stageName)}
                        className="mt-3 w-full text-xs font-medium text-brand-ink-dark bg-brand-surface-secondary border border-brand-line hover:bg-brand-surface py-1.5 px-3 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary active:scale-[0.98]"
                      >
                        <span className="whitespace-nowrap">Tahap Berikutnya</span>
                      </button>
                    )}
                  </div>
                ))}
                {filtered.length === 0 && (
                  <div className="h-24 flex items-center justify-center border border-dashed border-brand-line-strong rounded-lg">
                    <p className="text-xs font-medium text-brand-ink-light">Tidak ada kandidat</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
