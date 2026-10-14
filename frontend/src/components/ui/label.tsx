import * as React from 'react';
import { cn } from '@/lib/utils';

export function Label({ className, htmlFor, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('mb-2 text-sm font-medium text-foreground', className)}
      htmlFor={htmlFor}
      {...props}
    >
      {props.children}
    </label>
  );
}
Label.displayName = 'Label';