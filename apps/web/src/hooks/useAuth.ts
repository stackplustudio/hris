'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import axios from 'axios';
import type { SessionProfile } from '@cahyodev/database';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-messages';
import { clearLegacySession } from '@/lib/session';

export function useAuth() {
  const [session, setSession] = useState<SessionProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const controller = new AbortController();
    clearLegacySession();
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get<SessionProfile>('/auth/profile', { signal: controller.signal });
        if (controller.signal.aborted) return;
        setSession(response.data);
        if (response.data.mustChangePassword && pathname !== '/change-password') router.replace('/change-password');
      } catch (failure: unknown) {
        if (controller.signal.aborted || axios.isCancel(failure)) return;
        setSession(null);
        if (axios.isAxiosError(failure) && failure.response?.status === 401) router.replace('/login');
        else setError(getErrorMessage(failure, 'Sesi gagal dimuat. Silakan coba lagi.'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [router, pathname, revision]);

  return { session, loading, error, reload: () => setRevision(value => value + 1) };
}
