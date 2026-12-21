'use client';

import Link from 'next/link';
import { ArrowUpRight, CalendarDays, ChartNoAxesCombined, ClipboardCheck, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { roleLabels } from '@/lib/session';

const actions = [
  { href: '/portal/attendances', label: 'Absensi saya', description: 'Buka catatan absensi dan tindakan hari ini.', icon: ClipboardCheck },
  { href: '/portal/leaves', label: 'Cuti dan izin', description: 'Periksa riwayat dan ajukan cuti Anda.', icon: CalendarDays },
  { href: '/portal/payslips', label: 'Slip gaji', description: 'Lihat slip gaji yang tersedia untuk akun Anda.', icon: FileText },
  { href: '/portal/performance', label: 'Target kinerja', description: 'Periksa target dan catatan kinerja Anda.', icon: ChartNoAxesCombined },
];
export function WorkspaceHome({ kind }: { kind: 'portal' | 'team' | 'platform' | 'profile' }) {
  const { session } = useAuth();
  if (!session) return null;
  if (kind === 'profile') return (
    <div className="foundation-home max-w-3xl">
      <header className="space-y-3 rounded-3xl border border-brand-line bg-brand-surface p-6">
        <span className="inline-flex items-center rounded-full bg-brand-primary-soft px-3 py-1 text-xs font-semibold text-brand-primary-dark">{session.tenant?.name || 'StackPlus HRIS'}</span>
        <h1 className="foundation-heading">Profil saya</h1>
        <p className="max-w-2xl text-sm text-brand-ink-muted">Informasi akun yang digunakan untuk mengakses layanan perusahaan.</p>
      </header>
      <section className="max-w-xl rounded-3xl border border-brand-line bg-brand-surface p-6 space-y-5" aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="font-heading text-lg font-semibold">Informasi akun</h2>
        <dl className="space-y-4 text-sm">
          {session.employee?.fullName && <div><dt className="text-brand-ink-muted">Nama</dt><dd className="mt-1 break-words font-medium">{session.employee.fullName}</dd></div>}
          <div><dt className="text-brand-ink-muted">Email</dt><dd className="mt-1 break-words font-medium">{session.email}</dd></div>
          <div><dt className="text-brand-ink-muted">Peran</dt><dd className="mt-1 font-medium">{roleLabels[session.role]}</dd></div>
        </dl>
        <Link href="/change-password" className="auth-link">Ganti password</Link>
      </section>
    </div>
  );
  if (kind === 'portal') return (
    <div className="foundation-home max-w-4xl">
      <header className="space-y-3 rounded-3xl bg-brand-dark-canvas p-6 sm:p-8 text-brand-background">
        <span className="inline-flex items-center rounded-full bg-brand-primary px-3 py-1 text-xs font-semibold text-white">{session.tenant?.name || 'Perusahaan belum terhubung'}</span>
        <h1 className="foundation-heading text-white">Beranda saya</h1>
        <p className="max-w-2xl text-sm text-brand-dark-muted">Layanan mandiri untuk kebutuhan kerja Anda.</p>
      </header>
      <section className="space-y-4" aria-labelledby="services-heading">
        <h2 id="services-heading" className="font-heading text-lg font-semibold">Layanan saya</h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {actions.map(item => <li key={item.href}>
            <Link href={item.href} className="foundation-action group">
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-primary-soft text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-colors duration-150 ease-standard">
                  <item.icon aria-hidden="true" size={20} />
                </span>
                <div className="space-y-1 min-w-0">
                  <span className="text-sm font-semibold text-brand-ink-dark">{item.label}</span>
                  <p className="text-xs text-brand-ink-muted">{item.description}</p>
                </div>
              </div>
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-line text-brand-ink-muted group-hover:border-brand-primary group-hover:text-brand-primary transition-colors duration-150 ease-standard">
                <ArrowUpRight aria-hidden="true" size={15} />
              </span>
            </Link>
          </li>)}
        </ul>
      </section>
    </div>
  );
  const title = kind === 'team' ? 'Ruang tim' : 'Ruang platform';
  return (
    <div className="foundation-home">
      <header className="space-y-3 rounded-3xl bg-brand-dark-canvas p-6 sm:p-8 text-brand-background">
        <span className="inline-flex items-center rounded-full bg-brand-primary px-3 py-1 text-xs font-semibold text-white">{kind === 'platform' ? 'StackPlus Studio' : session.tenant?.name || 'Perusahaan belum terhubung'}</span>
        <h1 className="foundation-heading text-white">{title}</h1>
        <p className="max-w-2xl text-sm text-brand-dark-muted">{kind === 'team' ? 'Akun manajer dan akses layanan pribadi Anda.' : 'Konteks akun untuk administrasi lintas perusahaan.'}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-brand-line bg-brand-surface p-6 space-y-5" aria-labelledby="account-heading">
          <h2 id="account-heading" className="font-heading text-lg font-semibold">Akun Anda</h2>
          <dl className="space-y-4 text-sm">
            {session.employee?.fullName && <div><dt className="text-brand-ink-muted">Nama</dt><dd className="mt-1 break-words font-medium">{session.employee.fullName}</dd></div>}
            <div><dt className="text-brand-ink-muted">Email</dt><dd className="mt-1 break-words font-medium">{session.email}</dd></div>
            <div><dt className="text-brand-ink-muted">Peran</dt><dd className="mt-1 font-medium">{roleLabels[session.role]}</dd></div>
          </dl>
        </section>
        <section className="rounded-3xl border border-brand-line bg-brand-surface p-6 space-y-4" aria-labelledby="services-heading">
          <h2 id="services-heading" className="font-heading text-lg font-semibold">Akses yang tersedia</h2>
          <div className="space-y-4 border-l-2 border-brand-primary pl-5">
            <p className="text-sm leading-relaxed text-brand-ink">{kind === 'team' ? 'Persetujuan dan pemantauan tim belum tersedia di halaman ini. Buka portal untuk layanan pribadi Anda.' : 'Pengelolaan tenant dan lisensi belum tersedia. Anda tetap dapat memperbarui password akun.'}</p>
            {kind === 'team' ? <Link className="auth-link" href="/portal">Buka portal saya</Link> : <Link className="auth-link" href="/change-password">Kelola password akun</Link>}
          </div>
        </section>
      </div>
    </div>
  );
}
