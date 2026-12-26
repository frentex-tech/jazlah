'use client';

import { Chip } from '@/components/ui/chip';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FiltersBar } from '@/components/ui/filters-bar';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { RowLink } from '@/components/ui/row-link';
import type { Vendor } from '@/features/admin-vendors/types';
import { loadAll } from '@/features/catalog/client';
import { Link, useRouter } from '@/i18n/navigation';
import { riyadhToday } from '@/lib/date';
import { sar } from '@/lib/money';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import type { OrdersPanel } from './backend';
import { pollFeed, streamFeed } from './feed';
import { BADGE, dateOf, nameOf } from './format';
import { ExportDialog } from './orders-export';
import { METHODS, STATUSES, type OrderStatus, type OrderSummary, type Page, type PaymentMethod } from './types';
import { useCan } from '@/features/staff/me-context';

/** The admin's saved views: Today's deliveries, cash on delivery to review, failed deliveries. */
const VIEWS: { key: 'today' | 'codReview' | 'failed' | 'refundPending'; filters: (today: string) => { status?: OrderStatus; method?: PaymentMethod; date?: string; refund?: boolean } }[] = [
  { key: 'today', filters: (today) => ({ date: today }) },
  { key: 'codReview', filters: () => ({ status: 'new', method: 'cod' }) },
  { key: 'failed', filters: () => ({ status: 'delivery_failed' }) },
  // Returned or cancelled orders with money still to refund (ADM-DSH-2, `refundPending=true`).
  { key: 'refundPending', filters: () => ({ refund: true }) },
];

