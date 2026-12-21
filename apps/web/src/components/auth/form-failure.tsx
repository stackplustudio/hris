'use client';

import { useEffect, useRef } from 'react';

export function FormFailure({ id, message }: { id: string; message: string | null }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (message) ref.current?.focus(); }, [message]);
  if (!message) return null;
  return <p id={id} role="alert" tabIndex={-1} ref={ref} className="rounded-md border border-danger bg-danger-soft p-3 text-sm text-danger-dark">{message}</p>;
}
