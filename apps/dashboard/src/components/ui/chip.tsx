import { cn } from '@/lib/utils';

export function Chip({
  selected,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={props.role === 'radio' || props.role === 'tab' ? undefined : selected}
      className={cn(
        'flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-sm border px-s16 text-label-m transition-colors duration-150 motion-reduce:transition-none',
        'disabled:pointer-events-none disabled:border-sand disabled:bg-sand disabled:text-muted-soft',
        selected
          ? 'border-brand bg-brand text-paper hover:bg-brand-2'
          : 'border-line bg-paper text-ink hover:border-ember/50 hover:bg-sand',
        className,
      )}
      {...props}
    />
  );
}
