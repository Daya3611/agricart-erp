import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-[#176638] shadow-2xs',
        dark: 'bg-[#252923] text-white hover:bg-[#176638] dark:bg-card dark:text-card-foreground dark:border dark:border-border shadow-2xs',
        destructive: 'bg-[#DC5252] text-white hover:bg-[#b93838] shadow-2xs',
        outline: 'border border-border bg-card text-foreground hover:bg-muted hover:border-primary/40 shadow-2xs',
        secondary: 'bg-[#E8F5EC] text-[#176638] hover:bg-[#d5edd9] border border-[#CDE7D4] dark:bg-[#183323] dark:text-[#4ade80] dark:border-[#1F3D2A]',
        ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 rounded-lg',
        sm: 'h-8 px-3 text-xs rounded-lg',
        lg: 'h-10 px-5 text-sm rounded-lg',
        icon: 'h-9 w-9 p-0 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