type Data = { rows: OrderSummary[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon';

/**
 * ORD-DSH-1: the orders board of both panels (135:47501 and its states). Vendors get their own orders (the API scopes
 * them); admins get every order and a store filter. New orders arrive live (`live`: pushed by the server, else polled)
 * and are tinted for a moment.
 */
export function OrdersList({ panel, live }: { panel: OrdersPanel; live: boolean }) {
  const t = useTranslations('orders');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const asked = params.get('q') ?? ''; // from the top bar's search (QA U-24)
  const [search, setSearch] = useState(asked);
  const [q, setQ] = useState(asked);
  useEffect(() => setSearch(asked), [asked]);
  const [status, setStatus] = useState<OrderStatus | ''>(params.get('view') === 'failed' ? 'delivery_failed' : ''); // «التوصيل» › failed deliveries
  const [method, setMethod] = useState<PaymentMethod | ''>('');
  const [vendorId, setVendorId] = useState('');
  const [date, setDate] = useState('');
  const [refund, setRefund] = useState(false);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<Data>('loading');
  // The feed runs once a list has loaded, and stops while the board shows «coming soon» or «not allowed».
  const [feeding, setFeeding] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [announce, setAnnounce] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim().slice(0, 100)), 300);
    return () => clearTimeout(id);
  }, [search]);
  const canStores = useCan('vendors');
  const stores = panel === 'admin' && canStores; // without vendors the store filter is hidden, not refused (QA U-22)
  useEffect(() => {
    if (stores) loadAll<Vendor>('admin', '/api/admin/vendors?status=active').then(setVendors, () => {});
  }, [stores]);

  const key = `${status}|${method}|${vendorId}|${date}|${q}|${refund}`;
  const cursors = paging.key === key ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key, cursors: next });
  const cursor = cursors[cursors.length - 1];
  // Only the latest request may set the list: a quiet live reload under old filters must not overwrite newer results.
  const latest = useRef(0);
  const load = useCallback(
    async (quiet = false) => {
      const req = ++latest.current;
      if (!quiet) setData('loading');
      const query = new URLSearchParams({ ...(status && { status }), ...(method && { paymentMethod: method }), ...(vendorId && { vendorId }), ...(date && { fulfilmentDate: date }), ...(q && { q }), ...(refund && { refundPending: 'true' }), ...(cursor && { cursor }) });
      try {
        const p = await panelFetch<Page<OrderSummary>>(panel, `/api/${panel}/orders?${query}`);
        if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
        setFeeding(true);
      } catch (e) {
        const state = failedState(e);
        if (state !== 'error') setFeeding(false);
        if (!quiet && req === latest.current) setData(state);
      }
    },
    [panel, status, method, vendorId, date, q, refund, cursor],
  );
  useEffect(() => void load(), [load]);

  // Live inserts and hints: on the first page the list reloads quietly (so the filters still apply) and the new row
  // is tinted. Bursts collapse into one reload: a trailing 1.5 s debounce, so ten events are ten tints, one read.
  const onFirstPage = useRef(true);
  onFirstPage.current = cursors.length === 1;
  const reload = useRef(load);
  reload.current = load;
  const bump = useRef<ReturnType<typeof setTimeout>>(undefined);
  const debouncedReload = () => {
    clearTimeout(bump.current);
    bump.current = setTimeout(() => void reload.current(true), 1_500);
  };
  useEffect(() => {
    if (!feeding) return;
    const feed = live ? streamFeed(panel) : pollFeed(panel);
    const stop = feed.subscribe(
      (o) => {
        setAnnounce(t('fresh', { number: o.number }));
        if (!onFirstPage.current) return;
        setFresh((s) => new Set(s).add(o.id));
        setTimeout(() => setFresh((s) => (s.delete(o.id), new Set(s))), 6000);
        debouncedReload();
      },
      undefined,
      // A committed change elsewhere (or a resync): the page reloads quietly, without the new-order tint.
      () => debouncedReload(),
    );
    const resume = () => debouncedReload();
    window.addEventListener('focus', resume);
    const visible = () => { if (document.visibilityState === 'visible') resume(); };
    document.addEventListener('visibilitychange', visible);
    return () => {
      stop();
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [panel, live, t, feeding]);
  useEffect(() => () => clearTimeout(bump.current), []);

  const columns = useMemo<ColumnDef<OrderSummary, unknown>[]>(
    () => [
      {
        id: 'number',
        header: t('cols.number'),
        meta: { width: 154, skeleton: 80 },
        cell: ({ row: { original: o } }) => (
          <RowLink href={`/${panel}/orders/${o.id}`} aria-label={t('open', { number: o.number })} className="text-ember">
            <bdi dir="ltr">{o.number}</bdi>
          </RowLink>
        ),
      },
      { id: 'customer', header: t('cols.customer'), meta: { width: 200, skeleton: 110 }, cell: ({ row }) => row.original.customer.name ?? '—' },
      ...(panel === 'admin'
        ? [{ id: 'vendor', header: t('cols.vendor'), meta: { width: 190, skeleton: 100 }, cell: ({ row }) => nameOf(row.original.vendor.name, locale) } as ColumnDef<OrderSummary, unknown>]
        : []),
      { id: 'status', header: t('cols.status'), meta: { width: 130, skeleton: 80 }, cell: ({ row }) => <Badge type={BADGE[row.original.status]}>{t(`statuses.${row.original.status}`)}</Badge> },
      { id: 'payment', header: t('cols.payment'), meta: { width: 130, skeleton: 80 }, cell: ({ row }) => t(`methods.${row.original.paymentMethod}`) },
      { id: 'amount', header: t('cols.amount'), meta: { width: 130, skeleton: 80 }, cell: ({ row }) => sar(row.original.totalHalalas, locale) },
      // What is still owed back, in the «بانتظار الاسترداد» view only (QA7 V-2).
      ...(refund
        ? [{ id: 'refundLeft', header: t('cols.refundLeft'), meta: { width: 150, skeleton: 80 }, cell: ({ row }) => <span><span className="lg:hidden">{t('cols.refundLeft')} </span>{sar(row.original.refundPendingHalalas ?? 0, locale)}</span> } as ColumnDef<OrderSummary, unknown>]
        : []),
      { id: 'date', header: t('cols.date'), meta: { width: 150, skeleton: 100 }, cell: ({ row }) => dateOf(row.original.fulfilmentDate, locale) },
    ],
    [t, locale, panel, refund],
  );

  const vendorName = vendors.find((v) => v.id === vendorId);
  const applied = [
    ...(status ? [{ key: 'status', label: t('chip.status', { value: t(`statuses.${status}`) }), onRemove: () => setStatus('') }] : []),
    ...(vendorId ? [{ key: 'vendor', label: t('chip.vendor', { value: vendorName ? nameOf(vendorName.name, locale) : '' }), onRemove: () => setVendorId('') }] : []),
    ...(method ? [{ key: 'method', label: t('chip.method', { value: t(`methods.${method}`) }), onRemove: () => setMethod('') }] : []),
    ...(date ? [{ key: 'date', label: t('chip.date', { value: dateOf(date, locale) }), onRemove: () => setDate('') }] : []),
    ...(refund ? [{ key: 'refund', label: t('views.refundPending'), onRemove: () => setRefund(false) }] : []),
  ];
  const filtered = applied.length > 0 || q !== '';
  const clear = () => {
    setSearch('');
    setStatus('');
    setMethod('');
    setVendorId('');
    setDate('');
    setRefund(false);
  };
  const empty = data !== 'loading' && typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;

  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb')}
        title={t('title')}
        actions={
          <>
            <Link href={`/${panel}/orders/board`} className={buttonVariants({ variant: panel === 'vendor' ? 'primary' : 'secondary' })}>{t('board.open')}</Link>
            {panel === 'admin' && <Button variant="secondary" onClick={() => setExporting(true)}>{t('export')}</Button>}
          </>
        }
      />
      {panel === 'admin' && <ExportDialog open={exporting} onOpenChange={setExporting} status={status} vendorId={vendorId} />}
      <p aria-live="polite" className="sr-only">{announce}</p>
      {data === 'loading' && !filtered ? (
        // 135:48111: the panel loading body, before the first answer.
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel={panel} />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : empty && !filtered ? (
        <StateCard kind="orders" title={t('empty.noneTitle')} body={t('empty.noneBody')} />
      ) : (
        <>
          {panel === 'admin' && (
            // ADM-DSH-2 saved views (no frame): each sets the filters below; the active one is the filters it sets.
            <div role="group" aria-label={t('views.label')} className="flex flex-wrap gap-s8">
              {VIEWS.map((v) => {
                const f = v.filters(riyadhToday());
                const active = (f.status ?? '') === status && (f.method ?? '') === method && (f.date ?? '') === date && !!f.refund === refund && !vendorId && !q;
                return (
                  <Chip key={v.key} type="button"
                    onClick={() => { setSearch(''); setVendorId(''); setStatus(f.status ?? ''); setMethod(f.method ?? ''); setDate(f.date ?? ''); setRefund(!!f.refund); }}
                    selected={active} className="h-11 gap-s8">
                    {t(`views.${v.key}`)}
                  </Chip>
                );
              })}
            </div>
          )}
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('search')} clearLabel={t('clear')} applied={applied}>
            <Select aria-label={t('status')} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | '')} className="flex-1">
              <option value="">{t('status')}</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{t(`statuses.${s}`)}</option>
              ))}
            </Select>
            {stores && (
              <Select aria-label={t('vendor')} value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="flex-1">
                <option value="">{t('vendor')}</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{nameOf(v.name, locale)}</option>
                ))}
              </Select>
            )}
            <Select aria-label={t('method')} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod | '')} className="min-w-[170px] flex-1">
              <option value="">{t('method')}</option>
              {METHODS.map((m) => (
                <option key={m} value={m}>{t(`methods.${m}`)}</option>
              ))}
            </Select>
            {/* 135:47501: «calendar-blank» at the start, then «التاريخ» (or the date). */}
            <DatePicker aria-label={t('date')} placeholder={t('date')} value={date} onChange={setDate} className="shrink-0" />
          </FiltersBar>
          {empty ? (
            // 135:48353 under the filters, so a search that finds nothing keeps its field and chips.
            <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} action={<Button variant="secondary" onClick={clear}>{t('empty.action')}</Button>} />
          ) : (
            <DataTable
              mobileCells={{
                number: 'max-lg:order-1 max-lg:text-label-m',
                status: 'max-lg:order-2 max-lg:justify-end',
                customer: 'max-lg:order-3 max-lg:text-body-m max-lg:font-bold max-lg:text-ink',
                amount: 'max-lg:order-4 max-lg:justify-end max-lg:text-label-m max-lg:text-ink tabular-nums',
                vendor: 'max-lg:order-5',
                payment: panel === 'vendor' ? 'max-lg:order-6' : 'max-lg:order-6 max-lg:justify-end',
                date: panel === 'vendor' ? 'max-lg:order-7 max-lg:justify-end' : 'max-lg:order-7',
                refundLeft: 'max-lg:order-8 max-lg:justify-end tabular-nums',
              }}
              inset
              label={t('title')}
              columns={columns}
              data={typeof data === 'object' ? data.rows : []}
              status={data === 'loading' ? 'loading' : 'ready'}
              loadingRows={7}
              hasPrev={cursors.length > 1}
              hasNext={typeof data === 'object' && !!data.next}
              onPrev={() => setCursors(cursors.slice(0, -1))}
              onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
              rowClassName={(o) => (fresh.has(o.id) ? 'row-new' : undefined)}
              onRowClick={(o) => router.push(`/${panel}/orders/${o.id}`)}
            />
          )}
        </>
      )}
    </>
  );
}
