'use client';

import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { BackButton } from '@/components/shell/back-button';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { Link } from '@/i18n/navigation';
import { fmt, shiftDay, utc } from '@/lib/calendar';
import { downloadCsv } from '@/lib/csv';
import { riyadhToday, slotTime } from '@/lib/date';
import { fetchAllPages } from '@/lib/load-all';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { VISITS_NOT_ENABLED, VISITS_URL, VisitsTabs, phoneText } from './parts';
import type { Calendar, Page, VisitBooking } from './types';
import { useVisitEvents } from './use-visit-events';
import { VisitsWeek, type WeekDay } from './visits-week';

type State = WeekDay[] | 'loading' | 'error' | 'denied' | 'soon' | 'off';
/** The list shows the week's visits; cancelled ones stay on their detail only, as the frame's cards. */
const SHOWN = 'booked,checked_in,completed,no_show';

/** The Saturday that starts the week of `date` (weeks run Saturday → Friday, lib/calendar). */
export const weekStart = (date: string) => shiftDay(date, -((utc(date).getUTCDay() + 1) % 7));

/** «جدول الزيارات» (131:78708) with its states: the week's calendar and bookings, prev/next week, close or open a day. */
export function VisitsCalendar() {
  const t = useTranslations('visits');
  const ts = useTranslations('state');
  const locale = useLocale();
  const today = riyadhToday();
  const [from, setFrom] = useState(() => weekStart(today));
  const to = shiftDay(from, 6);
  const [days, setDays] = useState<State>('loading');
  const [selected, setSelected] = useState(today);
  const [asking, setAsking] = useState<WeekDay | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);
  const loud = useRef(false);

  /** `quiet` keeps what is shown while it re-reads (after an action, on the poll), and keeps it if the re-read fails. */
  const load = useCallback(async (quiet = false) => {
    // A quiet re-read never replaces a full load in flight (it could fail quietly and leave the skeleton up).
    if (quiet && loud.current) return;
    const req = ++latest.current;
    loud.current = !quiet;
    if (!quiet) setDays('loading');
    try {
      const range = new URLSearchParams({ from, to });
      const [cal, list] = await Promise.all([
        panelFetch<Calendar>('vendor', `/api/vendor/visits/calendar?${range}`),
        fetchAllPages<VisitBooking>(`/api/vendor/visits?${range}&status=${SHOWN}`, (url) => panelFetch<Page<VisitBooking>>('vendor', url)),
      ]);
      if (req !== latest.current) return;
      setDays(cal.days.map((d) => ({ ...d, list: list.filter((b) => b.date === d.date) })));
    } catch (e) {
      if (req !== latest.current || quiet) return;
      setDays(e instanceof ApiError && e.code === VISITS_NOT_ENABLED ? 'off' : failedState(e));
    } finally {
      if (req === latest.current) loud.current = false;
    }
  }, [from, to]);
  useEffect(() => void load(), [load]);
  // `visit.booked`/`visit.cancelled` through the session's relayed stream (visits.md §6); the poll covers a stream that is down.
  useVisitEvents(() => void load(true));

  const dayName = (date: string) => fmt(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(utc(date));
  const goWeek = (n: number) => {
    const next = shiftDay(from, 7 * n);
    setFrom(next);
    setSelected(next <= today && today <= shiftDay(next, 6) ? today : next);
  };

  /** Close (PUT a closed date override) or open (DELETE it) a day; the bookings stay either way (D4). */
  async function setClosed(day: WeekDay, closed: boolean) {
    setBusy(true);
    try {
      const url = `/api/vendor/visits/overrides/dates/${day.date}`;
      await panelFetch('vendor', url, closed ? { method: 'PUT', body: JSON.stringify({ closed: true, slots: [] }) } : { method: 'DELETE' });
      toast('success', t(closed ? 'week.closedDone' : 'week.openedDone', { day: dayName(day.date) }));
      setAsking(null);
      await load(true);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === 'VALIDATION_FAILED' ? t('slots.errors.date') : (e instanceof ApiError && e.serverMessage) || t('failed'));
      if (code === VISITS_NOT_ENABLED) setDays('off');
    } finally {
      setBusy(false);
    }
  }

  const week = typeof days === 'object' ? days : null;
  const exportCsv = () =>
    downloadCsv(`jazla-visits-${from}.csv`, [
      [t('csv.date'), t('csv.time'), t('csv.customer'), t('csv.phone'), t('csv.visitors'), t('csv.status')],
      ...(week ?? []).flatMap((d) => d.list).map((b) => [b.date, `${slotTime(b.start, locale)} – ${slotTime(b.end, locale)}`, b.customer.name ?? t('customer'), phoneText(b.customer.phone), b.visitors, t(`status.${b.status}`)]),
    ]);
  const empty = !!week && week.every((d) => d.list.length === 0);

  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb')}
        title={t('title')}
        actions={
          <>
            <Link href={`${VISITS_URL}/slots`} className={buttonVariants()}>{t('openSlots')}</Link>
            <Button variant="secondary" disabled={!week || empty} onClick={exportCsv}>{t('export')}</Button>
          </>
        }
      />
      <VisitsTabs current="calendar" />
      {days !== 'off' && days !== 'denied' && days !== 'soon' && (
        <div className="flex w-full flex-wrap items-center gap-s8">
          <Button variant="secondary" size="S" aria-label={t('week.prev')} onClick={() => goWeek(-1)}>
            <CaretRight size={16} aria-hidden className="ltr:rotate-180" />
          </Button>
          <Button variant="secondary" size="S" aria-label={t('week.next')} onClick={() => goWeek(1)}>
            <CaretLeft size={16} aria-hidden className="ltr:rotate-180" />
          </Button>
          <p className="text-label-l text-ink">{t('week.range', { from: dayName(from), to: dayName(to) })}</p>
        </div>
      )}
      {days === 'loading' && (
        <div role="status" aria-label={ts('loading')} className="flex w-full items-start gap-s20 max-lg:flex-col">
          <div className="flex min-w-0 flex-1 gap-s8 overflow-hidden">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[400px] w-[140px] shrink-0" />)}</div>
          <Skeleton className="h-[280px] w-[556px] shrink-0 max-lg:w-full" />
        </div>
      )}
      {days === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {days === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="vendor" />} />}
      {days === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {days === 'off' && <StateCard kind="denied" title={t('off.title')} body={t('off.body')} action={<Link href={`${VISITS_URL}/settings`} className={buttonVariants({ variant: 'secondary' })}>{t('off.action')}</Link>} />}
      {/* An empty week keeps its columns, so its days can still be closed (review of #168). */}
      {empty && <Notice tone="sand" role="status" text={`${t('empty.title')}. ${t('empty.body')}`} />}
      {week && (
        <VisitsWeek days={week} selected={selected} onSelect={setSelected} canChange={(d) => d >= today} onCloseDay={setAsking} busy={busy} onOpenDay={(d) => void setClosed(d, false)} />
      )}
      {asking && (
        <ConfirmDialog
          open
          destructive
          onOpenChange={(o) => !o && !busy && setAsking(null)}
          title={t('week.ask.title', { day: dayName(asking.date) })}
          body={asking.bookings > 0 ? t('week.ask.bodyKept', { n: asking.bookings }) : t('week.ask.body')}
          confirmLabel={t('week.ask.confirm')}
          loading={busy}
          onConfirm={() => void setClosed(asking, true)}
        />
      )}
    </>
  );
}
