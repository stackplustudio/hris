'use client';

import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const router = useRouter();

  const handleLogout = () => {
    Cookies.remove('token');
    Cookies.remove('refresh_token');
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-brand-surface-secondary p-6 md:p-8">
      <div className="max-w-4xl mx-auto flex justify-between items-center mb-8">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">Secure Dashboard</h1>
          <p className="text-brand-ink-light text-sm mt-1">Sistem otorisasi dan modul operasional</p>
        </div>
        <Button
          onClick={handleLogout}
          variant="destructive"
          className="active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-primary disabled:opacity-50"
        >
          Logout
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        <div className="p-6 bg-brand-surface rounded-xl shadow-xs border border-brand-line flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-brand-ink-dark mb-1">Manajemen User (CRUD)</h2>
            <p className="text-brand-ink-light text-sm mb-6">Kelola blueprint tabel dan integrasi API pengguna NestJS.</p>
          </div>
          <Link href="/dashboard/users" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-lg active:scale-[0.98]">
            <Button className="w-full disabled:opacity-50">Buka Modul User</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
