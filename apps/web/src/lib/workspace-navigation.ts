import { BarChart3, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, ClipboardCheck, FileText, LayoutDashboard, ShieldCheck, UserRound, UsersRound, Wallet } from 'lucide-react';
import type { SessionProfile } from '@cahyodev/database';
import type { DashboardNavigationGroup } from '@/components/dashboard-shell';

export function workspaceNavigation(role: SessionProfile['role'], portal: boolean): DashboardNavigationGroup[] {
  if (role === 'SUPER_ADMIN') return [{ items: [{ href: '/superadmin', label: 'Ruang platform', icon: ShieldCheck }] }];
  if (portal) return [{ label: 'Layanan karyawan', items: [
    { href: '/portal', label: 'Beranda saya', mobileLabel: 'Beranda', icon: LayoutDashboard },
    { href: '/portal/attendances', label: 'Absensi', icon: ClipboardCheck },
    { href: '/portal/leaves', label: 'Cuti dan izin', mobileLabel: 'Cuti', icon: CalendarDays },
    { href: '/portal/payslips', label: 'Slip gaji', icon: FileText },
    { href: '/portal/profile', label: 'Profil', icon: UserRound },
  ] }];
  if (role === 'MANAGER') return [{ label: 'Tim', items: [{ href: '/dashboard/team', label: 'Ruang tim', icon: UsersRound }, { href: '/portal', label: 'Portal saya', icon: LayoutDashboard }] }];
  if (role === 'FINANCE_ADMIN') return [{ label: 'Keuangan', items: [{ href: '/dashboard/payroll', label: 'Payroll', icon: Wallet }] }];
  const groups: DashboardNavigationGroup[] = [
    { label: 'Perusahaan', items: [
      { href: '/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
      { href: '/dashboard/employees', label: 'Karyawan', icon: UsersRound },
      { href: '/dashboard/attendances', label: 'Absensi', icon: ClipboardCheck },
      { href: '/dashboard/leaves', label: 'Cuti dan izin', icon: CalendarDays },
    ] },
    { label: 'Keuangan', items: [{ href: '/dashboard/payroll', label: 'Payroll', icon: Wallet }, { href: '/dashboard/taxes', label: 'Pajak dan BPJS', icon: FileText }] },
    { label: 'Talenta', items: [{ href: '/dashboard/performance', label: 'Kinerja', icon: ChartNoAxesCombined }, { href: '/dashboard/recruitment', label: 'Rekrutmen', icon: BriefcaseBusiness }, { href: '/dashboard/reports', label: 'Laporan', icon: BarChart3 }] },
  ];
  if (role === 'COMPANY_ADMIN') groups.push({ label: 'Akun', items: [{ href: '/dashboard/access', label: 'Pemulihan akun', icon: ShieldCheck }, { href: '/dashboard/billing', label: 'Langganan', icon: Wallet }] });
  return groups;
}
