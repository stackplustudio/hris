import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, Sparkles } from 'lucide-react';

type Props = { children: React.ReactNode; title: string; description: string; asideTitle: string; asideDescription: string };
export function AuthFrame({ children, title, description, asideTitle, asideDescription }: Props) {
  return (
    <div className="auth-frame">
      <a href="#auth-content" className="skip-link">Lewati ke formulir</a>
      <aside className="auth-aside" aria-label="StackPlus HRIS">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="auth-logo items-center gap-2.5 rounded-full" aria-label="StackPlus HRIS, beranda">
            <Image src="/logo-white.png" alt="StackPlus Studio" width={144} height={48} priority className="h-9 w-auto object-contain" />
            <span className="inline-flex items-center rounded-full bg-brand-primary px-2.5 py-0.5 text-xs font-semibold text-white">HRIS</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-dark-line bg-brand-dark-surface px-3 py-1 text-xs font-medium text-brand-dark-muted">
            <Sparkles aria-hidden="true" size={13} className="text-brand-primary" />
            Platform SDM
          </span>
        </div>

        <div className="max-w-md space-y-5">
          <p className="font-heading text-3xl xl:text-4xl font-bold leading-tight text-white">{asideTitle}</p>
          <p className="text-base leading-relaxed text-brand-dark-muted">{asideDescription}</p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-brand-dark-line bg-brand-dark-surface p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <ShieldCheck aria-hidden="true" size={15} />
                <span>Keamanan Akun</span>
              </div>
              <p className="mt-1.5 text-xs text-brand-dark-muted">Akses berbasis peran &amp; audit trail terpusat.</p>
            </div>
            <div className="rounded-2xl bg-brand-primary p-4 text-white">
              <p className="text-xs font-semibold">Satu Ruang Kerja</p>
              <p className="mt-1.5 text-xs text-white/90">Absensi GPS, cuti, dan slip gaji terintegrasi.</p>
            </div>
          </div>
          <p className="text-xs text-brand-dark-muted">Dibuat oleh StackPlus Studio</p>
        </div>
      </aside>

      <main id="auth-content" className="auth-main">
        <div className="w-full max-w-md space-y-5">
          <Link href="/" className="auth-mobile-logo min-h-11 items-center gap-2 rounded-md" aria-label="StackPlus HRIS, beranda">
            <Image src="/logo.png" alt="StackPlus Studio" width={128} height={40} priority className="h-8 w-auto object-contain" />
            <span className="inline-flex items-center rounded-full bg-brand-primary px-2.5 py-0.5 text-xs font-semibold text-white">HRIS</span>
          </Link>
          <div className="rounded-3xl border border-brand-line bg-brand-surface p-6 sm:p-8 shadow-xs space-y-6">
            <header className="space-y-2">
              <span className="inline-flex items-center rounded-full bg-brand-primary-soft px-3 py-1 text-xs font-semibold text-brand-primary-dark">StackPlus HRIS</span>
              <h1 className="font-heading text-2xl font-bold tracking-tight text-brand-ink-dark">{title}</h1>
              <p className="text-sm leading-relaxed text-brand-ink-muted">{description}</p>
            </header>
            {children}
          </div>
          <p className="auth-mobile-credit text-xs text-brand-ink-muted">Dibuat oleh StackPlus Studio</p>
        </div>
      </main>
    </div>
  );
}
