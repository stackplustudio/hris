'use client';

import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { CreditCard, RefreshCw } from 'lucide-react';
import { api } from '@/lib/axios';
import { formatRupiah } from '@/lib/money';

interface PlanOption {
  plan: 'STARTER' | 'PRO' | 'ENTERPRISE';
  label: string;
  maxEmployees: number;
  monthlyPriceRupiah: number;
}

interface BillingStatus {
  companyName: string;
  subdomain: string;
  plan: string;
  subscriptionStatus: 'TRIAL' | 'ACTIVE' | 'EXPIRED';
  isExpired: boolean;
  expiresAt: string | null;
  maxEmployees: number;
  activeEmployees: number;
  availablePlans: PlanOption[];
}

interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  plan: string;
  billingCycleMonths: number;
  amountRupiah: number;
  status: string;
  paymentMethod: string | null;
  midtransRedirectUrl: string | null;
  createdAt: string;
}

const statusLabel: Record<string, string> = {
  TRIAL: 'Uji coba 14 hari',
  ACTIVE: 'Aktif',
  EXPIRED: 'Kedaluwarsa',
  PENDING: 'Menunggu pembayaran',
  PAID: 'Lunas',
  FAILED: 'Gagal',
  CANCELLED: 'Dibatalkan',
};

