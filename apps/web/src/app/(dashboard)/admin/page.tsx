'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  UserCheck,
  UserPlus,
  UsersRound,
  WalletCards,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/axios';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';

interface AuditLogItem {
  id: string;
  actorId: string;
  action: string;
  entity: string;
  timestamp: string;
}

interface DashboardStats {
  totalEmployees: number;
  pendingLeaves: number;
  present: number;
  late: number;
  absent: number;
  recentAuditLogs?: AuditLogItem[];
}

export default function AdminDashboardPage() {
  const { session, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalEmployees: 0,
    pendingLeaves: 0,
    present: 0,
    late: 0,
    absent: 0,
    recentAuditLogs: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const tenantId = session?.tenant?.id;
      if (!tenantId) return;

      try {
        const res = await api.get(`/dashboard/summary?tenantId=${tenantId}`);
        setStats(res.data);
      } catch {
        toast.error('Gagal memuat ringkasan dasbor');
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading) fetchStats();
  }, [session, authLoading]);

  if (authLoading) return null;

  const tenantName = session?.tenant?.name || 'StackPlus Studio';

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* HEADER SECTION */}
      <div className="bg-brand-surface border border-brand-line p-6 md:p-8 rounded-xl shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold text-brand-ink-dark tracking-tight">
            Selamat datang, Tim HRD: {tenantName}
          </h1>
          <p className="text-sm text-brand-ink-muted">
            Ringkasan aktivitas, audit log, dan kehadiran karyawan perusahaan hari ini.
          </p>
        </div>
        <div className="bg-brand-surface-alt px-4 py-2 rounded-lg border border-brand-line font-medium text-brand-ink text-xs shrink-0">
          <time>
            {new Intl.DateTimeFormat('id-ID', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              timeZone: 'Asia/Jakarta',
            }).format(new Date())}
          </time>
        </div>
      </div>

      {/* STATISTIC CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Total Karyawan */}
        <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-brand-ink-muted">Total Karyawan</span>
            <div className="w-9 h-9 bg-brand-primary-soft text-brand-primary rounded-lg flex items-center justify-center">
              <UsersRound aria-hidden="true" size={18} strokeWidth={1.8} />
            </div>
          </div>
          <p className="text-3xl font-bold text-brand-ink-dark tabular-nums">
            {isLoading ? '…' : stats.totalEmployees}
          </p>
        </div>

        {/* Hadir Hari Ini */}
        <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-brand-ink-muted">Hadir Hari Ini</span>
            <div className="w-9 h-9 bg-success-soft text-success rounded-lg flex items-center justify-center">
              <UserCheck aria-hidden="true" size={18} strokeWidth={1.8} />
            </div>
          </div>
          <p className="text-3xl font-bold text-success tabular-nums">
            {isLoading ? '…' : stats.present}
          </p>
        </div>

        {/* Cuti Pending */}
        <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-brand-ink-muted">Cuti Pending</span>
            <div className="w-9 h-9 bg-warning-soft text-warning rounded-lg flex items-center justify-center">
              <CalendarCheck2 aria-hidden="true" size={18} strokeWidth={1.8} />
            </div>
          </div>
          <p className="text-3xl font-bold text-warning tabular-nums">
            {isLoading ? '…' : stats.pendingLeaves}
          </p>
        </div>
      </div>

      {/* QUICK ACTIONS & RINGKASAN PRESENSI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ringkasan Presensi Hari Ini */}
        <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-brand-ink-dark">Rincian Presensi Hari Ini</h2>
            <p className="text-xs text-brand-ink-muted">Status rekapitulasi kehadiran per hari kerja aktif</p>
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex justify-between items-center p-3.5 bg-brand-surface-alt rounded-lg border border-brand-line">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 aria-hidden="true" size={16} className="text-success shrink-0" />
                <span className="text-sm font-medium text-brand-ink">Tepat Waktu</span>
              </div>
              <span className="font-semibold text-success text-base tabular-nums">{stats.present}</span>
            </div>

            <div className="flex justify-between items-center p-3.5 bg-brand-surface-alt rounded-lg border border-brand-line">
              <div className="flex items-center gap-2.5">
                <Clock aria-hidden="true" size={16} className="text-warning shrink-0" />
                <span className="text-sm font-medium text-brand-ink">Terlambat</span>
              </div>
              <span className="font-semibold text-warning text-base tabular-nums">{stats.late}</span>
            </div>

            <div className="flex justify-between items-center p-3.5 bg-brand-surface-alt rounded-lg border border-brand-line">
              <div className="flex items-center gap-2.5">
                <XCircle aria-hidden="true" size={16} className="text-danger shrink-0" />
                <span className="text-sm font-medium text-brand-ink">Tidak Hadir</span>
              </div>
              <span className="font-semibold text-danger-dark text-base tabular-nums">{stats.absent}</span>
            </div>
          </div>
        </div>

        {/* Pintasan Aksi Cepat */}
        <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-brand-ink-dark">Aksi Cepat</h2>
            <p className="text-xs text-brand-ink-muted">Akses instan modul administratif tersering</p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Link
              href="/admin/employees/new"
              className="p-4 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark rounded-lg border border-brand-line font-medium text-sm transition-colors duration-150 ease-standard text-center flex flex-col items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              <UserPlus aria-hidden="true" size={20} strokeWidth={1.8} className="text-brand-primary" />
              <span>Tambah Karyawan</span>
            </Link>

            <Link
              href="/admin/leaves"
              className="p-4 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark rounded-lg border border-brand-line font-medium text-sm transition-colors duration-150 ease-standard text-center flex flex-col items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              <CalendarCheck2 aria-hidden="true" size={20} strokeWidth={1.8} className="text-brand-primary" />
              <span>Tinjau Cuti</span>
            </Link>

            <Link
              href="/admin/payroll"
              className="p-4 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark rounded-lg border border-brand-line font-medium text-sm transition-colors duration-150 ease-standard text-center flex flex-col items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              <WalletCards aria-hidden="true" size={20} strokeWidth={1.8} className="text-brand-primary" />
              <span>Hitung Gaji</span>
            </Link>

            <Link
              href="/admin/reports"
              className="p-4 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark rounded-lg border border-brand-line font-medium text-sm transition-colors duration-150 ease-standard text-center flex flex-col items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              <FileSpreadsheet aria-hidden="true" size={20} strokeWidth={1.8} className="text-brand-primary" />
              <span>Unduh Laporan</span>
            </Link>
          </div>
        </div>
      </div>

      {/* AUDIT LOG AKTIVITAS */}
      <div className="bg-brand-surface border border-brand-line p-6 rounded-xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div className="space-y-0.5">
            <h2 className="text-lg font-semibold text-brand-ink-dark">Riwayat Aktivitas dan Audit Log</h2>
            <p className="text-xs text-brand-ink-muted">Jejak kepatuhan dan audit trail operasional sistem</p>
          </div>
          <span className="self-start sm:self-auto px-2.5 py-1 bg-brand-primary-soft text-brand-primary border border-brand-primary/20 text-xs font-medium rounded-full">
            Aliran langsung
          </span>
        </div>

        {(!stats.recentAuditLogs || stats.recentAuditLogs.length === 0) ? (
          <div className="p-8 text-center bg-brand-surface-alt border border-brand-line rounded-lg text-brand-ink-muted text-sm">
            Belum ada jejak audit yang terekam. Aktivitas manajemen cuti, absensi, dan data karyawan akan tercatat di sini secara otomatis.
          </div>
        ) : (
          <div className="space-y-2.5">
            {stats.recentAuditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 bg-brand-surface-alt border border-brand-line rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      log.action.includes('SETUJUI')
                        ? 'bg-success-soft text-success border border-success/30'
                        : log.action.includes('TOLAK')
                        ? 'bg-danger-soft text-danger-dark border border-danger/30'
                        : log.action.includes('KOREKSI')
                        ? 'bg-warning-soft text-warning border border-warning/30'
                        : 'bg-brand-primary-soft text-brand-primary border border-brand-primary/30'
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="font-medium text-brand-ink-dark">{log.entity}</span>
                </div>

                <div className="flex items-center gap-4 text-xs text-brand-ink-muted">
                  <span>
                    Pelaku: <b className="text-brand-ink font-semibold">{log.actorId}</b>
                  </span>
                  <time>
                    {new Intl.DateTimeFormat('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Asia/Jakarta',
                    }).format(new Date(log.timestamp))}
                  </time>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
