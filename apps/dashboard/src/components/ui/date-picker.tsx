'use client';

import { CalendarBlank, CaretLeft } from '@phosphor-icons/react';
import * as Dialog from '@radix-ui/react-dialog';
import { useLocale, useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';
import { fmt, monthCells, shiftDay, shiftMonth, utc, weekdays } from '@/lib/calendar';
import { cn } from '@/lib/utils';
import { sheet } from './confirm-dialog';
import { fieldClass, TextInput } from './form-field';

const long = (date: string, locale: string) => fmt(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(utc(date));

type Props = {
  id?: string;
  /** 'YYYY-MM-DD', or '' for none. */
  value: string;
  onChange: (date: string) => void;
  /** Earliest day that can be picked, 'YYYY-MM-DD'. */
  min?: string;
  /** Shown while there is no date. */
  placeholder?: string;
  /** The 52px form field look (fieldClass) instead of the 44px filter one. */
  field?: boolean;
  invalid?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
};

/**
 * One day on a month calendar (Arabic month and weekday names, weeks from Saturday as the closed-days calendar),
 * replacing `<input type="date">`. A centred dialog from 640px, a bottom sheet below. Arrow keys move by day and week
 * (mirrored in RTL), PageUp/PageDown by month.
 */
export function DatePicker({ id, value, onChange, min, placeholder, field, invalid, className, ...aria }: Props) {
  const t = useTranslations('datePicker');
  const locale = useLocale();
  const rtl = locale !== 'en';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(value || today);
  const grid = useRef<HTMLDivElement>(null);
  const month = focus.slice(0, 7);
  const blocked = (d: string) => !!min && d < min;

  useLayoutEffect(() => {
    if (!open) return;
    // Radix handles Escape in document capture. Close the picker before an enclosing dialog can handle it.
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    };
    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, [open]);

  function go(d: string) {
    setFocus(d);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-date="${d}"]`)?.focus());
  }
  function keys(e: React.KeyboardEvent) {
    const day = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    const months = { PageDown: 1, PageUp: -1 }[e.key];
    if (day === undefined && months === undefined) return;
    e.preventDefault();
    if (day !== undefined) go(shiftDay(focus, day));
    else {
      const m = shiftMonth(month, months!);
      const last = monthCells(m).at(-1)!;
      go(`${m}-${focus.slice(8)}` > last ? last : `${m}-${focus.slice(8)}`);
    }
  }
  const nav = 'flex size-11 items-center justify-center rounded-sm border border-line bg-paper text-ink transition-colors duration-150 hover:bg-sand';

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        if (o) setFocus(value || (min && min > today ? min : today));
        setOpen(o);
      }}
    >
      <Dialog.Trigger asChild>
        <button
          id={id}
          type="button"
          aria-haspopup="dialog"
          data-value={value}
          {...aria}
          className={cn(
            'relative flex items-center gap-s8 text-start outline-none',
            field
              ? fieldClass(invalid)
              : cn('h-11 w-[160px] rounded-sm border bg-paper px-s12 text-body-m focus:border-2 focus:border-ember focus:px-[11px]', value ? 'border-ink-2 text-ink' : 'border-line text-ink-2'),
            className,
          )}
        >
          <CalendarBlank size={18} aria-hidden className="shrink-0 text-ink-2" />
          <span className={cn('min-w-0 flex-1 truncate', !value && field && 'text-muted')}>{value ? fmt(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(utc(value)) : (placeholder ?? t('pick'))}</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim/55" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
          }}
          className={cn('fixed z-50 flex flex-col gap-s12 border border-line bg-paper p-s16 shadow-float sm:max-h-[90dvh] sm:w-[360px] sm:overflow-y-auto', sheet)}
        >
          <div className="flex items-center justify-between">
            <button type="button" aria-label={t('prev')} className={nav} onClick={() => setFocus(`${shiftMonth(month, -1)}-01`)}>
              <CaretLeft size={18} aria-hidden className="rtl:rotate-180" />
            </button>
            <Dialog.Title className="text-h3 text-ink" aria-live="polite">{fmt(locale, { month: 'long', year: 'numeric' }).format(utc(`${month}-01`))}</Dialog.Title>
            <button type="button" aria-label={t('next')} className={nav} onClick={() => setFocus(`${shiftMonth(month, 1)}-01`)}>
              <CaretLeft size={18} aria-hidden className="ltr:rotate-180" />
            </button>
          </div>
          <div ref={grid} role="grid" aria-label={aria['aria-label']} onKeyDown={keys} className="grid grid-cols-7 gap-y-s4">
            {/* Arabic short names are the full ones: one letter fits the 7 columns of a phone. */}
            {weekdays(locale, locale === 'en' ? 'short' : 'narrow').map((w, i) => (
              <span key={i} aria-hidden className="text-center text-caption text-ink-2">{w}</span>
            ))}
            {monthCells(month).map((d, i) =>
              !d ? (
                <span key={`e${i}`} />
              ) : (
                <button
                  key={d}
                  type="button"
                  data-date={d}
                  aria-label={long(d, locale)}
                  aria-pressed={d === value}
                  aria-current={d === today ? 'date' : undefined}
                  disabled={blocked(d)}
                  tabIndex={d === (focus.startsWith(month) ? focus : `${month}-01`) ? 0 : -1}
                  onClick={() => {
                    onChange(d);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex h-11 items-center justify-center rounded-sm text-label-m tabular-nums outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ember',
                    d === value ? 'bg-ember text-paper' : d === today ? 'border border-ember text-ink hover:bg-sand' : 'text-ink hover:bg-sand',
                    'disabled:pointer-events-none disabled:text-muted-soft',
                  )}
                >
                  {Number(d.slice(8))}
                </button>
              ),
            )}
          </div>
          <div className="flex justify-between gap-s8">
            <button type="button" className="h-11 px-s8 text-label-m text-ember disabled:text-muted-soft" disabled={blocked(today)} onClick={() => go(today)}>{t('today')}</button>
            {value && (
              <button
                type="button"
                className="h-11 px-s8 text-label-m text-ink-2"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
              >
                {t('clear')}
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** 'YYYY-MM-DDTHH:mm' (the old datetime-local text): a DatePicker for the day and a time field beside it. */
/** The default time of an end date picked without one: the whole day counts (a start keeps 00:00). */
export const END_OF_DAY = '23:59';

export function DateTimeInput({ id, value, onChange, invalid, timeLabel, defaultTime = '00:00', ...rest }: Omit<Props, 'onChange' | 'field' | 'min'> & { onChange: (v: string) => void; timeLabel: string; defaultTime?: string }) {
  const [date = '', time = ''] = value.split('T');
  const join = (d: string, tm: string) => onChange(d || tm ? `${d}T${tm}` : '');
  return (
    <div className="flex gap-s8">
      <DatePicker id={id} field invalid={invalid} value={date} onChange={(d) => join(d, time || (d ? defaultTime : ''))} className="min-w-0 flex-1 px-s12 focus:px-[11px]" {...rest} />
      <TextInput type="time" dir="ltr" aria-label={timeLabel} aria-describedby={rest['aria-describedby']} invalid={invalid} value={time} onChange={(e) => join(date, e.target.value)} className="w-[150px] shrink-0 px-s12 focus:px-[11px] rtl:text-end" />
    </div>
  );
}
