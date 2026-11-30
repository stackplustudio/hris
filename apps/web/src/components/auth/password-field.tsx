'use client';

import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Props = Omit<ComponentProps<'input'>, 'type'> & { id: string; label: string; help?: string };
export function PasswordField({ id, label, help, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const description = [help ? id + '-help' : '', props['aria-describedby']].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <div className="relative">
        <Input {...props} id={id} type={visible ? 'text' : 'password'} className="h-11 pr-12" aria-describedby={description} />
        <Button type="button" variant="ghost" size="icon-lg" className="absolute right-0 top-0 rounded-md" aria-label={(visible ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</Button>
      </div>
      {help && <p id={id + '-help'} className="text-xs text-brand-ink-muted">{help}</p>}
    </div>
  );
}
