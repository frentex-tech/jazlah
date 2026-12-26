import { useId } from 'react';
import { cn } from '@/lib/utils';

// `hideLabel`: the label is read out only (a table's availability toggle).
export function Switch({
  label,
  checked,
  onChange,
  disabled,
  hideLabel,
  describedBy,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  hideLabel?: boolean | 'mobile';
  describedBy?: string;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn('flex h-11 items-center gap-s12', disabled ? 'cursor-not-allowed text-muted-soft' : 'cursor-pointer text-ink')}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'flex h-7 w-12 shrink-0 items-center rounded-pill border px-[3px] transition-colors duration-150 motion-reduce:transition-none',
          checked ? 'justify-end border-ember bg-ember hover:bg-ember-2' : 'justify-start border-muted bg-sand hover:border-ink-2',
          disabled && 'border-muted-soft bg-sand hover:border-muted-soft',
        )}
      >
        <span className={cn('size-[22px] rounded-pill', disabled ? 'bg-muted-soft' : checked ? 'bg-paper' : 'bg-muted')} />
      </button>
      {/* 'mobile': read out only below 640px (the top bar's pause switch). */}
      <span className={hideLabel === true ? 'sr-only' : cn('text-body-m', hideLabel && 'max-sm:sr-only')}>{label}</span>
    </label>
  );
}
