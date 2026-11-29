'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { CalendarDays, ChartNoAxesCombined, FileText, LayoutDashboard } from 'lucide-react';
import DashboardShell, {
  type DashboardNavigationGroup,
} from '@/components/dashboard-shell';
import { useAuth } from '@/hooks/useAuth';
import { logoutSession, sessionDestination } from '@/lib/session';
import { SessionStatus } from '@/components/session-status';

const navigationGroups: DashboardNavigationGroup[] = [
  {
    label: 'Ruang kerja',
    items: [
      { href: '/employee', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/employee/leaves', label: 'Riwayat cuti', icon: CalendarDays },
      { href: '/employee/payslips', label: 'Slip gaji', icon: FileText },
      { href: '/employee/performance', label: 'Target kinerja', icon: ChartNoAxesCombined },
    ],
  },
];

export default function EmployeeLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, loading, error, reload } = useAuth();

  useEffect(() => {
    if (!loading && session && !['EMPLOYEE', 'MANAGER'].includes(session.role)) {
      router.replace(sessionDestination(session.role));
    }
  }, [session, loading, router]);

  const handleLogout = async () => {
    await logoutSession();
    router.replace('/login');
    router.refresh();
  };

  if (loading || !session || !['EMPLOYEE', 'MANAGER'].includes(session.role)) return <SessionStatus error={error} onRetry={reload} />;

  return (
    <DashboardShell
      groups={navigationGroups}
      onLogout={handleLogout}
      userName={session.employee?.fullName || 'Karyawan'}
    >
      {children}
    </DashboardShell>
  );
}
