import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Spinner } from './spinner';

const variants = cva(
  'inline-flex shrink-0 items-center justify-center gap-s8 whitespace-nowrap border border-transparent transition-colors duration-150 motion-reduce:transition-none disabled:pointer-events-none',
  {
    variants: {
      // The disabled colours skip a loading button: it is disabled too (#908) but keeps its variant's look.
      variant: {
        primary:
          'bg-ember text-paper hover:bg-ember-2 active:bg-brand-2 [&:disabled:not([aria-busy])]:bg-sand [&:disabled:not([aria-busy])]:text-muted-soft',
        secondary:
          'border-line bg-paper text-ink hover:border-ember/50 hover:bg-sand active:bg-sand [&:disabled:not([aria-busy])]:border-line [&:disabled:not([aria-busy])]:bg-paper [&:disabled:not([aria-busy])]:text-muted-soft',
        ghost:
          'text-ink-2 hover:bg-sand hover:text-ink active:bg-sand [&:disabled:not([aria-busy])]:text-muted-soft',
        dangerOutline:
          'border-danger bg-paper text-danger hover:bg-danger-bg active:bg-danger-bg [&:disabled:not([aria-busy])]:border-line [&:disabled:not([aria-busy])]:text-muted-soft',
        danger:
          'bg-danger text-paper hover:bg-danger-pressed active:bg-danger-pressed [&:disabled:not([aria-busy])]:bg-sand [&:disabled:not([aria-busy])]:text-muted-soft',
      },
      size: {
        L: 'h-11 rounded-md px-s20 text-label-m',
        S: 'h-9 rounded-sm px-s12 text-label-m',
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
