'use client';

import { CalendarCheck } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { RowLink } from '@/components/ui/row-link';
import { fmt, utc } from '@/lib/calendar';
import { slotTime } from '@/lib/date';
import { cn } from '@/lib/utils';
import { phoneText, VISITS_URL } from './parts';
import type { CalendarDay, VisitBooking } from './types';

export type WeekDay = CalendarDay & { list: VisitBooking[] };

/**
 * «جدول الزيارات» (131:78708): the week's days as columns on the start side, the chosen day's bookings on the end side.
 * `canChange` is false for a past day (a date override is today or later, visits.md §5.3).
 */
export function VisitsWeek({ days, selected, onSelect, canChange, busy, onCloseDay, onOpenDay }: {
  days: WeekDay[];
  selected: string;
  onSelect: (date: string) => void;
  canChange: (date: string) => boolean;
  busy: boolean;
  onCloseDay: (day: WeekDay) => void;
  onOpenDay: (day: WeekDay) => void;
}) {
  const t = useTranslations('visits');
  const locale = useLocale();
  const day = days.find((d) => d.date === selected) ?? days[0]!;
  const head = (date: string) => fmt(locale, { weekday: 'long', day: 'numeric' }).format(utc(date));
  const name = (b: VisitBooking) => b.customer.name ?? t('customer');
  // A strip wider than its box opens on the chosen day (today), not on the week's past days (QA P5U2-2).
  const chosen = useRef<HTMLButtonElement>(null);
  const week = days[0]?.date;
  useEffect(() => {
    const tab = chosen.current;
    const strip = tab?.parentElement;
    if (!tab || !strip) return;
    // Only the strip scrolls (scrollIntoView would move the page too): the chosen day to its start edge, either direction.
    const [t, s] = [tab.getBoundingClientRect(), strip.getBoundingClientRect()];
    strip.scrollBy({ left: getComputedStyle(strip).direction === 'rtl' ? t.right - s.right : t.left - s.left });
  }, [week]);

  return (
    <div className="flex w-full items-start gap-s20 max-lg:flex-col">
      <div role="tablist" aria-label={t('week.days')} className="flex min-w-0 flex-1 gap-s8 overflow-x-auto max-lg:w-full">
        {days.map((d) => (
          <button
            key={d.date}
            type="button"
            role="tab"
            ref={d.date === day.date ? chosen : undefined}
            aria-selected={d.date === day.date}
            aria-controls="visits-day"
            onClick={() => onSelect(d.date)}
            className={cn('flex min-h-[400px] w-[140px] shrink-0 flex-col gap-s8 rounded-md border bg-paper p-s8 text-start', d.date === day.date ? 'border-2 border-brand' : 'border-line')}
          >
            <span className="truncate text-center text-label-m text-ink">{head(d.date)}</span>
            {d.closed && <Badge type="danger" className="self-start">{t('week.closed')}</Badge>}
            {d.list.map((b) => (
              <span key={b.id} className="flex flex-col rounded-sm bg-sand px-s8 py-s8 text-body-s text-ink">
                <span className="flex justify-between gap-s4 text-label-m">{slotTime(b.start, locale)}<bdi dir="ltr" className="text-caption text-muted">{b.number}</bdi></span>
                <span className="text-ink-2 [overflow-wrap:anywhere]">{t('week.who', { name: name(b), n: b.visitors })}</span>
              </span>
            ))}
          </button>
        ))}
      </div>

      <section id="visits-day" role="tabpanel" aria-labelledby="visits-day-title" className="flex w-[556px] shrink-0 flex-col gap-s16 rounded-md border border-line bg-paper p-s24 max-lg:w-full max-md:p-s16">
        <h2 id="visits-day-title" className="text-h3 text-ink">{t('week.dayTitle', { day: fmt(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(utc(day.date)) })}</h2>
        {day.keptBookings > 0 && <Notice text={t('slots.dates.kept', { n: day.keptBookings })} />}
        {day.list.length === 0 ? (
          <p className="text-body-m text-ink-2">{day.closed ? t('week.dayClosed') : t('week.dayEmpty')}</p>
        ) : (
          <ul className="flex flex-col gap-s12">
            {day.list.map((b) => (
              <li key={b.id}>
                <RowLink href={`${VISITS_URL}/${b.id}`} className="flex items-center gap-s12 rounded-md border border-line p-s16 hover:border-ember/50 hover:bg-sand">
                  <CalendarCheck size={20} aria-hidden className="shrink-0 text-ink-2" />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-label-l text-ink [overflow-wrap:anywhere]">{t('week.line', { time: slotTime(b.start, locale), name: name(b) })} · <bdi dir="ltr" className="whitespace-nowrap">{b.number}</bdi></span>
                    <span className="text-body-m text-ink-2">
                      {t('week.visitors', { n: b.visitors })} {b.customer.phone && <> · <bdi dir="ltr">{phoneText(b.customer.phone)}</bdi></>}
                    </span>
                  </span>
                </RowLink>
              </li>
            ))}
          </ul>
        )}
        {canChange(day.date) && !day.closed && (
          <Button variant="secondary" className="w-full" onClick={() => onCloseDay(day)}>
            {t('week.closeDay')}
          </Button>
        )}
        {canChange(day.date) && day.closed && day.source === 'date' && (
          <Button variant="secondary" className="w-full" loading={busy} disabled={busy} onClick={() => onOpenDay(day)}>
            {t('week.openDay')}
          </Button>
        )}
      </section>
    </div>
  );
}
