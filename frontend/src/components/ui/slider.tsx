import * as React from 'react';
import { cn } from '@/lib/utils';

type SliderProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> & {
  value?: number;
  onValueChange?: (value: number) => void;
};

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ className, value = 0, onValueChange, ...props }, ref) => (
    <input
      ref={ref}
      type="range"
      value={value}
      onChange={(event) => onValueChange?.(event.currentTarget.valueAsNumber)}
      className={cn('w-full cursor-pointer accent-[var(--primary)] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50', className)}
      {...props}
    />
  )
);

Slider.displayName = 'Slider';