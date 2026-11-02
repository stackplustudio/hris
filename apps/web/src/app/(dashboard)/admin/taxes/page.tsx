'use client';

import { useEffect, useState } from 'react';
import { HeartPulse, Info, ReceiptText } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

export default function AdminTaxesPage() {
  const { session, loading } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [config, setConfig] = useState({
    bpjsKesehatan: 1.0,
    bpjsKetenagakerjaan: 2.0,
    ptkpDasar: 54000000,
  });

  // Tarik data konfigurasi dari backend saat halaman dimuat
  useEffect(() => {
    const fetchConfig = async () => {
      if (!session?.tenant?.id) return;
      try {
        const res = await api.get(`/taxes/config?tenantId=${session.tenant.id}`);
        if (res.data) setConfig(res.data);
      } catch {
        toast.error('Gagal memuat konfigurasi pajak');
      }
    };
    if (!loading) fetchConfig();
  }, [session, loading]);

  const handleSaveConfig = async () => {
    if (!session?.tenant?.id) return;
    setIsSaving(true);
    try {
      await api.put('/taxes/config', {
        tenantId: session.tenant.id,
        ...config,
      });
      toast.success('Konfigurasi Pajak & BPJS berhasil diperbarui');
    } catch {
      toast.error('Gagal menyimpan konfigurasi');
    } finally {
      setIsSaving(false);
    }
  };

  const formatRupiah = (angka: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
  };

  if (loading) return null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">Kepatuhan Pajak & BPJS</h1>
          <p className="text-brand-ink-light text-sm mt-1">Konfigurasi persentase potongan otomatis untuk PPh 21 dan jaminan ketenagakerjaan.</p>
        </div>
        <button
          type="button"
          onClick={handleSaveConfig}
          disabled={isSaving}
          className="h-10 px-6 rounded-lg bg-brand-primary text-white font-medium text-sm hover:bg-brand-primary-hover active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <span className="whitespace-nowrap">{isSaving ? 'Menyimpan...' : 'Simpan Konfigurasi'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card BPJS */}
        <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6">
          <h2 className="text-base md:text-lg font-semibold text-brand-ink-dark mb-4 flex items-center gap-2.5">
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <HeartPulse aria-hidden="true" size={20} strokeWidth={1.8} />
            </span>
            Potongan BPJS (Karyawan)
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="bpjs-kesehatan" className="block text-xs font-medium text-brand-ink mb-1.5">BPJS Kesehatan (%)</label>
              <input
                id="bpjs-kesehatan"
                type="number"
                step="0.1"
                value={config.bpjsKesehatan}
                onChange={(e) => setConfig({...config, bpjsKesehatan: parseFloat(e.target.value)})}
                className="w-full h-10 px-3.5 py-2 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="bpjs-tk" className="block text-xs font-medium text-brand-ink mb-1.5">BPJS Ketenagakerjaan (JHT) (%)</label>
              <input
                id="bpjs-tk"
                type="number"
                step="0.1"
                value={config.bpjsKetenagakerjaan}
                onChange={(e) => setConfig({...config, bpjsKetenagakerjaan: parseFloat(e.target.value)})}
                className="w-full h-10 px-3.5 py-2 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Card PPh21 */}
        <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6">
          <h2 className="text-base md:text-lg font-semibold text-brand-ink-dark mb-4 flex items-center gap-2.5">
            <span className="p-2 bg-brand-primary-light text-brand-primary rounded-lg">
              <ReceiptText aria-hidden="true" size={20} strokeWidth={1.8} />
            </span>
            Konfigurasi PPh 21 (TER)
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="ptkp-dasar" className="block text-xs font-medium text-brand-ink mb-1.5">PTKP Dasar (TK/0)</label>
              <input
                id="ptkp-dasar"
                type="text"
                value={formatRupiah(config.ptkpDasar)}
                disabled
                className="w-full h-10 px-3.5 py-2 bg-brand-surface-secondary border border-brand-line rounded-lg text-sm text-brand-ink-light cursor-not-allowed tabular-nums"
              />
              <p className="text-xs text-brand-ink-light mt-1">Penghasilan Tidak Kena Pajak ditetapkan secara regulasi nasional.</p>
            </div>

            <div className="p-4 bg-brand-surface-secondary border border-brand-line rounded-lg">
              <p className="text-xs font-semibold text-brand-ink-dark flex items-center gap-1.5">
                <Info aria-hidden="true" size={14} strokeWidth={1.8} className="text-brand-primary" />
                Ketentuan Sistem
              </p>
              <p className="text-xs text-brand-ink-light mt-1 leading-relaxed">
                Sistem secara otomatis menerapkan Tarif Efektif Rata-rata (TER) pada kalkulasi payroll bulanan sesuai status PTKP karyawan terkait.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
