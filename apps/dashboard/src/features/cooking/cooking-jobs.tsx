'use client';

import { Hourglass } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { StateCard } from '@/components/ui/state-card';
import { addDays, riyadhToday } from '@/lib/date';
import { cn } from '@/lib/utils';

const KPIS = ['unassigned', 'meatPreparing', 'atKitchen', 'ready'] as const;
/** Today and the next three days, as the frame's day tabs. */
const DAYS = 4;

/** «الجمعة 13 نوفمبر» / «Friday 13 November»: a `YYYY-MM-DD` calendar day, no time zone involved. */
const dayLabel = (date: string, locale: string, weekdayOnly = false) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', ...(!weekdayOnly && { month: 'long' }), timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

/**
 * KIT-DSH-1: «مهام الطبخ» (253:97310; states 253:97631, 253:97704, 253:97780, 253:97857). Scaffold: the day tabs are
 * real; the counts, figures, notice and table show «قريبًا» until the kitchens contract is locked.
 */
export function CookingJobs() {
  const t = useTranslations('kitchens.cooking');
  const ts = useTranslations('state.soon');
  const locale = useLocale();
  const today = riyadhToday();
  const [day, setDay] = useState(today);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i));
  const label = (d: string, i: number) => (i === 0 ? t('today', { day: dayLabel(d, locale) }) : i === 1 ? t('tomorrow') : dayLabel(d, locale, true));

  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb')}
        title={t('title')}
        actions={
          <>
            <Button disabled>{t('assign')}</Button>
            <Button variant="secondary" disabled>{t('export')}</Button>
          </>
        }
      />
      <div role="tablist" aria-label={t('daysLabel')} className="flex flex-wrap gap-s8">
        {days.map((d, i) => (
          <button key={d} type="button" role="tab" aria-selected={d === day} onClick={() => setDay(d)}
            className={cn('flex h-10 items-center gap-s8 rounded-pill border px-s16 text-label-m', d === day ? 'border-brand bg-brand font-bold text-paper' : 'border-line bg-paper text-ink')}>
            {label(d, i)}
            {/* KIT-DSH-1: wire to the kitchens contract (the day's job count) */}
          </button>
        ))}
      </div>
      <div role="group" aria-label={t('kpi.label')} className="grid w-full grid-cols-1 gap-s16 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((k) => (
          <section key={k} aria-label={t(`kpi.${k}`)} className="flex min-w-0 flex-col gap-s8 rounded-md border border-line bg-paper p-s16">
            <h2 className="text-body-m text-ink-2">{t(`kpi.${k}`)}</h2>
            {/* KIT-DSH-1: wire to the kitchens contract (the day's count per status) */}
            <p className="text-h1 text-muted">—</p>
          </section>
        ))}
      </div>
      {/* KIT-DSH-1: wire to the kitchens contract (warning Notice `noKitchen` when jobs have no kitchen in their zone) */}
      <Notice tone="info" icon={Hourglass} text={ts('body')} />
      {/* KIT-DSH-1: wire to the kitchens contract (DataTable: cols, people, unassignedKitchen, statuses, actions) */}
      <StateCard kind="soon" title={ts('title')} body={ts('body')} />
    </>
  );
}
