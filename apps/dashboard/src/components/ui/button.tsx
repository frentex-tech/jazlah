import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Spinner } from './spinner';

// Figma DS «Button» (16:215): variant × state (default, pressed = :active, disabled, loading) × size L/S.
const variants = cva(
  'inline-flex shrink-0 items-center justify-center gap-s8 whitespace-nowrap border border-transparent transition-colors disabled:pointer-events-none',
  {
    variants: {
      // The disabled colours skip a loading button: it is disabled too (#908) but keeps its variant's look.
      variant: {
        primary: 'bg-ember text-paper active:bg-ember-2 [&:disabled:not([aria-busy])]:bg-sand [&:disabled:not([aria-busy])]:text-muted-soft',
        secondary: 'border-ember bg-paper text-ember active:bg-sand [&:disabled:not([aria-busy])]:border-line [&:disabled:not([aria-busy])]:text-muted-soft',
        ghost: 'text-ember active:bg-sand [&:disabled:not([aria-busy])]:text-muted-soft',
        danger: 'bg-danger text-paper active:bg-danger-pressed [&:disabled:not([aria-busy])]:bg-sand [&:disabled:not([aria-busy])]:text-muted-soft',
      },
      size: {
        L: 'h-[52px] rounded-md px-s24 text-h3',
        S: 'h-9 rounded-sm px-s16 text-label-m',
      },
    },
    defaultVariants: { variant: 'primary', size: 'L' },
  },
);
/** The classes merged (twMerge): without it, links styled as buttons kept `border-transparent` over the variant's border. */
export const buttonVariants = (p?: VariantProps<typeof variants>) => cn(variants(p));

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { loading?: boolean };

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { className, variant, size, loading, disabled, children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), loading && 'pointer-events-none', className)}
      // Loading is disabled: a second click, or Enter's implicit submit, cannot send the write again (#908).
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
});
