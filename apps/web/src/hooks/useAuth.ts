'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import axios from 'axios';
import type { SessionProfile } from '@cahyodev/database';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-messages';
import { clearLegacySession } from '@/lib/session';

export const SessionContext = createContext<ReturnType<typeof useSessionRequest> | null>(null);
export function useAuth() {
  const shared = useContext(SessionContext);
  const local = useSessionRequest(!shared);
  return shared ?? local;
}
function useSessionRequest(enabled: boolean) {
  const [session, setSession] = useState<SessionProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled) return;
    const expired = () => { setSession(null); router.replace('/login'); };
    window.addEventListener('hris:session-expired', expired);
    return () => window.removeEventListener('hris:session-expired', expired);
  }, [enabled, router]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    clearLegacySession();
    const load = async () => {
      setLoading(true);
      setError(null);
      setSession(null);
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
        if (!controller.signal.aborted) { setLoading(false); setLoadedPath(pathname); }
      }
    };
    void load();
    return () => controller.abort();
  }, [enabled, router, pathname, revision]);

  return { session, loading: loading || loadedPath !== pathname, error, reload: () => setRevision(value => value + 1) };
}
