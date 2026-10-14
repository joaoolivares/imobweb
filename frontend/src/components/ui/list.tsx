import * as React from 'react';
import { cn } from '@/lib/utils';

export function List({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) {
  return <ul className={cn('space-y-3', className)} {...props} />;
}