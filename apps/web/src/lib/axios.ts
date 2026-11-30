import axios from 'axios';
import type { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import type { PageMeta } from '@cahyodev/database';
import { getErrorMessage } from './error-messages';

export const api = axios.create({
  baseURL: typeof window === 'undefined' ? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001' : '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});
let refreshRequest: Promise<void> | null = null;
type RetryConfig = InternalAxiosRequestConfig & { sessionRetried?: boolean };

api.interceptors.response.use(
  response => {
    const body: unknown = response.data;
    if (body && typeof body === 'object' && 'data' in body) response.data = body.data;
    return response;
  },
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error);
    const config = error.config as RetryConfig | undefined;
    const excluded = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/reset-password', '/auth/logout'];
    if (error.response?.status === 401 && config && !config.sessionRetried && !excluded.includes(config.url ?? '')) {
      config.sessionRetried = true;
      try {
        refreshRequest ??= api.post('/auth/refresh', {}).then(() => undefined).finally(() => { refreshRequest = null; });
        await refreshRequest;
        return await api.request(config);
      } catch (refreshError) {
        if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401 && typeof window !== 'undefined') {
          window.dispatchEvent(new Event('hris:session-expired'));
        }
        return Promise.reject(error);
      }
    }
    if (error.response) {
      const body = error.response.data as { code?: string } | undefined;
      error.response.data = { code: body?.code ?? 'HTTP_' + error.response.status, message: getErrorMessage(error) };
    }
    return Promise.reject(error);
  },
);

export async function getAllPages<T>(url: string, params: AxiosRequestConfig['params'] = {}, signal?: AbortSignal): Promise<T[]> {
  const rows: T[] = [];
  let expectedTotal: number | undefined;
  for (let page = 1; page <= 100; page++) {
    const response = await api.get<T[]>(url, { params: { ...params, page, limit: 100 }, signal });
    const raw: unknown = JSON.parse(String(response.headers['x-pagination'] ?? 'null'));
    if (!raw || typeof raw !== 'object' || !('total' in raw) || !('totalPages' in raw) ||
      !Array.isArray(response.data)) throw new Error('Metadata ekspor tidak valid.');
    const meta = raw as PageMeta;
    if (!Number.isSafeInteger(meta.total) || meta.total < 0 || !Number.isSafeInteger(meta.totalPages) || meta.totalPages < 0) throw new Error('Metadata halaman tidak valid.');
    expectedTotal ??= meta.total;
    if (meta.total !== expectedTotal) throw new Error('Data berubah selama ekspor. Ulangi ekspor.');
    rows.push(...response.data);
    if (page >= meta.totalPages) {
      if (rows.length !== expectedTotal) throw new Error('Data berubah selama pemuatan. Muat ulang halaman.');
      return rows;
    }
  }
  throw new Error('Laporan melebihi batas ekspor browser.');
}