export default function BillingPage() {
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'VA' | 'QRIS' | 'CARD'>('VA');

  const fetchBilling = useCallback(async () => {
    const [statusRes, invRes] = await Promise.all([
      api.get('/billing/status'),
      api.get('/billing/invoices'),
    ]);
    return {
      status: (statusRes.data?.data ?? null) as BillingStatus | null,
      invoices: (Array.isArray(invRes.data?.data) ? invRes.data.data : []) as InvoiceItem[],
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchBilling();
      setStatus(data.status);
      setInvoices(data.invoices);
    } catch {
      setError('Gagal memuat status langganan. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [fetchBilling]);

  useEffect(() => {
    let active = true;
    fetchBilling()
      .then((data) => {
        if (!active) return;
        setStatus(data.status);
        setInvoices(data.invoices);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat status langganan. Periksa koneksi lalu coba lagi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchBilling]);

  const handleCheckout = async (plan: 'STARTER' | 'PRO' | 'ENTERPRISE') => {
    setCheckingOut(plan);
    try {
      const res = await api.post('/billing/checkout', {
        plan,
        billingCycleMonths: 1,
        paymentMethod,
      });
      const redirectUrl = res.data?.data?.redirectUrl;
      toast.success('Tagihan Midtrans berhasil dibuat.');
      await load();
      if (typeof redirectUrl === 'string' && redirectUrl.startsWith('https://')) {
        window.open(redirectUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: unknown) {
      let msg = 'Gagal membuat transaksi pembayaran.';
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        msg = String(err.response.data.message);
      }
      toast.error(msg);
    } finally {
      setCheckingOut(null);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">Langganan &amp; Tagihan</h1>
          <p className="text-sm text-brand-ink-muted">Kelola paket perusahaan, kuota karyawan, dan perpanjangan Midtrans.</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="min-h-11 px-4 py-2 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink font-medium rounded-lg border border-brand-line-strong text-xs flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 disabled:opacity-50"
        >
          <RefreshCw aria-hidden="true" size={14} />
          <span>Muat ulang</span>
        </button>
      </div>

      {loading && (
        <div className="bg-brand-surface border border-brand-line p-6 rounded-xl text-sm text-brand-ink-muted">
          Memuat data langganan…
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="bg-danger-soft border border-danger p-6 rounded-xl space-y-3">
          <p className="text-sm font-medium text-danger-dark">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-11 px-4 py-2 bg-brand-primary text-white text-xs font-medium rounded-lg"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!loading && !error && status && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-brand-surface border border-brand-line p-5 rounded-xl space-y-1">
              <p className="text-xs font-medium text-brand-ink-muted">Paket Saat Ini</p>
              <p className="text-lg font-bold text-brand-ink-dark">{status.plan}</p>
              <p className="text-xs text-brand-ink-muted">Status: {statusLabel[status.subscriptionStatus] ?? status.subscriptionStatus}</p>
            </div>
            <div className="bg-brand-surface border border-brand-line p-5 rounded-xl space-y-1">
              <p className="text-xs font-medium text-brand-ink-muted">Kuota Karyawan</p>
              <p className="text-lg font-bold text-brand-ink-dark">{status.activeEmployees} / {status.maxEmployees}</p>
              <p className="text-xs text-brand-ink-muted">Karyawan aktif terdaftar</p>
            </div>
            <div className="bg-brand-surface border border-brand-line p-5 rounded-xl space-y-1">
              <p className="text-xs font-medium text-brand-ink-muted">Masa Berlaku</p>
              <p className="text-lg font-bold text-brand-ink-dark">
                {status.expiresAt ? new Date(status.expiresAt).toLocaleDateString('id-ID') : 'Tidak terbatas'}
              </p>
              <p className="text-xs text-brand-ink-muted">{status.isExpired ? 'Perlu perpanjangan segera' : 'Dalam masa aktif'}</p>
            </div>
          </div>

          <section className="bg-brand-surface border border-brand-line p-6 rounded-xl space-y-4" aria-labelledby="plans-heading">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 id="plans-heading" className="text-base font-semibold text-brand-ink-dark">Pilih Paket Perpanjangan</h2>
                <p className="text-xs text-brand-ink-muted">Pembayaran diproses melalui Midtrans Snap (VA, QRIS, atau Kartu).</p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="payment-method" className="text-xs font-medium text-brand-ink">Metode:</label>
                <select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'VA' | 'QRIS' | 'CARD')}
                  className="min-h-11 px-3 py-2 bg-brand-surface border border-brand-line-strong rounded-lg text-xs text-brand-ink-dark"
                >
                  <option value="VA">Virtual Account</option>
                  <option value="QRIS">QRIS</option>
                  <option value="CARD">Kartu Kredit</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {status.availablePlans.map((plan) => (
                <div key={plan.plan} className="border border-brand-line rounded-xl p-5 flex flex-col justify-between gap-4 bg-brand-background">
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-brand-ink-dark">{plan.label}</h3>
                    <p className="text-xl font-bold text-brand-ink-dark">{formatRupiah(plan.monthlyPriceRupiah)} <span className="text-xs font-normal text-brand-ink-muted">/ bulan</span></p>
                    <p className="text-xs text-brand-ink-muted">Hingga {plan.maxEmployees} karyawan aktif</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCheckout(plan.plan)}
                    disabled={checkingOut !== null}
                    className="min-h-11 w-full px-4 py-2 bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-medium rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <CreditCard aria-hidden="true" size={14} />
                    <span>{checkingOut === plan.plan ? 'Memproses…' : `Pilih ${plan.label}`}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-brand-surface border border-brand-line p-6 rounded-xl space-y-4" aria-labelledby="invoices-heading">
            <h2 id="invoices-heading" className="text-base font-semibold text-brand-ink-dark">Riwayat Tagihan</h2>
            {invoices.length === 0 ? (
              <p className="text-sm text-brand-ink-muted">Belum ada tagihan langganan.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-brand-line text-brand-ink-muted">
                      <th className="py-2 pr-4 font-medium">Nomor Invoice</th>
                      <th className="py-2 pr-4 font-medium">Paket</th>
                      <th className="py-2 pr-4 font-medium">Nominal</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="border-b border-brand-line last:border-b-0">
                        <td className="py-3 pr-4 font-medium text-brand-ink-dark">{inv.invoiceNumber}</td>
                        <td className="py-3 pr-4 text-brand-ink">{inv.plan} ({inv.billingCycleMonths} bln)</td>
                        <td className="py-3 pr-4 text-brand-ink-dark">{formatRupiah(inv.amountRupiah)}</td>
                        <td className="py-3 pr-4 text-brand-ink">{statusLabel[inv.status] ?? inv.status}</td>
                        <td className="py-3">
                          {inv.status === 'PENDING' && inv.midtransRedirectUrl ? (
                            <a
                              href={inv.midtransRedirectUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-11 items-center text-brand-primary font-medium underline underline-offset-4"
                            >
                              Lanjutkan bayar
                            </a>
                          ) : (
                            <span className="text-brand-ink-muted">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
