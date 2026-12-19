'use client';

import { Bank } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { DataTable } from '@/components/ui/data-table';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { StatePanel } from '@/components/ui/state-panel';
import { toast } from '@/components/ui/toast';
import { loadAll } from '@/features/catalog/client';
import { Link } from '@/i18n/navigation';
import { dayOf, riyadhToday } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { download, EntriesTable, exportEntries, FinanceTabs, Kpi, kpiRow, Money, rangeQuery } from './parts';
import { changeOf, csvMoney, PERIODS, periodOf, rangeOf, weekdayOf, type Earnings, type Payout, type Period } from './types';

const monthOf = (day: string, locale: string) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { month: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const PAYOUT_BADGE: Record<Payout['status'], BadgeType> = { scheduled: 'info', paid: 'success', on_hold: 'warning' };
/** The owner-only check of the vendor finance routes answers FORBIDDEN (a member without the finance permission). */
const stateOf = (e: unknown) => (e instanceof ApiError && e.code === 'FORBIDDEN' ? 'denied' : failedState(e));
const band = 'flex flex-wrap items-center gap-s16 rounded-md border border-line bg-sand p-s20';

function Periods({ period, onChange }: { period: Period; onChange: (p: Period) => void }) {
  const t = useTranslations('finance.periods');
  return (
    <div role="group" aria-label={t('label')} className="flex flex-wrap gap-s8">
      {PERIODS.map((p) => <Chip key={p} selected={period === p} onClick={() => onChange(p)}>{t(p)}</Chip>)}
    </div>
  );
}

/** The owner-only states of 73: «الأرباح/الدفعات متاحة لمالك المتجر فقط». */
function Denied({ page }: { page: 'earnings' | 'payouts' }) {
  const t = useTranslations('finance.vendor');
  return <StateCard kind="denied" title={t(`denied.${page}`)} body={t('denied.body')} action={<Link href="/vendor" className="text-label-m text-ember">{t('denied.action')}</Link>} />;
}

/**
 * «المالية / الأرباح» (73 Vendor/Earnings): what can be withdrawn, the period's sales and commission against the one
 * before, completed orders, the next payout, then every ledger line of the period.
 */
export function VendorEarnings() {
  const t = useTranslations('finance');
  const tv = useTranslations('finance.vendor');
  const te = useTranslations('finance.entries');
  const locale = useLocale();
  const [period, setPeriod] = useState<Period>('month');
  const range = rangeOf(period, riyadhToday());
  const q = rangeQuery(range);
  const [data, setData] = useState<Earnings | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const load = () => {
    setData('loading');
    panelFetch<Earnings>('vendor', `/api/vendor/earnings?${q}`).then(setData, (e) => setData(stateOf(e)));
  };
  useEffect(load, [q]);
  const e = typeof data === 'object' ? data : null;
  const rate = e ? e.commissionBasisPoints / 100 : null;
  const vs = tv(`vs.${period}`);
  const url = `/api/vendor/earnings/entries?${q}`;

  return (
    <>
      <PageHeader breadcrumb={tv('earnings.breadcrumb')} title={tv('earnings.title')} />
      <FinanceTabs panel="vendor" current="earnings" />
      {data === 'denied' ? (
        <Denied page="earnings" />
      ) : data === 'error' ? (
        <StateCard kind="error" title={tv('earnings.error')} body={t('errorBody')} action={<Button onClick={load}>{t('retry')}</Button>} />
      ) : (
        <>
          <div className={kpiRow}>
            <Kpi label={tv('earnings.kpi.balance')} value={e && sar(e.balanceHalalas, locale)} />
            <Kpi label={period === 'week' ? tv('earnings.kpi.salesWeek') : tv('earnings.kpi.sales', { month: monthOf(range.from, locale) })} value={e && sar(e.current.salesHalalas, locale)} change={e && changeOf(e.current.salesHalalas, e.previous.salesHalalas)} vs={vs} />
            <Kpi label={rate === null ? tv('earnings.kpi.commissionPlain') : tv('earnings.kpi.commission', { rate })} value={e && sar(e.current.commissionHalalas, locale)} change={e && changeOf(e.current.commissionHalalas, e.previous.commissionHalalas)} vs={vs} />
            <Kpi label={tv('earnings.kpi.orders')} value={e && e.current.completedOrders.toLocaleString(locale === 'en' ? 'en' : 'ar-SA-u-nu-latn')} change={e && changeOf(e.current.completedOrders, e.previous.completedOrders)} vs={vs} />
          </div>
          {!e ? (
            <Skeleton className="h-[84px] w-full" />
          ) : (
            e.nextPayout && (
              <section className={band} aria-label={tv('earnings.next')}>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-info-bg text-info"><Bank size={22} aria-hidden /></span>
                <p className="min-w-0 flex-1 text-body-l text-ink">
                  {e.payoutAccount
                    ? tv('earnings.nextBody', { day: weekdayOf(e.nextPayout.date, locale), amount: sar(e.nextPayout.amountHalalas, locale), last4: e.payoutAccount.ibanLast4 })
                    : tv('earnings.nextNoAccount', { day: weekdayOf(e.nextPayout.date, locale), amount: sar(e.nextPayout.amountHalalas, locale) })}
                </p>
                <Link href="/vendor/earnings/payouts" className="text-label-m text-ember">{tv('earnings.viewPayouts')}</Link>
              </section>
            )
          )}
          <div className="flex flex-wrap items-center justify-between gap-s16">
            <Periods period={period} onChange={setPeriod} />
            <Button variant="secondary" onClick={() => void exportEntries('vendor', url, `jazla-earnings-${range.from}-${range.to}.csv`, te as unknown as (k: string) => string).catch(() => toast('error', t('exportFailed')))}>{tv('earnings.export')}</Button>
          </div>
          <EntriesTable key={url} panel="vendor" url={url} rate={rate} empty={<StatePanel kind="orders" title={tv('earnings.empty.title')} body={tv('earnings.empty.body')} />} />
        </>
      )}
    </>
  );
}

/**
 * «المالية / الدفعات» (73 Vendor/Payouts): the account payouts go to, then the store's weekly payouts of the period.
 * A payout is in a period when its week ends in it (the scheduled one ends today).
 */
export function VendorPayouts() {
  const t = useTranslations('finance');
  const tv = useTranslations('finance.vendor');
  const locale = useLocale();
  const [period, setPeriod] = useState<Period>('month');
  const range = rangeOf(period, riyadhToday());
  const [all, setAll] = useState<Payout[] | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [account, setAccount] = useState<Earnings['payoutAccount'] | undefined>(undefined);
  const load = () => {
    setAll('loading');
    // shortcut: every payout is loaded and filtered here (one a week, ~52 a year; the API has no range on payouts), add `from`/`to` when it does.
    loadAll<Payout>('vendor', '/api/vendor/earnings/payouts').then(setAll, (e) => setAll(stateOf(e)));
    panelFetch<Earnings>('vendor', `/api/vendor/earnings?${rangeQuery(range)}`).then((e) => setAccount(e.payoutAccount), () => setAccount(null));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once
  useEffect(load, []);
  const rows = useMemo(() => (Array.isArray(all) ? all.filter((p) => p.periodEnd >= range.from && p.periodEnd <= range.to) : []), [all, range.from, range.to]);

  const columns = useMemo<ColumnDef<Payout, unknown>[]>(
    () => [
      { id: 'number', header: tv('payouts.cols.number'), meta: { width: 160, skeleton: 70 }, cell: ({ row }) => <span className="text-brand"><bdi>#{row.original.number}</bdi></span> },
      { id: 'period', header: tv('payouts.cols.period'), meta: { width: 300, skeleton: 140 }, cell: ({ row }) => periodOf(row.original.periodStart, row.original.periodEnd, locale) },
      { id: 'date', header: tv('payouts.cols.date'), meta: { width: 200, skeleton: 100 }, cell: ({ row }) => (row.original.paidAt ? dayOf(row.original.paidAt, locale) : dayOf(`${row.original.scheduledFor}T09:00:00Z`, locale)) },
      { id: 'amount', header: tv('payouts.cols.amount'), meta: { width: 200, skeleton: 90 }, cell: ({ row }) => <Money halalas={row.original.amountHalalas} /> },
      { id: 'status', header: tv('payouts.cols.status'), meta: { width: 208, skeleton: 80 }, cell: ({ row }) => <Badge type={PAYOUT_BADGE[row.original.status]}>{tv(`payouts.status.${row.original.status}`)}</Badge> },
    ],
    [tv, locale],
  );

  function exportStatement() {
    download(`jazla-payouts-${range.from}-${range.to}.csv`, [
      [tv('payouts.cols.number'), tv('payouts.cols.period'), tv('payouts.cols.date'), tv('payouts.cols.amount'), tv('payouts.cols.status'), t('payouts.cols.ref')],
      ...rows.map((p) => [p.number, `${p.periodStart} – ${p.periodEnd}`, p.paidAt?.slice(0, 10) ?? p.scheduledFor, csvMoney(p.amountHalalas), tv(`payouts.status.${p.status}`), p.transferRef]),
    ]);
  }

  return (
    <>
      <PageHeader breadcrumb={tv('payouts.breadcrumb')} title={tv('payouts.title')} />
      <FinanceTabs panel="vendor" current="payouts" />
      {all === 'denied' ? (
        <Denied page="payouts" />
      ) : all === 'error' ? (
        <StateCard kind="error" title={tv('payouts.error')} body={t('errorBody')} action={<Button onClick={load}>{t('retry')}</Button>} />
      ) : Array.isArray(all) && all.length === 0 ? (
        <StateCard kind="payouts" title={tv('payouts.empty.title')} body={tv('payouts.empty.body')} />
      ) : (
        <>
          <section className={band} aria-label={tv('payouts.account')}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-info-bg text-info"><Bank size={22} aria-hidden /></span>
            <div className="flex min-w-0 flex-1 flex-col gap-s4">
              {account === undefined ? (
                <Skeleton className="h-6 w-60" />
              ) : (
                <p className="text-label-l text-ink">
                  {account ? <>{account.accountName} · <bdi dir="ltr">{`SA•• •••• •••• ${account.ibanLast4}`}</bdi></> : tv('payouts.noAccount')}
                </p>
              )}
              <p className="text-body-m text-ink-2">{tv('payouts.accountBody')}</p>
            </div>
            <Link href="/vendor/store" className="text-label-m text-ember">{tv('payouts.editAccount')}</Link>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-s16">
            <Periods period={period} onChange={setPeriod} />
            <Button variant="secondary" disabled={!Array.isArray(all)} onClick={exportStatement}>{tv('payouts.export')}</Button>
          </div>
          <DataTable
            label={tv('payouts.title')}
            columns={columns}
            loadingRows={6}
            status={all === 'loading' ? 'loading' : 'ready'}
            data={rows}
            hasPrev={false}
            hasNext={false}
            onPrev={() => {}}
            onNext={() => {}}
            empty={<StatePanel kind="payouts" title={tv('payouts.none.title')} body={tv('payouts.none.body')} />}
          />
        </>
      )}
    </>
  );
}
