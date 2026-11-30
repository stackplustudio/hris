import Image from 'next/image';
import Link from 'next/link';

type Props = { children: React.ReactNode; title: string; description: string; asideTitle: string; asideDescription: string };
export function AuthFrame({ children, title, description, asideTitle, asideDescription }: Props) {
  return (
    <div className="auth-frame">
      <a href="#auth-content" className="skip-link">Lewati ke formulir</a>
      <aside className="auth-aside" aria-label="StackPlus HRIS">
        <Link href="/" className="auth-logo rounded-md" aria-label="StackPlus HRIS, beranda">
          <Image src="/logo-white.png" alt="StackPlus Studio" width={192} height={96} priority className="h-24 w-48 object-contain" />
        </Link>
        <div className="max-w-md space-y-5"><p className="text-3xl font-semibold leading-tight">{asideTitle}</p><p className="text-base leading-relaxed">{asideDescription}</p></div>
        <p className="text-xs">StackPlus Studio · Human Resource Information System</p>
      </aside>
      <main id="auth-content" className="auth-main">
        <div className="w-full max-w-md space-y-6">
          <Link href="/" className="auth-mobile-logo rounded-md" aria-label="StackPlus HRIS, beranda"><Image src="/logo.png" alt="StackPlus Studio" width={160} height={80} priority className="h-20 w-40 object-contain" /></Link>
          <header className="space-y-2"><p className="text-sm font-medium text-brand-primary">StackPlus HRIS</p><h1 className="text-2xl font-semibold text-brand-ink-dark">{title}</h1><p className="text-sm leading-relaxed text-brand-ink-muted">{description}</p></header>
          {children}
        </div>
      </main>
    </div>
  );
}
