import { Button } from '@/components/ui/button';

type Props = { error: string | null; onRetry: () => void };
export function SessionStatus({ error, onRetry }: Props) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-background p-6 text-brand-ink-dark">
      <section className="w-full max-w-md space-y-4" aria-live="polite">
        {error ? <>
          <h1 className="text-2xl font-semibold">Sesi gagal dimuat</h1>
          <p role="alert" className="text-sm text-brand-ink">{error}</p>
          <Button className="min-h-11" onClick={onRetry}>Muat ulang sesi</Button>
        </> : <p role="status" className="text-sm">Memeriksa sesi Anda...</p>}
      </section>
    </main>
  );
}
