import * as React from 'react';
import { cn } from '@/lib/utils';

export function ListItem({ className, ...props }: React.LiHTMLAttributes<HTMLLIElement>) {
  return <li className={cn('flex items-start', className)} {...props} />;
}