'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FormField, InputField } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { StatePanel } from '@/components/ui/state-panel';
import { toast } from '@/components/ui/toast';
import { fieldErrors, loadAll } from '@/features/catalog/client';
import { instantOf } from '@/features/coupons/schema';
import { RowLink } from '@/components/ui/row-link';
import { Link, useRouter } from '@/i18n/navigation';
import { addDays, dayOf, riyadhToday } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { download, EntriesTable, exportEntries, FinanceTabs, Kpi, kpiRow, Money, rangeQuery, usePaged } from './parts';
import {
  BALANCE_STATUSES, changeOf, csvMoney, PAYOUT_STATUSES, rangeOf,
  type Balance, type CodReport, type Payout, type Range, type SalesReport, type Summary, type VatReport,
} from './types';

const BALANCE_BADGE: Record<Balance['status'], BadgeType> = { ready: 'success', on_hold: 'warning', nothing_due: 'neutral' };
const PAYOUT_BADGE: Record<Payout['status'], BadgeType> = { scheduled: 'warning', paid: 'success', on_hold: 'neutral' };
const card = 'flex flex-col gap-s16 rounded-md border border-line bg-paper p-s20';
const nameOf = (n: { ar: string; en: string }, locale: string) => (locale === 'en' ? n.en : n.ar);
/** «SA•• •••• 7519»: only the last four digits are ever sent. */
export const ibanOf = (last4: string | null) => (last4 ? `SA•• •••• •••• ${last4}` : '—');

/** The finance-only denied state (76: «الصفحات المالية متاحة لدور المالية والإدارة العليا فقط»). */
function Denied() {
  const t = useTranslations('finance');
  const ts = useTranslations('state.denied');
  return <StateCard kind="denied" title={ts('title')} body={t('denied')} action={<BackButton label={ts('action')} panel="admin" />} />;
}
function Failed({ retry }: { retry: () => void }) {
  const ts = useTranslations('state.error');
  return <StateCard kind="error" title={ts('title')} body={ts('body')} action={<Button onClick={retry}>{ts('action')}</Button>} />;
}

/**
 * «المالية / الأرصدة» (76 Finance/Balances): this month's sales, commission, the stores' dues and what is held, against
 * last month, then every store's balance. A row opens its ledger. Agreed difference: no date picker (the frame has none).
 */
