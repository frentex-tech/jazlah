import { Check } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
  invalid,
  describedBy,
  hideLabel,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  /** Read out only (a matrix cell). */
  hideLabel?: boolean;
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 items-center text-body-m',
        hideLabel ? 'justify-center' : 'gap-s12',
        disabled ? 'cursor-not-allowed text-muted-soft' : 'cursor-pointer text-ink',
      )}
    >
      <span className="relative flex size-5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.checked)}
          className={cn(
            'peer size-5 appearance-none rounded-sm border-2 outline-none transition-colors duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2',
            'checked:border-ember checked:bg-ember hover:border-ember disabled:border-muted-soft disabled:bg-sand',
            invalid ? 'border-danger' : 'border-muted',
          )}
        />
        <Check
          size={14}
          weight="bold"
          aria-hidden
          className={cn('pointer-events-none absolute inset-[3px] hidden peer-checked:block', disabled ? 'text-muted-soft' : 'text-paper')}
        />
      </span>
      {hideLabel ? <span className="sr-only">{label}</span> : label}
    </label>
  );
}
