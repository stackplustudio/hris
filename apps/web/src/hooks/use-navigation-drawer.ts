'use client';

import { useEffect, useRef } from 'react';

export function useNavigationDrawer(open: boolean, close: () => void) {
  const drawer = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const panel = drawer.current, background = content.current, returnTarget = trigger.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (background) background.inert = true;
    const controls = () => Array.from(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter(el => el.getClientRects().length > 0);
    controls()[0]?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key !== 'Tab') return;
      const items = controls(), first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const resize = () => { if (window.matchMedia('(min-width: 1024px)').matches) close(); };
    document.addEventListener('keydown', keyboard);
    window.addEventListener('resize', resize);
    return () => {
      document.body.style.overflow = previousOverflow;
      if (background) background.inert = false;
      document.removeEventListener('keydown', keyboard);
      window.removeEventListener('resize', resize);
      returnTarget?.focus();
    };
  }, [open, close]);
  return { drawer, trigger, content };
}
