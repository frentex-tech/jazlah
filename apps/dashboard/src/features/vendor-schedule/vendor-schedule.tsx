'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { panelFetch } from '@/lib/panel-fetch';
import { dayStatus, ordersOf } from './schema';
import type { Schedule, ScheduleDay } from './types';

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
const BADGE: Record<ReturnType<typeof dayStatus>, BadgeType> = { open: 'success', full: 'warning', closed: 'neutral', platform: 'neutral' };
const URL = '/api/vendor/schedule';

/**
 * The days the store works, set by the store itself: its week and orders a day (saved together), and each day of the
 * booking horizon opened or closed at once. The website and the app offer customers exactly these days.
 */
export function VendorSchedule() {
  const t = useTranslations('schedule');
  const locale = useLocale();
  const [data, setData] = useState<Schedule | 'loading' | 'error'>('loading');
  const [closed, setClosed] = useState<number[]>([]);
  const [orders, setOrders] = useState('');
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  /** The day being saved, and the booked day whose closing waits for a yes. */
  const [busy, setBusy] = useState<string | null>(null);
  const [asking, setAsking] = useState<ScheduleDay | null>(null);

  const load = useCallback(async () => {
    setData('loading');
    try {
      const s = await panelFetch<Schedule>('vendor', URL);
      setData(s);
      setClosed(s.closedWeekdays);
      setOrders(s.ordersPerDay === null ? '' : String(s.ordersPerDay));
    } catch {
      setData('error');
    }
  }, []);
  useEffect(() => void load(), [load]);

  if (data === 'loading') {
    return (
      <div role="status" aria-label={t('loading')} className="flex w-full flex-col gap-s24">
        <Skeleton className="h-[280px]" />
        <Skeleton className="h-[480px]" />
      </div>
    );
  }
  if (data === 'error') return <StateCard kind="error" className="h-[374px]" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{t('error.action')}</Button>} />;

  const max = data.maxOrdersPerDay;
  // 2026-11-01 is a Sunday.
  const weekday = (n: number) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 10, 1 + n)));
  const dateText = (d: string) => new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

  async function saveWeek() {
    const ordersPerDay = ordersOf(orders, max);
    if (ordersPerDay === undefined) return setError(true);
    setSaving(true);
    try {
      setData(await panelFetch<Schedule>('vendor', URL, { method: 'PUT', body: JSON.stringify({ closedWeekdays: closed, ordersPerDay }) }));
      toast('success', t('week.saved'));
    } catch (e) {
      if (fieldErrors(e)?.ordersPerDay) setError(true);
      else toast('error', t('failed'));
    } finally {
      setSaving(false);
    }
  }

  async function setDay(d: ScheduleDay, isOpen: boolean) {
    setBusy(d.date);
    try {
      setData(await panelFetch<Schedule>('vendor', `${URL}/days/${d.date}`, { method: 'PUT', body: JSON.stringify({ isOpen }) }));
      toast('success', t(isOpen ? 'days.opened' : 'days.closed', { date: dateText(d.date) }));
    } catch {
      toast('error', t('failed'));
    } finally {
      setBusy(null);
      setAsking(null);
    }
  }

  return (
    <>
      <FormSection title={t('week.title')} body={t('week.body')} invalid={error}>
        <div role="group" aria-label={t('week.title')} className="grid grid-cols-2 gap-x-s16 sm:grid-cols-3 md:grid-cols-4 [&>label]:gap-s8 [&>label]:border-b [&>label]:border-line [&>label]:py-s8 [&>label]:h-auto">
          {WEEKDAYS.map((n) => (
            <Switch key={n} label={weekday(n)} checked={!closed.includes(n)} onChange={(on) => setClosed((c) => (on ? c.filter((x) => x !== n) : [...c, n]))} />
          ))}
        </div>
        {closed.length === 7 && <p role="status" className="rounded-sm bg-warning-bg px-s16 py-s12 text-body-m text-ink">{t('week.none')}</p>}
        <div className="max-w-[342px] max-md:max-w-none">
          <InputField
            label={t('week.orders')}
            hint={t('week.ordersHint', { max })}
            error={error ? t('week.ordersError', { max }) : undefined}
            inputMode="numeric"
            value={orders}
            onChange={(e) => {
              setOrders(e.target.value);
              setError(false);
            }}
          />
        </div>
        <Button className="self-start max-sm:w-full" loading={saving} onClick={() => void saveWeek()}>{t('week.save')}</Button>
      </FormSection>

      <FormSection title={t('days.title')} body={t('days.body')}>
        {Array.from({ length: Math.ceil(data.days.length / 7) }, (_, index) => {
          const week = data.days.slice(index * 7, index * 7 + 7);
          return (
            <section key={week[0]!.date} className="flex flex-col gap-s8">
              <h3 className="border-b border-line pb-s8 text-label-l text-ink">
                {dateText(week[0]!.date)} – {dateText(week[week.length - 1]!.date)}
              </h3>
              <ul className="grid gap-x-s24 tabular-nums md:grid-cols-2">
                {week.map((d) => {
                  const status = dayStatus(d);
                  return (
                    <li key={d.date} className="flex items-center gap-s8 border-b border-line py-s8">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-label-l text-ink">{dateText(d.date)}</span>
                        <span className="text-body-m text-ink-2">
                          {t('days.booked', { n: d.ordersBooked, limit: d.ordersLimit })}
                          {d.isException && ` · ${t('days.exception')}`}
                        </span>
                      </div>
                      <Badge type={BADGE[status]}>{t(`days.status.${status}`)}</Badge>
                      <Switch
                        hideLabel
                        label={t('days.switch', { date: dateText(d.date) })}
                        checked={d.isOpen && status !== 'platform'}
                        disabled={busy !== null || status === 'platform'}
                        onChange={(on) => (!on && d.ordersBooked > 0 ? setAsking(d) : void setDay(d, on))}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </FormSection>

      {asking && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && busy === null && setAsking(null)}
          title={t('days.ask.title', { date: dateText(asking.date) })}
          body={t('days.ask.body', { n: asking.ordersBooked })}
          confirmLabel={t('days.ask.confirm')}
          loading={busy !== null}
          onConfirm={() => void setDay(asking, false)}
        />
      )}
    </>
  );
}
