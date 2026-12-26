'use client';

import { Chip } from '@/components/ui/chip';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FiltersBar } from '@/components/ui/filters-bar';
import { RowLink } from '@/components/ui/row-link';
import { StateCard } from '@/components/ui/state-card';
import { dateOf, nameOf } from '@/features/orders/format';
import { useRouter } from '@/i18n/navigation';
import { longDay } from '@/lib/calendar';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { FEATURE_DISABLED, type OccasionCounts, type OccasionPage, type OccasionRow, type Status, STATUSES } from './types';

export const STATUS_BADGE: Record<Status, BadgeType> = {
  needs_quote: 'warning', quoted: 'info', accepted: 'brand', deposit_paid: 'brand', scheduled: 'success', fulfilled: 'success', cancelled: 'danger', expired: 'neutral',
};

const TABS = ['', ...STATUSES, 'balanceOverdue'] as const;
type Tab = (typeof TABS)[number];

/** «طلبات المناسبات» (Occasions/List of 63-OCC-DES-1) on the contract's queue (§5.2): status tabs with counts, search, event-day range. */
export function OccasionsList() {
  const t = useTranslations('occasions');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [counts, setCounts] = useState<OccasionCounts | null>(null);
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<{ rows: OccasionRow[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon' | 'disabled'>('loading');

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim().slice(0, 100)), 300);
    return () => clearTimeout(id);
  }, [search]);

  const key = `${tab}|${q}|${from}|${to}`;
  const cursors = paging.key === key ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key, cursors: next });
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    const status = tab && tab !== 'balanceOverdue' ? tab : undefined;
    const query = new URLSearchParams({ ...(status && { status }), ...(tab === 'balanceOverdue' && { balanceOverdue: 'true' }), ...(q && { q }), ...(from && { from }), ...(to && { to }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<OccasionPage>('admin', `/api/admin/occasions?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'disabled' : failedState(e));
    }
  }, [tab, q, from, to, cursor]);
  useEffect(() => void load(), [load]);
  const loadCounts = useCallback(() => {
    panelFetch<OccasionCounts>('admin', '/api/admin/occasions/counts').then(setCounts, () => setCounts(null));
  }, []);
  useEffect(loadCounts, [loadCounts]);

  const columns = useMemo<ColumnDef<OccasionRow, unknown>[]>(
    () => [
      {
        id: 'number',
        header: t('cols.number'),
        meta: { width: 120, skeleton: 70 },
        cell: ({ row: { original: o } }) => (
          <RowLink href={`/admin/occasions/${o.id}`} aria-label={t('open', { number: o.number })} className="text-label-m text-ember">
            <bdi dir="ltr">{o.number}</bdi>
          </RowLink>
        ),
      },
      {
        id: 'customer',
        header: t('cols.customer'),
        meta: { width: 190, skeleton: 110 },
        cell: ({ row: { original: o } }) => (
          <span className="flex flex-col">
            {o.customer.name}
            <bdi dir="ltr" className="text-caption text-ink-2">{o.customer.phone}</bdi>
          </span>
        ),
      },
      { id: 'occasion', header: t('cols.occasion'), meta: { width: 130, skeleton: 70 }, cell: ({ row }) => nameOf(row.original.type.name, locale) },
      { id: 'day', header: t('cols.day'), meta: { width: 230, skeleton: 90 }, cell: ({ row }) => longDay(row.original.eventDate, locale) },
      { id: 'city', header: t('cols.city'), meta: { width: 110, skeleton: 60 }, cell: ({ row }) => (row.original.city ? nameOf(row.original.city, locale) : '—') },
      { id: 'total', header: t('cols.total'), meta: { width: 140, skeleton: 80 }, cell: ({ row }) => sar(row.original.totalHalalas, locale) },
      {
        id: 'status',
        header: t('cols.status'),
        meta: { width: 170, skeleton: 80 },
        cell: ({ row: { original: o } }) => (
          <span className="flex flex-wrap gap-s4">
            <Badge type={STATUS_BADGE[o.status]}>{t(`statuses.${o.status}`)}</Badge>
            {o.balanceOverdue && <Badge type="danger">{t('overdue')}</Badge>}
          </span>
        ),
      },
    ],
    [t, locale],
  );

  const applied = [
    ...(from ? [{ key: 'from', label: t('chip.from', { value: dateOf(from, locale) }), onRemove: () => setFrom('') }] : []),
    ...(to ? [{ key: 'to', label: t('chip.to', { value: dateOf(to, locale) }), onRemove: () => setTo('') }] : []),
  ];
  const filtered = applied.length > 0 || q !== '' || tab !== '';
  const clear = () => {
    setSearch('');
    setFrom('');
    setTo('');
    setTab('');
  };
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;
  const count = (k: Tab) => (counts ? (k === '' ? STATUSES.reduce((n, s) => n + counts[s], 0) : counts[k]) : null);

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      {data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'disabled' ? (
        <StateCard kind="soon" title={t('disabled.title')} body={t('disabled.body')} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => { void load(); loadCounts(); }}>{ts('error.action')}</Button>} />
      ) : empty && !filtered ? (
        <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} />
      ) : (
        <>
          <div role="tablist" aria-label={t('tabsLabel')} className="flex flex-wrap gap-s8">
            {TABS.map((k) => {
              const n = count(k);
              const active = k === tab;
              return (
                <Chip key={k || 'all'} type="button" role="tab" aria-selected={active} onClick={() => setTab(k)}
                  selected={active} className="h-11 gap-s8">
                  {k === '' ? t('tabs.all') : k === 'balanceOverdue' ? t('tabs.balanceOverdue') : t(`statuses.${k}`)}
                  {n !== null && <span className={cn('min-w-5 rounded-sm px-s4 text-caption tabular-nums', active ? 'bg-gold text-ink' : 'bg-sand text-ink-2')}>{n}</span>}
                </Chip>
              );
            })}
          </div>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('search')} clearLabel={t('clear')} applied={applied}>
            <DatePicker aria-label={t('from')} placeholder={t('from')} value={from} onChange={setFrom} className="shrink-0" />
            <DatePicker aria-label={t('to')} placeholder={t('to')} value={to} min={from || undefined} onChange={setTo} className="shrink-0" />
          </FiltersBar>
          {empty ? (
            <StateCard kind="search" title={ts('noResults.title')} body={ts('noResults.body')} action={<Button variant="secondary" onClick={clear}>{ts('noResults.action')}</Button>} />
          ) : (
            <DataTable
              mobileCells={{
                number: 'max-lg:order-1',
                total: 'max-lg:order-2 max-lg:justify-end',
                status: 'max-lg:order-3 max-lg:col-span-2',
                customer: 'max-lg:order-4 max-lg:col-span-2',
                occasion: 'max-lg:order-5',
                city: 'max-lg:order-6 max-lg:justify-end',
                day: 'max-lg:order-7 max-lg:col-span-2',
              }}
              inset
              label={t('title')}
              columns={columns}
              data={typeof data === 'object' ? data.rows : []}
              status={data === 'loading' ? 'loading' : 'ready'}
              loadingRows={5}
              hasPrev={cursors.length > 1}
              hasNext={typeof data === 'object' && !!data.next}
              onPrev={() => setCursors(cursors.slice(0, -1))}
              onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
              onRowClick={(o) => router.push(`/admin/occasions/${o.id}`)}
            />
          )}
        </>
      )}
    </>
  );
}
