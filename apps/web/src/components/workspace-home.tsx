'use client';

import Link from 'next/link';
import { CalendarDays, ClipboardCheck, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { roleLabels } from '@/lib/session';

const actions = [
  { href: '/portal/attendances', label: 'Kehadiran saya', description: 'Buka catatan kehadiran dan tindakan presensi.', icon: ClipboardCheck },
  { href: '/portal/leaves', label: 'Cuti dan izin', description: 'Periksa riwayat dan ajukan cuti Anda.', icon: CalendarDays },
  { href: '/portal/payslips', label: 'Slip gaji', description: 'Lihat slip gaji yang tersedia untuk akun Anda.', icon: FileText },
];
export function WorkspaceHome({ kind }: { kind: 'portal' | 'team' | 'platform' }) {
  const { session } = useAuth();
  if (!session) return null;
  const title = kind === 'portal' ? 'Beranda saya' : kind === 'team' ? 'Ruang tim' : 'Ruang platform';
  return (
    <div className="foundation-home">
      <header className="space-y-3 border-b border-brand-line pb-6">
        <p className="text-sm font-medium text-brand-primary">{kind === 'platform' ? 'StackPlus Studio' : session.tenant?.name || 'Perusahaan belum terhubung'}</p>
        <h1 className="foundation-heading">{title}</h1>
        <p className="max-w-2xl text-sm text-brand-ink">{kind === 'portal' ? 'Layanan mandiri untuk kebutuhan kerja Anda.' : kind === 'team' ? 'Akun manajer dan akses layanan pribadi Anda.' : 'Konteks akun untuk administrasi lintas perusahaan.'}</p>
      </header>
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-5" aria-labelledby="account-heading">
          <h2 id="account-heading" className="text-lg font-semibold">Akun Anda</h2>
          <dl className="space-y-4 text-sm">
            {session.employee?.fullName && <div><dt className="text-brand-ink-muted">Nama</dt><dd className="mt-1 break-words font-medium">{session.employee.fullName}</dd></div>}
            <div><dt className="text-brand-ink-muted">Email</dt><dd className="mt-1 break-words font-medium">{session.email}</dd></div>
            <div><dt className="text-brand-ink-muted">Peran</dt><dd className="mt-1 font-medium">{roleLabels[session.role]}</dd></div>
          </dl>
        </section>
        <section aria-labelledby="services-heading">
          <h2 id="services-heading" className="text-lg font-semibold">{kind === 'portal' ? 'Layanan saya' : 'Akses yang tersedia'}</h2>
          {kind === 'portal' ? actions.map(item => <Link key={item.href} href={item.href} className="foundation-action rounded-sm"><div className="space-y-1"><span className="text-sm font-medium">{item.label}</span><p>{item.description}</p></div><item.icon aria-hidden="true" size={20} className="shrink-0" /></Link>)
            : <div className="mt-5 space-y-4 border-l-2 border-brand-primary pl-5">
              <p className="text-sm leading-relaxed text-brand-ink">{kind === 'team' ? 'Persetujuan dan pemantauan tim belum tersedia di halaman ini. Buka portal untuk layanan pribadi Anda.' : 'Pengelolaan tenant dan lisensi belum tersedia. Anda tetap dapat memperbarui password akun.'}</p>
              {kind === 'team' ? <Link className="auth-link" href="/portal">Buka portal saya</Link> : <Link className="auth-link" href="/change-password">Kelola password akun</Link>}
            </div>}
        </section>
      </div>
    </div>
  );
}