export function Balances() {
  const t = useTranslations('finance');
  const locale = useLocale();
  const router = useRouter();
  const [status, setStatus] = useState<Balance['status'] | ''>('');
  const [summary, setSummary] = useState<Summary | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const month = rangeOf('month', riyadhToday());
  const { data, load, table } = usePaged<Balance>('admin', `/api/admin/finance/balances${status ? `?status=${status}` : ''}`);
  const loadSummary = () => {
    setSummary('loading');
    panelFetch<Summary>('admin', `/api/admin/finance/summary?${rangeQuery(month)}`).then(setSummary, (e) => setSummary(failedState(e)));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once: this month
  useEffect(loadSummary, []);
  const monthName = (day: string) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { month: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
  const vs = t('vs', { period: monthName(addDays(month.from, -1)) });

  const columns = useMemo<ColumnDef<Balance, unknown>[]>(
    () => [
      { id: 'vendor', header: t('balances.cols.vendor'), meta: { width: 260, skeleton: 120 }, cell: ({ row }) => <RowLink href={`/admin/finance/vendors/${row.original.vendorId}`} className="text-ink">{nameOf(row.original.vendorName, locale)}</RowLink> },
      { id: 'sales', header: t('balances.cols.sales'), meta: { width: 180, skeleton: 90 }, cell: ({ row }) => <Money halalas={row.original.salesHalalas} /> },
      { id: 'commission', header: t('balances.cols.commission'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => <Money halalas={row.original.commissionHalalas} /> },
      { id: 'balance', header: t('balances.cols.balance'), meta: { width: 190, skeleton: 90 }, cell: ({ row }) => <Money halalas={row.original.balanceHalalas} /> },
      { id: 'status', header: t('balances.cols.status'), meta: { width: 294, skeleton: 80 }, cell: ({ row }) => <Badge type={BALANCE_BADGE[row.original.status]}>{t(`balances.status.${row.original.status}`)}</Badge> },
    ],
    [t, locale],
  );

  async function exportAll() {
    try {
      const rows = await loadAll<Balance>('admin', `/api/admin/finance/balances${status ? `?status=${status}` : ''}`);
      download(`jazla-balances-${riyadhToday()}.csv`, [
        [t('balances.cols.vendor'), t('balances.cols.sales'), t('balances.cols.commission'), t('balances.cols.balance'), t('balances.cols.status')],
        ...rows.map((b) => [nameOf(b.vendorName, locale), csvMoney(b.salesHalalas), csvMoney(b.commissionHalalas), csvMoney(b.balanceHalalas), t(`balances.status.${b.status}`)]),
      ]);
    } catch {
      toast('error', t('exportFailed'));
    }
  }
  function exportSummary() {
    if (typeof summary !== 'object') return;
    download(`jazla-finance-${month.from.slice(0, 7)}.csv`, [
      ['', t('csv.now'), t('csv.before')],
      [t('balances.kpi.sales', { month: monthName(month.from) }), csvMoney(summary.salesHalalas), csvMoney(summary.previousSalesHalalas)],
      [t('balances.kpi.commission'), csvMoney(summary.commissionHalalas), csvMoney(summary.previousCommissionHalalas)],
      [t('balances.kpi.dues'), csvMoney(summary.vendorDuesHalalas), ''],
      [t('balances.kpi.held'), csvMoney(summary.onHoldHalalas), ''],
    ]);
  }

  const s = typeof summary === 'object' ? summary : null;
  const denied = summary === 'denied' || data === 'denied';
  return (
    <>
      <PageHeader
        breadcrumb={t('balances.breadcrumb')}
        title={t('balances.title')}
        actions={
          !denied && (
            <>
              <Button variant="secondary" disabled={!s} onClick={exportSummary}>{t('export')}</Button>
              <Button onClick={() => void exportAll()}>{t('balances.export')}</Button>
            </>
          )
        }
      />
      <FinanceTabs panel="admin" current="balances" />
      {denied ? (
        <Denied />
      ) : summary === 'error' ? (
        <Failed retry={loadSummary} />
      ) : (
        <>
          <div className={kpiRow}>
            <Kpi label={t('balances.kpi.sales', { month: monthName(month.from) })} value={s && sar(s.salesHalalas, locale)} change={s && changeOf(s.salesHalalas, s.previousSalesHalalas)} vs={vs} />
            <Kpi label={t('balances.kpi.commission')} value={s && sar(s.commissionHalalas, locale)} change={s && changeOf(s.commissionHalalas, s.previousCommissionHalalas)} vs={vs} />
            <Kpi label={t('balances.kpi.dues')} value={s && sar(s.vendorDuesHalalas, locale)} />
            <Kpi label={t('balances.kpi.held')} value={s && sar(s.onHoldHalalas, locale)} />
          </div>
          <div role="group" aria-label={t('balances.filter')} className="flex flex-wrap gap-s8">
            <Chip selected={status === ''} onClick={() => setStatus('')}>{t('all')}</Chip>
            {BALANCE_STATUSES.map((st) => <Chip key={st} selected={status === st} onClick={() => setStatus(st)}>{t(`balances.status.${st}`)}</Chip>)}
          </div>
          <DataTable
            inset
            mobileLabels={['sales', 'commission', 'balance']}
            mobileCells={{
              vendor: 'max-lg:order-1 max-lg:text-label-m max-lg:text-ink',
              status: 'max-lg:order-2 max-lg:justify-end',
              balance: 'max-lg:order-3 max-lg:col-span-2 max-lg:font-bold max-lg:text-ink',
              sales: 'max-lg:order-4 max-lg:col-span-2',
              commission: 'max-lg:order-5 max-lg:col-span-2',
            }}
            label={t('balances.title')}
            columns={columns}
            loadingRows={5}
            empty={<StatePanel kind="orders" title={t('balances.empty.title')} body={t('balances.empty.body')} />}
            onRowClick={(b) => router.push(`/admin/finance/vendors/${b.vendorId}`)}
            {...table}
            onRetry={() => void load()}
          />
        </>
      )}
    </>
  );
}

/**
 * «المالية / الدفعات» (76 Finance/Payouts): the weekly payouts by status; a scheduled one is marked paid with the bank's
 * transfer reference (audited). Agreed difference: «اعتماد الدفعات المحددة» is one payout at a time («تسجيل التحويل»):
 * the API marks payouts paid one by one.
 */
export function Payouts() {
  const t = useTranslations('finance');
  const locale = useLocale();
  const [status, setStatus] = useState<Payout['status'] | ''>('');
  const [paying, setPaying] = useState<Payout | null>(null);
  const url = `/api/admin/finance/payouts${status ? `?status=${status}` : ''}`;
  const { data, load, first, table } = usePaged<Payout>('admin', url);

  const columns = useMemo<ColumnDef<Payout, unknown>[]>(
    () => [
      { id: 'number', header: t('payouts.cols.number'), meta: { width: 130, skeleton: 70 }, cell: ({ row }) => <span className="text-ember"><bdi>#{row.original.number}</bdi></span> },
      { id: 'vendor', header: t('payouts.cols.vendor'), meta: { width: 220, skeleton: 110 }, cell: ({ row }) => nameOf(row.original.vendorName, locale) },
      { id: 'iban', header: t('payouts.cols.iban'), meta: { width: 250, skeleton: 150 }, cell: ({ row }) => <bdi dir="ltr">{ibanOf(row.original.ibanLast4)}</bdi> },
      { id: 'amount', header: t('payouts.cols.amount'), meta: { width: 170, skeleton: 90 }, cell: ({ row }) => <Money halalas={row.original.amountHalalas} /> },
      {
        id: 'status',
        header: t('payouts.cols.status'),
        meta: { width: 150, skeleton: 80 },
        // «تسجيل التحويل» sits under the badge like the shipments' move: a text button overflowed the 52px actions cell (QA9 L-6).
        cell: ({ row: { original: p } }) => (
          <span className="flex flex-col items-start gap-s4">
            <Badge type={PAYOUT_BADGE[p.status]}>{t(`payouts.status.${p.status}`)}</Badge>
            {p.status === 'scheduled' && (
              <button type="button" className="text-label-s text-ember underline-offset-2 hover:underline" aria-label={t('payouts.markFor', { number: p.number })} onClick={() => setPaying(p)}>
                {t('payouts.mark')}
              </button>
            )}
          </span>
        ),
      },
      { id: 'date', header: t('payouts.cols.date'), meta: { width: 164, skeleton: 100 }, cell: ({ row }) => (row.original.paidAt ? dayOf(row.original.paidAt, locale) : dayOf(`${row.original.scheduledFor}T09:00:00Z`, locale)) },
    ],
    [t, locale],
  );

  async function exportAll() {
    try {
      const rows = await loadAll<Payout>('admin', url);
      download(`jazla-payouts-${riyadhToday()}.csv`, [
        [t('payouts.cols.number'), t('payouts.cols.vendor'), t('payouts.cols.iban'), t('payouts.cols.amount'), t('payouts.cols.status'), t('payouts.cols.period'), t('payouts.cols.date'), t('payouts.cols.ref')],
        ...rows.map((p) => [p.number, nameOf(p.vendorName, locale), p.ibanLast4, csvMoney(p.amountHalalas), t(`payouts.status.${p.status}`), `${p.periodStart} – ${p.periodEnd}`, p.paidAt?.slice(0, 10) ?? p.scheduledFor, p.transferRef]),
      ]);
    } catch {
      toast('error', t('exportFailed'));
    }
  }

  const empty = typeof data === 'object' && data.items.length === 0 && first && !data.nextCursor && !status;
  return (
    <>
      <PageHeader breadcrumb={t('payouts.breadcrumb')} title={t('payouts.title')} actions={data !== 'denied' && <Button variant="secondary" disabled={typeof data !== 'object'} onClick={() => void exportAll()}>{t('export')}</Button>} />
      <FinanceTabs panel="admin" current="payouts" />
      {data === 'loading' && first && !status ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <Denied />
      ) : data === 'error' && first ? (
        <Failed retry={() => void load()} />
      ) : empty ? (
        <StateCard kind="payouts" title={t('payouts.empty.title')} body={t('payouts.empty.body')} action={<Link href="/admin/finance" className="text-label-m text-ember">{t('payouts.empty.action')}</Link>} />
      ) : (
        <>
          <div role="group" aria-label={t('payouts.filter')} className="flex flex-wrap gap-s8">
            <Chip selected={status === ''} onClick={() => setStatus('')}>{t('all')}</Chip>
            {PAYOUT_STATUSES.map((st) => <Chip key={st} selected={status === st} onClick={() => setStatus(st)}>{t(`payouts.status.${st}`)}</Chip>)}
          </div>
          <DataTable
            inset
            mobileCells={{
              number: 'max-lg:order-1',
              amount: 'max-lg:order-2 max-lg:justify-end max-lg:font-bold max-lg:text-ink',
              vendor: 'max-lg:order-3 max-lg:text-label-m max-lg:text-ink',
              status: 'max-lg:order-4 max-lg:justify-end',
              iban: 'max-lg:order-5 max-lg:col-span-2',
              date: 'max-lg:order-6 max-lg:col-span-2',
            }}
            label={t('payouts.title')}
            columns={columns}
            loadingRows={5}
            empty={<StatePanel kind="payouts" title={t('payouts.none.title')} body={t('payouts.none.body')} />}
            {...table}
          />
        </>
      )}
      {paying && <MarkPaidDialog payout={paying} onClose={() => setPaying(null)} onDone={() => (setPaying(null), void load())} />}
    </>
  );
}

/** «تسجيل التحويل»: the bank's transfer reference and when it was made (not in the future). */
function MarkPaidDialog({ payout, onClose, onDone }: { payout: Payout; onClose: () => void; onDone: () => void }) {
  const t = useTranslations('finance.payouts.dialog');
  const locale = useLocale();
  const [ref, setRef] = useState('');
  const [day, setDay] = useState(riyadhToday());
  const [errors, setErrors] = useState<{ ref?: string; day?: string }>({});
  const [busy, setBusy] = useState(false);
  async function save() {
    const r = ref.trim();
    const paidAt = instantOf(`${day}T12:00`);
    const e = { ...(r.length < 3 || r.length > 100 ? { ref: t('refLength') } : {}), ...(!paidAt || day > riyadhToday() ? { day: t('dayFuture') } : {}) };
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      // Today's transfer is stamped now; an earlier day at noon Riyadh (the API refuses a future time).
      const at = day === riyadhToday() ? new Date().toISOString() : paidAt;
      await panelFetch<Payout>('admin', `/api/admin/finance/payouts/${payout.id}/mark-paid`, { method: 'POST', body: JSON.stringify({ transferRef: r, paidAt: at }) });
      toast('success', t('done', { number: payout.number }));
      onDone();
    } catch (err) {
      const f = fieldErrors(err);
      if (f?.transferRef) setErrors({ ref: t('refLength') });
      else if (f?.paidAt) setErrors({ day: t('dayFuture') });
      else if (err instanceof ApiError && err.code === 'PAYOUT_NOT_PAYABLE') {
        toast('error', t('notPayable'));
        onDone();
      } else toast('error', t('failed'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ConfirmDialog
      open
      wide
      onOpenChange={(o) => !o && !busy && onClose()}
      title={t('title', { number: payout.number })}
      body={t('body', { amount: sar(payout.amountHalalas, locale), vendor: nameOf(payout.vendorName, locale), iban: ibanOf(payout.ibanLast4) })}
      confirmLabel={t('confirm')}
      loading={busy}
      onConfirm={() => void save()}
    >
      <InputField label={t('ref')} hint={t('refHint')} maxLength={100} dir="ltr" value={ref} error={errors.ref} onChange={(e) => (setRef(e.target.value), setErrors((x) => ({ ...x, ref: undefined })))} autoFocus />
      <FormField label={t('day')} error={errors.day}>
        {({ id }) => <DatePicker id={id} aria-label={t('day')} value={day} onChange={(v) => (setDay(v), setErrors((x) => ({ ...x, day: undefined })))} />}
      </FormField>
    </ConfirmDialog>
  );
}

/**
 * «المالية / التقارير» (76 Finance/Reports): the last 7 days' sales (thousand SAR, today in ember), and the sales,
 * commission, VAT and cash-on-delivery reports of a period as CSV. Agreed difference: no «جدولة التقرير» (no API).
 */
export function Reports() {
  const t = useTranslations('finance');
  const locale = useLocale();
  const today = riyadhToday();
  const [week, setWeek] = useState<SalesReport | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [range, setRange] = useState<Range>(rangeOf('month', today));
  const [busy, setBusy] = useState<string | null>(null);
  const loadWeek = () => {
    setWeek('loading');
    panelFetch<SalesReport>('admin', `/api/admin/finance/reports/sales?groupBy=day&${rangeQuery({ from: addDays(today, -6), to: today })}`).then(setWeek, (e) => setWeek(failedState(e)));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once: the last 7 days
  useEffect(loadWeek, []);
  const weekday = (d: string) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { weekday: locale === 'en' ? 'short' : 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

  async function report(kind: 'sales' | 'commission' | 'vat' | 'cod') {
    if (range.from > range.to) return toast('error', t('reports.badRange'));
    setBusy(kind);
    const q = rangeQuery(range);
    const name = `jazla-${kind}-${range.from}-${range.to}.csv`;
    try {
      if (kind === 'sales' || kind === 'commission') {
        const r = await panelFetch<SalesReport>('admin', `/api/admin/finance/reports/sales?groupBy=${kind === 'sales' ? 'day' : 'vendor'}&${q}`);
        const key = (k: string, v: SalesReport['rows'][number]['vendorName']) => (v ? nameOf(v as { ar: string; en: string }, locale) : k);
        download(name, [
          [t(kind === 'sales' ? 'csv.day' : 'csv.vendor'), t('csv.orders'), t('csv.sales'), t('csv.commission')],
          ...r.rows.map((x) => [key(x.key, x.vendorName), x.orders, csvMoney(x.salesHalalas), csvMoney(x.commissionHalalas)]),
          [t('csv.total'), r.total.orders, csvMoney(r.total.salesHalalas), csvMoney(r.total.commissionHalalas)],
        ]);
      } else if (kind === 'vat') {
        const r = await panelFetch<VatReport>('admin', `/api/admin/finance/reports/vat?${q}`);
        // Refunds net out of the VAT due (QA R-U-5): what is owed is the net column.
        const money = (x: Omit<VatReport['rows'][number], 'date'>) => [x.orders, ...[x.totalHalalas, x.vatHalalas, x.refundedHalalas, x.refundedVatHalalas, x.netVatHalalas].map(csvMoney)];
        download(name, [
          [t('csv.day'), t('csv.orders'), t('csv.withVat'), t('csv.vat'), t('csv.refunded'), t('csv.refundedVat'), t('csv.netVat')],
          ...r.rows.map((x) => [x.date, ...money(x)]),
          [t('csv.total'), ...money(r)],
        ]);
      } else {
        const r = await panelFetch<CodReport>('admin', `/api/admin/finance/reports/cod?${q}`);
        download(name, [[t('csv.shipments'), t('csv.collected'), t('csv.settled'), t('csv.pending')], [r.shipments, csvMoney(r.collectedHalalas), csvMoney(r.settledHalalas), csvMoney(r.pendingHalalas)]]);
      }
    } catch (e) {
      toast('error', t(failedState(e) === 'denied' ? 'denied' : 'exportFailed'));
    } finally {
      setBusy(null);
    }
  }

  const w = typeof week === 'object' ? week : null;
  const max = Math.max(1, ...(w?.rows.map((r) => r.salesHalalas) ?? []));
  return (
    <>
      <PageHeader breadcrumb={t('reports.breadcrumb')} title={t('reports.title')} />
      <FinanceTabs panel="admin" current="reports" />
      {week === 'denied' ? (
        <Denied />
      ) : week === 'error' ? (
        <Failed retry={loadWeek} />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-s24 lg:grid-cols-[minmax(0,1fr)_408px]">
          <section className="flex min-w-0 flex-col gap-s16" aria-labelledby="fin-week">
            <h2 id="fin-week" className="text-h3 text-ink">{t('reports.week')}</h2>
            {w ? (
              <ol className="flex flex-col gap-s12 tabular-nums xl:h-[228px] xl:flex-row xl:items-end">
                {w.rows.map((r, i) => (
                  <li key={r.key} className="flex min-w-0 flex-1 items-center gap-s8 xl:flex-col">
                    <span className="sr-only">{t('reports.day', { day: weekday(r.key), amount: sar(r.salesHalalas, locale) })}</span>
                    <span aria-hidden className={cn('hidden w-full max-w-8 rounded-sm xl:block', i === w.rows.length - 1 ? 'bg-ember' : 'bg-brand')} style={{ height: `${Math.max(8, (r.salesHalalas / max) * 200)}px` }} />
                    <span aria-hidden className="w-full text-caption text-ink-2 xl:text-center">{weekday(r.key)}</span>
                    <bdi aria-hidden className="shrink-0 text-label-m xl:hidden">{sar(r.salesHalalas, locale)}</bdi>
                  </li>
                ))}
              </ol>
            ) : (
              <Skeleton className="h-[228px] w-full" />
            )}
          </section>
          <section className={card} aria-labelledby="fin-export">
            <h2 id="fin-export" className="text-h3 text-ink">{t('reports.export')}</h2>
            <FormField label={t('reports.period')}>
              {() => (
                <div className="flex items-center gap-s8 max-sm:flex-col max-sm:items-stretch">
                  <DatePicker aria-label={t('reports.from')} value={range.from} onChange={(from) => setRange((r) => ({ ...r, from }))} className="flex-1" />
                  <span className="text-body-m text-ink-2">{t('reports.to')}</span>
                  <DatePicker aria-label={t('reports.toLabel')} value={range.to} onChange={(to) => setRange((r) => ({ ...r, to }))} className="flex-1" />
                </div>
              )}
            </FormField>
            {(['sales', 'commission', 'vat', 'cod'] as const).map((k) => (
              <Button key={k} variant="secondary" size="S" loading={busy === k} disabled={busy !== null} onClick={() => void report(k)}>{t(`reports.kinds.${k}`)}</Button>
            ))}
          </section>
        </div>
      )}
    </>
  );
}

/** A store's ledger (the drill-down of «الأرصدة»): its balance and every entry, the same lines the store sees. */
export function VendorLedger({ id }: { id: string }) {
  const t = useTranslations('finance');
  const te = useTranslations('finance.entries'); // the CSV headers and kinds (QA U-14)
  const locale = useLocale();
  const [balance, setBalance] = useState<Balance | null | 'denied'>(null);
  useEffect(() => {
    // shortcut: the balances page is read to find this store (no single-store route); fine for tens of stores.
    loadAll<Balance>('admin', '/api/admin/finance/balances').then((all) => setBalance(all.find((b) => b.vendorId === id) ?? null), (e) => failedState(e) === 'denied' && setBalance('denied'));
  }, [id]);
  const url = `/api/admin/finance/vendors/${id}/entries`;
  const b = typeof balance === 'object' ? balance : null;
  const name = b ? nameOf(b.vendorName, locale) : '';
  return (
    <>
      <PageHeader
        breadcrumb={t('ledger.breadcrumb', { name })}
        title={name ? t('ledger.title', { name }) : t('ledger.titlePlain')}
        actions={balance !== 'denied' && <Button variant="secondary" onClick={() => void exportEntries('admin', url, `jazla-ledger-${id.slice(0, 8)}.csv`, te as unknown as (k: string) => string).catch(() => toast('error', t('exportFailed')))}>{t('export')}</Button>}
      />
      {balance === 'denied' ? (
        <Denied />
      ) : (
        <>
          <div className={kpiRow}>
            <Kpi label={t('balances.cols.balance')} value={b && sar(b.balanceHalalas, locale)} />
            <Kpi label={t('balances.cols.sales')} value={b && sar(b.salesHalalas, locale)} />
            <Kpi label={t('balances.cols.commission')} value={b && sar(b.commissionHalalas, locale)} />
            <section className="flex min-w-0 flex-col gap-s8" aria-label={t('balances.cols.status')}>
              <h2 className="text-body-m text-ink-2">{t('balances.cols.status')}</h2>
              {b ? <Badge type={BALANCE_BADGE[b.status]} size="M" className="self-start">{t(`balances.status.${b.status}`)}</Badge> : <Skeleton className="h-7 w-24" />}
            </section>
          </div>
          <EntriesTable panel="admin" url={url} rate={null} empty={<StatePanel kind="orders" title={t('ledger.empty.title')} body={t('ledger.empty.body')} />} />
        </>
      )}
    </>
  );
}
