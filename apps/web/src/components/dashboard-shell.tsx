'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X, type LucideIcon } from 'lucide-react';
import { getErrorMessage } from '@/lib/error-messages';
import { useNavigationDrawer } from '@/hooks/use-navigation-drawer';
import { Button } from '@/components/ui/button';

export type DashboardNavigationItem = { label: string; mobileLabel?: string; href: string; icon: LucideIcon };
export type DashboardNavigationGroup = { label?: string; items: DashboardNavigationItem[] };
type Props = {
  children: React.ReactNode; groups: DashboardNavigationGroup[];
  onLogout: () => Promise<void>; userName: string; context: string; roleLabel: string;
  experience: 'admin' | 'portal' | 'platform';
};

export default function DashboardShell({ children, groups, onLogout, userName, context, roleLabel, experience }: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { drawer, trigger, content } = useNavigationDrawer(open, close);
  const items = groups.flatMap(group => group.items);
  const active = items.filter(item => path === item.href || path.startsWith(item.href + '/')).sort((a, b) => b.href.length - a.href.length)[0];
  const logout = async () => {
    setLeaving(true);
    try { await onLogout(); } catch (error) { toast.error(getErrorMessage(error)); }
    finally { setLeaving(false); }
  };
  return (
    <div className="workspace-shell" data-collapsed={collapsed} data-experience={experience}>
      <a className="skip-link" href="#workspace-content">Lewati ke konten</a>
      {open && <div className="workspace-scrim" aria-hidden="true" onClick={close} />}
      <aside id="workspace-sidebar" ref={drawer} className="workspace-sidebar" data-open={open} aria-label={experience === 'portal' ? 'Navigasi karyawan dan akun' : experience === 'platform' ? 'Navigasi platform' : 'Navigasi perusahaan'} role={open ? 'dialog' : undefined} aria-modal={open || undefined}>
        <div className="flex min-h-16 items-center justify-between gap-2 border-b border-brand-line px-4">
            <Link href={items[0]?.href ?? '/login'} aria-label={experience === 'platform' ? 'StackPlus Platform, beranda' : 'StackPlus HRIS, beranda ruang kerja'} className="workspace-brand rounded-md" onClick={close}>
              <Image src={collapsed && !open ? '/logo-icon.png' : '/logo.png'} alt="StackPlus Studio" width={128} height={64} className="h-8 w-16 object-contain" priority />
              <span className="workspace-brand-name">{experience === 'platform' ? 'Platform' : 'HRIS'}</span>
          </Link>
          <Button variant="ghost" size="icon-lg" className="workspace-drawer-close" aria-label="Tutup menu" aria-expanded={open} onClick={close}><X aria-hidden="true" /></Button>
        </div>
        <p className="workspace-context px-5 py-4 text-sm font-medium text-brand-ink-dark" title={context}>{context}</p>
        <nav id="primary-navigation" aria-label="Navigasi ruang kerja" className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
          {groups.map((group, index) => <div key={group.label ?? index} className="space-y-1">
            {group.label && <p className="workspace-group px-3 pb-2 text-xs font-medium text-brand-ink-muted">{group.label}</p>}
            {group.items.map(item => <Link key={item.href} href={item.href} onClick={close} aria-label={item.label} aria-current={active?.href === item.href ? 'page' : undefined} title={collapsed ? item.label : undefined} className="workspace-nav-link">
              <item.icon aria-hidden="true" size={20} strokeWidth={1.8} /><span>{item.label}</span>
            </Link>)}
          </div>)}
        </nav>
        <div className="space-y-1 border-t border-brand-line p-3">
          <p className="workspace-account-menu-title px-3 pb-1 text-xs font-medium text-brand-ink-muted">Akun</p>
          <Link href="/change-password" className="workspace-account-link" title={collapsed ? 'Ganti password' : undefined}>Ganti password</Link>
          <button type="button" className="workspace-nav-link w-full text-left" aria-label="Keluar akun" title={collapsed ? 'Keluar akun' : undefined} disabled={leaving} aria-busy={leaving} onClick={() => { void logout(); }}>
            <LogOut aria-hidden="true" size={20} /><span>{leaving ? 'Mengakhiri sesi…' : 'Keluar akun'}</span>
          </button>
        </div>
      </aside>
      <div className="workspace-main" ref={content}>
        <header className="workspace-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <Button ref={trigger} variant="outline" size="icon-lg" className="workspace-menu" aria-controls="workspace-sidebar" aria-expanded={open} aria-label="Buka menu" onClick={() => setOpen(true)}><Menu aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon-lg" className="workspace-collapse" aria-expanded={!collapsed} aria-controls="primary-navigation" aria-label={collapsed ? 'Perluas navigasi' : 'Ringkas navigasi'} onClick={() => setCollapsed(value => !value)}>{collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}</Button>
            <div className="min-w-0"><p className="text-sm font-semibold text-brand-ink-dark">{experience === 'portal' ? 'Portal karyawan' : experience === 'platform' ? 'StackPlus Platform' : active?.label ?? 'Ruang kerja'}</p><p className="workspace-mobile-context text-xs text-brand-ink-muted">{context}</p></div>
          </div>
          <div className="workspace-topbar-identity">
            <p className="workspace-topbar-context" title={context}>{context}</p>
            <div className="workspace-user min-w-0 text-right">
              <p className="break-words text-sm font-medium text-brand-ink-dark">{userName}</p>
              <span className="inline-flex items-center rounded-full bg-brand-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary-dark">{roleLabel}</span>
            </div>
          </div>
        </header>
        <main id="workspace-content" tabIndex={-1} className="workspace-content"><div className="hris-workspace">{children}</div></main>
      </div>
      {experience === 'portal' && <nav className="workspace-bottom-nav" aria-label="Navigasi karyawan" aria-hidden={open || undefined} inert={open || undefined}>
        {items.map(item => <Link key={item.href} href={item.href} aria-current={active?.href === item.href ? 'page' : undefined} className="workspace-bottom-nav-link">
          <item.icon aria-hidden="true" size={20} strokeWidth={1.8} />
          <span>{item.mobileLabel ?? item.label}</span>
        </Link>)}
      </nav>}
    </div>
  );
}
