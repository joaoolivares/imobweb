import * as React from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'default' | 'icon';

export function Button({ className, variant = 'primary', size = 'default', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={cn('inline-flex min-h-10 items-center justify-center rounded-md text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50', size === 'icon' ? 'size-10 p-0' : 'px-4', { 'bg-primary text-primary-foreground hover:opacity-90': variant === 'primary', 'bg-secondary text-secondary-foreground hover:bg-accent': variant === 'secondary', 'bg-transparent text-foreground hover:bg-muted': variant === 'ghost', 'bg-destructive text-destructive-foreground hover:opacity-90': variant === 'danger' }, className)} {...props} />;
}
