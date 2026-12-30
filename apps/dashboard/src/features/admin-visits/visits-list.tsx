'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FiltersBar } from '@/components/ui/filters-bar';
import { Notice } from '@/components/ui/notice';
import { RowLink } from '@/components/ui/row-link';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { isBadCursor } from '@/features/feed/list-query';
import { useListQuery } from '@/features/feed/use-list-query';
import { dateOf, nameOf } from '@/features/orders/format';
import { useRouter } from '@/i18n/navigation';
import { longDay } from '@/lib/calendar';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { feeOf, refundOf, slotOf, STATUS_BADGE } from './format';
import { RANGE_DAYS, rangeOk, VisitQuerySchema } from './schema';
import { type AdminVisit, type AdminVisitPage, FEATURE_DISABLED, STATUSES, type VisitVendorPage } from './types';

const ok = (k: 'vendorId' | 'status' | 'from' | 'to') => (v: string) => VisitQuerySchema.shape[k].safeParse(v).success;

/** «زيارات المزارع» (#168 part B): every booking, `startsAt` ascending (visits.md §5.4), read only (§11). */
export function VisitsList() {
  const t = useTranslations('adminVisits');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const { view, set, cursors, setCursors } = useListQuery(
    { vendorId: '', status: '', from: '', to: '' },
    { vendorId: ok('vendorId'), status: ok('status'), from: ok('from'), to: ok('to') },
  );
  const { vendorId, status, from, to } = view;
  const range = rangeOk(from, to);
  // null: the vendors list is the `settings` area (§5.4) and this staff can't read it, so there is no vendor filter.
  const [vendors, setVendors] = useState<VisitVendorPage['items'] | null>([]);
  const [data, setData] = useState<{ rows: AdminVisit[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon' | 'disabled'>('loading');

  useEffect(() => {
    let live = true;
    (async () => {
      const all: VisitVendorPage['items'] = [];
      let cursor: string | null = '';
      // shortcut: at most 10 pages (about 200 vendors) in the filter; a searchable picker when there are more.
      for (let i = 0; i < 10 && cursor !== null; i++) {
        const p: VisitVendorPage = await panelFetch<VisitVendorPage>('admin', `/api/admin/visits/vendors${cursor ? `?${new URLSearchParams({ cursor })}` : ''}`);
        all.push(...p.items);
        cursor = p.nextCursor;
      }
      return all;
    })().then((all) => live && setVendors(all), () => live && setVendors(null));
    return () => {
      live = false;
    };
  }, []);

  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    if (!rangeOk(from, to)) return setData({ rows: [], next: null });
    setData('loading');
    const query = new URLSearchParams({ ...(vendorId && { vendorId }), ...(status && { status }), ...(from && { from }), ...(to && { to }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<AdminVisitPage>('admin', `/api/admin/visits?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req !== latest.current) return;
      if (cursor && e instanceof ApiError && isBadCursor(e.code, e.details)) return setCursors([undefined]);
      setData(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'disabled' : failedState(e));
    }
  }, [vendorId, status, from, to, cursor, setCursors]);
  useEffect(() => void load(), [load]);

  const columns = useMemo<ColumnDef<AdminVisit, unknown>[]>(
    () => [
      {
        id: 'number',
        header: t('cols.number'),
        meta: { width: 110, skeleton: 70 },
        cell: ({ row: { original: v } }) => (
          <RowLink href={`/admin/visits/${v.id}`} aria-label={t('open', { number: v.number })} className="text-label-m text-ember">
            <bdi dir="ltr">{v.number}</bdi>
          </RowLink>
        ),
      },
      {
        id: 'day',
        header: t('cols.day'),
        meta: { width: 180, skeleton: 120 },
        cell: ({ row: { original: v } }) => (
          <span className="flex flex-col">
            {longDay(v.date, locale)}
            <span className="text-caption text-ink-2">{slotOf(v, locale)}</span>
          </span>
        ),
      },
      {
        id: 'vendor',
        header: t('cols.vendor'),
        meta: { width: 150, skeleton: 90 },
        cell: ({ row: { original: v } }) => (
          <span className="flex flex-wrap items-center gap-s4">
            {nameOf(v.vendor.name, locale)}
            {v.vendor.isPlatform && <Badge type="brand">{t('platform')}</Badge>}
          </span>
        ),
      },
      {
        id: 'customer',
        header: t('cols.customer'),
        meta: { width: 150, skeleton: 100 },
        cell: ({ row: { original: v } }) => (
          // P5U2-4: one line for the name, so name + phone stay inside the fixed row; the full name is the tooltip.
          <span className="flex min-w-0 flex-col">
            <span className="truncate" title={v.customer.name ?? undefined}>{v.customer.name ?? '—'}</span>
            <bdi dir="ltr" className="text-caption text-ink-2">{v.customer.phone}</bdi>
          </span>
        ),
      },
      { id: 'visitors', header: t('cols.visitors'), meta: { width: 90, skeleton: 50 }, cell: ({ row }) => t('visitors', { count: row.original.visitors }) },
      { id: 'fee', header: t('cols.fee'), meta: { width: 110, skeleton: 70 }, cell: ({ row }) => feeOf(row.original.feeHalalas, t, locale) },
      { id: 'payment', header: t('cols.payment'), meta: { width: 100, skeleton: 60 }, cell: ({ row }) => (row.original.paidWith ? t(`paidWith.${row.original.paidWith}`) : '—') },
      {
        id: 'status',
        header: t('cols.status'),
        meta: { width: 170, skeleton: 80 },
        cell: ({ row: { original: v } }) => {
          const refund = refundOf(v);
          return (
            <span className="flex flex-col items-start gap-[2px]">
              <Badge type={STATUS_BADGE[v.status]}>{t(`statuses.${v.status}`)}</Badge>
              {refund && (
                <span className="text-caption text-ink-2">
                  {refund.halalas === 0 ? t('refund.none') : t('refund.amount', { amount: sar(refund.halalas, locale), status: t(`refundStatus.${refund.status ?? 'pending'}`) })}
                </span>
              )}
            </span>
          );
        },
      },
    ],
    [t, locale],
  );

  const vendorName = (id: string) => {
    const v = vendors?.find((x) => x.vendorId === id);
    return v ? nameOf(v.name, locale) : t('vendor');
  };
  const applied = [
    ...(vendorId ? [{ key: 'vendor', label: t('chip.vendor', { value: vendorName(vendorId) }), onRemove: () => set({ vendorId: '' }) }] : []),
    ...(from ? [{ key: 'from', label: t('chip.from', { value: dateOf(from, locale) }), onRemove: () => set({ from: '' }) }] : []),
    ...(to ? [{ key: 'to', label: t('chip.to', { value: dateOf(to, locale) }), onRemove: () => set({ to: '' }) }] : []),
  ];
  const filtered = applied.length > 0 || status !== '';
  const clear = () => set({ vendorId: '', status: '', from: '', to: '' });
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;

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
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        <>
          <div role="tablist" aria-label={t('tabsLabel')} className="flex flex-wrap gap-s8">
            {['', ...STATUSES].map((k) => (
              <Chip key={k || 'all'} type="button" role="tab" aria-selected={k === status} selected={k === status} onClick={() => set({ status: k })} className="h-11">
                {k === '' ? t('all') : t(`statuses.${k}`)}
              </Chip>
            ))}
          </div>
          <FiltersBar clearLabel={t('clear')} applied={applied}>
            {vendors && (
              <Select aria-label={t('vendor')} value={vendorId} onChange={(e) => set({ vendorId: e.target.value })} className="flex-1">
                <option value="">{t('allVendors')}</option>
                {vendors.map((v) => <option key={v.vendorId} value={v.vendorId}>{nameOf(v.name, locale)}</option>)}
              </Select>
            )}
            <DatePicker aria-label={t('from')} placeholder={t('from')} value={from} onChange={(v) => set({ from: v })} className="shrink-0" />
            <DatePicker aria-label={t('to')} placeholder={t('to')} value={to} min={from || undefined} onChange={(v) => set({ to: v })} className="shrink-0" />
          </FiltersBar>
          {!range && <Notice role="alert" text={t('range', { days: RANGE_DAYS })} />}
          {empty ? (
            <StateCard kind="search" title={t('empty.title')} body={filtered ? t('empty.filtered') : t('empty.body')}
              action={filtered && <Button variant="secondary" onClick={clear}>{t('clear')}</Button>} />
          ) : (
            <DataTable
              mobileCells={{
                number: 'max-lg:order-1',
                status: 'max-lg:order-2 max-lg:justify-end',
                day: 'max-lg:order-3 max-lg:col-span-2',
                vendor: 'max-lg:order-4',
                fee: 'max-lg:order-5 max-lg:justify-end',
                customer: 'max-lg:order-6',
                visitors: 'max-lg:order-7 max-lg:justify-end',
                payment: 'max-lg:order-8 max-lg:col-span-2',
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
              onRowClick={(v) => router.push(`/admin/visits/${v.id}`)}
            />
          )}
        </>
      )}
    </>
  );
}
