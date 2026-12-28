'use client';

import { CalendarCheck } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fmt, utc } from '@/lib/calendar';
import { timeOf } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { TmpDay } from './contract.tmp';

/** «جدول الزيارات» (131:78708): the week's days as columns on the start side, the chosen day's bookings on the end side. */
export function VisitsWeek({ days, selected, onSelect, onCloseDay }: { days: TmpDay[]; selected: string; onSelect: (date: string) => void; onCloseDay: (date: string) => void }) {
  const t = useTranslations('visits.week');
  const locale = useLocale();
  const day = days.find((d) => d.date === selected) ?? days[0]!;
  const head = (date: string) => fmt(locale, { weekday: 'long', day: 'numeric' }).format(utc(date));

  return (
    <div className="flex w-full items-start gap-s20 max-lg:flex-col">
      <div role="tablist" aria-label={t('days')} className="flex min-w-0 flex-1 gap-s8 overflow-x-auto">
        {days.map((d) => (
          <button
            key={d.date}
            type="button"
            role="tab"
            aria-selected={d.date === day.date}
            onClick={() => onSelect(d.date)}
            className={cn('flex min-h-[400px] w-[140px] shrink-0 flex-col gap-s8 rounded-md border bg-paper p-s8 text-start', d.date === day.date ? 'border-2 border-brand' : 'border-line')}
          >
            <span className="truncate text-center text-label-m text-ink">{head(d.date)}</span>
            {d.closed ? (
              <Badge type="danger">{t('closed')}</Badge>
            ) : (
              d.bookings.map((b) => (
                <span key={b.id} className="flex flex-col rounded-sm bg-sand px-s8 py-s8 text-body-s text-ink">
                  <span className="text-label-m">{timeOf(b.startsAt, locale)}</span>
                  <span className="text-ink-2">{t('who', { name: b.customerName, n: b.visitors })}</span>
                </span>
              ))
            )}
          </button>
        ))}
      </div>

      <section aria-labelledby="visits-day" className="flex w-[556px] shrink-0 flex-col gap-s16 rounded-md border border-line bg-paper p-s24 max-lg:w-full">
        <h2 id="visits-day" className="text-h3 text-ink">{t('dayTitle', { day: fmt(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(utc(day.date)) })}</h2>
        {day.bookings.length === 0 ? (
          <p className="text-body-m text-ink-2">{day.closed ? t('dayClosed') : t('dayEmpty')}</p>
        ) : (
          <ul className="flex flex-col gap-s12">
            {day.bookings.map((b) => (
              <li key={b.id} className="flex items-center gap-s12 rounded-md border border-line p-s16">
                <CalendarCheck size={20} aria-hidden className="shrink-0 text-ink-2" />
                <div className="flex min-w-0 flex-col">
                  <span className="text-label-l text-ink">{t('line', { time: timeOf(b.startsAt, locale), name: b.customerName })}</span>
                  <span className="text-body-m text-ink-2" dir="auto">{t('visitors', { n: b.visitors })} · <bdi dir="ltr">{b.customerPhone}</bdi></span>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!day.closed && (
          <Button variant="secondary" className="w-full" onClick={() => onCloseDay(day.date)}>
            {t('closeDay')}
          </Button>
        )}
      </section>
    </div>
  );
}
