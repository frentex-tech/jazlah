'use client';

import { ArrowDown, ArrowUp } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { useFeatures } from '@/features/flags/context';
import { useOrderEvents } from '@/features/orders/use-order-events';
import { Link } from '@/i18n/navigation';
import { fmt, utc } from '@/lib/calendar';
import { sar } from '@/lib/money';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { RANGES, type AdminOverview, type Overview as Data, type Range } from './types';

const card = 'flex flex-col gap-s16 rounded-md border border-line bg-paper p-s20';
const pct = (n: number) => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(Math.abs(n))}%`;
/** A live order hint refetches the figures, at most once in this window. */
const REFRESH_MS = 3_000;

/**
 * The home screen of a panel (ADM-DSH-1, Figma «نظرة عامة» 135:46622): today's KPI cards against yesterday, orders per
 * day, today's orders by status and, for the admin, the top stores and «تحتاج انتباهك». The vendor's home has no frame:
 * the same figures, scoped to the store by its token. Order events (#363) refetch it.
 */
export function Overview({ panel }: { panel: 'admin' | 'vendor' }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const [range, setRange] = useState<Range>('7d');
  const [data, setData] = useState<Data | 'loading' | 'error' | 'denied'>('loading');
  const latest = useRef(0);

  const load = useCallback(
    async (quiet = false) => {
      const req = ++latest.current;
      if (!quiet) setData('loading');
      try {
        const d = await panelFetch<Data>(panel, `/api/${panel}/dashboard/overview?range=${range}`);
        if (req === latest.current) setData(d);
      } catch (e) {
        // A quiet refresh that fails keeps the figures on screen.
        if (req === latest.current && !quiet) setData(failedState(e) === 'denied' ? 'denied' : 'error');
      }
    },
    [panel, range],
  );
  useEffect(() => void load(), [load]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useOrderEvents(panel, () => {
    if (!timer.current) timer.current = setTimeout(() => ((timer.current = undefined), void load(true)), REFRESH_MS);
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const ready = typeof data === 'object' ? data : null;
  return (
    <>
      <PageHeader
        breadcrumb={t(`${panel}.breadcrumb`)}
        title={t(`${panel}.title`)}
        actions={
          <>
            <Button disabled={!ready} onClick={() => ready && download(ready, t)}>{t('export')}</Button>
            <Select aria-label={t('range')} value={range} onChange={(e) => setRange(e.target.value as Range)} className="h-[52px] w-[140px] text-h3">
              {RANGES.map((r) => <option key={r} value={r}>{t('lastDays', { n: Number(r.slice(0, -1)) })}</option>)}
            </Select>
          </>
        }
      />
      {data === 'denied' ? (
        <StateCard kind="denied" title={t('denied.title')} body={t('denied.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{t('error.action')}</Button>} />
      ) : (
        <div className="flex flex-col gap-s24" aria-busy={!ready}>
          <div className="grid grid-cols-1 gap-s16 sm:grid-cols-2 md:gap-s24 xl:grid-cols-4">
            <Kpi label={t('kpi.orders')} value={ready && String(ready.orders.today)} change={ready?.orders.changePercent} />
            <Kpi label={t('kpi.revenue')} value={ready && (ready.revenue.todayHalalas === null ? '—' : sar(ready.revenue.todayHalalas, locale))} change={ready?.revenue.changePercent} />
            <Kpi label={t('kpi.average')} value={ready && (ready.averageOrderValue.todayHalalas === null ? '—' : sar(ready.averageOrderValue.todayHalalas, locale))} change={ready?.averageOrderValue.changePercent} />
            <Kpi label={t('kpi.onTime')} value={ready && (ready.onTimeDelivery.todayPercent === null ? '—' : pct(ready.onTimeDelivery.todayPercent))} change={ready?.onTimeDelivery.changePoints} points />
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-s24 lg:grid-cols-[minmax(0,1fr)_408px]">
            <section className={card} aria-labelledby="home-days">
              <h2 id="home-days" className="text-h3 text-ink">{t('perDay', { n: Number(range.slice(0, -1)) })}</h2>
              {ready ? <Bars days={ready.ordersPerDay} /> : <Skeleton className="h-[228px] w-full" />}
              {ready && <p className="text-body-m text-ink-2">{t('total', { count: ready.ordersPerDay.reduce((s, d) => s + d.orders, 0) })}</p>}
            </section>
            <section className={card} aria-labelledby="home-status">
              <h2 id="home-status" className="text-h3 text-ink">{t('byStatus')}</h2>
              {(['delivered', 'preparing', 'onTheWay', 'cancelled'] as const).map((k) => (
                <Share
                  key={k}
                  label={t(`status.${k}`)}
                  value={ready && String(ready.todayByStatus[k])}
                  // orders.today leaves cancelled out (QA M-9): cancelled is its share of all placed today, outside that total.
                  share={ready ? ready.todayByStatus[k] / Math.max(1, ready.orders.today + (k === 'cancelled' ? ready.todayByStatus.cancelled : 0)) : 0}
                  color={{ delivered: 'bg-success', preparing: 'bg-brand', onTheWay: 'bg-info', cancelled: 'bg-danger' }[k]}
                />
              ))}
            </section>
          </div>

          {panel === 'admin' && (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-s24 lg:grid-cols-2">
              <section className={card} aria-labelledby="home-top">
                <h2 id="home-top" className="text-h3 text-ink">{t('topVendors', { n: Number(range.slice(0, -1)) })}</h2>
                {!ready ? (
                  <Skeleton className="h-[136px] w-full" />
                ) : (ready as AdminOverview).topVendors.length === 0 ? (
                  <p className="text-body-m text-ink-2">{t('noSales')}</p>
                ) : (
                  (ready as AdminOverview).topVendors.map((v, _, all) => (
                    <Share key={v.vendorId} label={locale === 'en' ? v.name.en : v.name.ar} value={sar(v.salesHalalas, locale)} share={v.salesHalalas / Math.max(1, all[0]!.salesHalalas)} color="bg-brand" />
                  ))
                )}
              </section>
              <section className={cn(card, 'self-start')} aria-labelledby="home-attention">
                <h2 id="home-attention" className="text-h3 text-ink">{t('attention.title')}</h2>
                {ready ? <Attention a={(ready as AdminOverview).attention} /> : <Skeleton className="h-[90px] w-full" />}
              </section>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Kpi({ label, value, change, points }: { label: string; value: string | false | null; change?: number | null; points?: boolean }) {
  const t = useTranslations('home');
  const Arrow = change && change < 0 ? ArrowDown : ArrowUp;
  return (
    <section className="flex min-w-0 flex-col gap-s8 rounded-md border border-line bg-paper p-s20" aria-label={label}>
      <h2 className="text-body-m text-ink-2">{label}</h2>
      {value ? <p className="break-words text-display-l text-ink max-md:text-h1">{value}</p> : <Skeleton className="h-9 w-24" />}
      {value && (
        // changePercent is null when yesterday had nothing: a dash, never 0% (dashboard.md).
        <p className={cn('flex items-center gap-s4 text-label-m', change == null || change === 0 ? 'text-ink-2' : change > 0 ? 'text-success' : 'text-danger')}>
          {change == null ? t('noChange') : t(points ? 'changePoints' : 'change', { value: pct(change).replace('%', '') })}
          {change != null && change !== 0 && <Arrow size={16} aria-hidden />}
          <span className="sr-only">{change != null && change !== 0 ? t(change > 0 ? 'up' : 'down') : ''}</span>
        </p>
      )}
    </section>
  );
}

function Share({ label, value, share, color }: { label: string; value: string | false | null; share: number; color: string }) {
  return (
    <div className="flex flex-col gap-s8">
      <div className="flex justify-between gap-s12 text-body-m text-ink">
        <span className="min-w-0 truncate">{label}</span>
        {value ? <span className="shrink-0">{value}</span> : <Skeleton className="h-5 w-10" />}
      </div>
      <div className="h-2.5 rounded-pill bg-sand" role="presentation">
        <div className={cn('h-full rounded-pill', color)} style={{ width: `${Math.round(Math.min(1, share) * 100)}%` }} />
      </div>
    </div>
  );
}

/** Oldest first from the start side, today last in ember (135:46622). Weekday names on 7 days, day numbers on more. */
function Bars({ days }: { days: { date: string; orders: number }[] }) {
  const locale = useLocale();
  const t = useTranslations('home');
  const max = Math.max(1, ...days.map((d) => d.orders));
  const wide = days.length <= 7;
  return (
    <ol className={cn('flex h-[228px] items-end', wide ? 'gap-s16' : 'gap-s4')}>
      {days.map((d, i) => (
        <li key={d.date} className="flex min-w-0 flex-1 flex-col items-center gap-s8" title={t('dayOrders', { day: fmt(locale, { day: 'numeric', month: 'long' }).format(utc(d.date)), count: d.orders })}>
          <span className="sr-only">{t('dayOrders', { day: fmt(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(utc(d.date)), count: d.orders })}</span>
          <span aria-hidden className={cn('w-full rounded-[12px]', wide && 'max-w-8', i === days.length - 1 ? 'bg-ember' : 'bg-brand')} style={{ height: `${Math.max(4, (d.orders / max) * 192)}px` }} />
          {/* Below 768px the weekday names do not fit 7 columns: the day and month instead («24/11»). */}
          <span aria-hidden className="w-full truncate text-center text-caption text-ink-2">
            {wide ? (
              <>
                <span className="max-md:hidden">{fmt(locale, { weekday: locale === 'en' ? 'short' : 'long' }).format(utc(d.date))}</span>
                <span className="md:hidden">{`${utc(d.date).getUTCDate()}/${utc(d.date).getUTCMonth() + 1}`}</span>
              </>
            ) : (
              utc(d.date).getUTCDate()
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The API always counts both since #790 (nullable only for older clients); a row whose feature is off is left out, since nothing can be done about it there (QA9 L-7). */
function Attention({ a }: { a: AdminOverview['attention'] }) {
  const t = useTranslations('home.attention');
  const features = useFeatures();
  const cooking = (a as { cookingJobsWithoutKitchen?: number }).cookingJobsWithoutKitchen ?? 0;
  const rows = [
    features.complaints && { type: 'danger' as const, tag: t('urgent'), text: t('complaints', { count: a.openComplaints ?? 0 }) },
    { type: 'warning' as const, tag: t('delay'), text: t('late', { count: a.lateShipments }) },
    features.finance && { type: 'info' as const, tag: t('finance'), text: t('payouts', { count: a.payoutsAwaitingApproval ?? 0 }) },
    // KIT-DSH-1: generated client after #126/#127 (kitchens contract §7); shown only while some job has no kitchen.
    features.kitchens && cooking > 0 && { type: 'danger' as const, tag: t('kitchens'), text: t('cookingWithoutKitchen', { count: cooking }), href: '/admin/cooking' },
  ].filter(Boolean) as { type: 'danger' | 'warning' | 'info'; tag: string; text: string; href?: string }[];
  return (
    <ul className="flex flex-col gap-s16">
      {rows.map((r) => (
        <li key={r.tag} className="flex items-center justify-between gap-s12 text-body-m text-ink">
          {r.href ? <Link href={r.href} className="text-ember underline-offset-2 hover:underline">{r.text}</Link> : <span>{r.text}</span>}
          <Badge type={r.type}>{r.tag}</Badge>
        </li>
      ))}
    </ul>
  );
}

/** «تصدير التقرير»: the figures on screen as a CSV (UTF-8 with BOM, so Excel reads the Arabic). */
function download(d: Data, t: ReturnType<typeof useTranslations<'home'>>) {
  const money = (h: number | null) => (h === null ? '' : (h / 100).toFixed(2));
  const rows: (string | number | null)[][] = [
    ['', t('csv.today'), t('csv.yesterday'), t('csv.change')],
    [t('kpi.orders'), d.orders.today, d.orders.yesterday, d.orders.changePercent],
    [t('kpi.revenue'), money(d.revenue.todayHalalas), money(d.revenue.yesterdayHalalas), d.revenue.changePercent],
    [t('kpi.average'), money(d.averageOrderValue.todayHalalas), money(d.averageOrderValue.yesterdayHalalas), d.averageOrderValue.changePercent],
    [t('kpi.onTime'), d.onTimeDelivery.todayPercent, d.onTimeDelivery.yesterdayPercent, d.onTimeDelivery.changePoints],
    [],
    [t('csv.date'), t('kpi.orders')],
    ...d.ordersPerDay.map((x) => [x.date, x.orders]),
  ];
  const csv = '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `jazla-overview-${d.range}-${d.ordersPerDay.at(-1)?.date ?? ''}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
