import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

const SwitchRoot = SwitchPrimitive.Root;
const SwitchThumb = SwitchPrimitive.Thumb;

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchRoot>,
  React.ComponentPropsWithoutRef<typeof SwitchRoot>
>(({ className, ...props }, ref) => (
  <SwitchRoot ref={ref} className={cn('h-4 w-8 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary', className)}
    {...props}
  >
    <SwitchThumb className={cn('block h-3 w-3 rounded-full bg-white ring-0 transition-transform translate-x-0 data-[state=checked]:translate-x-4')} />
  </SwitchRoot>
));
Switch.displayName = SwitchRoot.displayName;

export { SwitchRoot as Switch, SwitchThumb as SwitchThumb, Slot };
export default Switch;