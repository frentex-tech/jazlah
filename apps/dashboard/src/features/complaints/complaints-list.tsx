'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FiltersBar } from '@/components/ui/filters-bar';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { RowLink } from '@/components/ui/row-link';
import type { Vendor } from '@/features/admin-vendors/types';
import { loadAll } from '@/features/catalog/client';
import { dateOf, nameOf } from '@/features/orders/format';
import { useRouter } from '@/i18n/navigation';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { COMPLAINT_STATUSES, type Complaint, type ComplaintPage, type ComplaintStatus, type Priority } from './types';
import { useCan } from '@/features/staff/me-context';

export const STATUS_BADGE: Record<ComplaintStatus, BadgeType> = { pending: 'warning', resolved: 'success', rejected: 'neutral' };
export const PRIORITY_BADGE: Record<Priority, BadgeType> = { urgent: 'danger', normal: 'neutral' };

/** «ساعتان» / «2 hours»: how long ago, in the largest whole unit. */
export function since(iso: string, locale: string, now = Date.now()) {
  const fmt = new Intl.RelativeTimeFormat(locale === 'en' ? 'en' : 'ar', { numeric: 'auto', style: 'long' });
  const minutes = Math.round((Date.parse(iso) - now) / 60_000);
  if (Math.abs(minutes) < 60) return fmt.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  return Math.abs(hours) < 24 ? fmt.format(hours, 'hour') : fmt.format(Math.round(hours / 24), 'day');
}

/**
 * CAN-DSH-1: «الشكاوى» queue (135:52705 and its states 135:52918 filled, 135:53191 loading, 135:53388 empty, 135:53630
 * error, 135:53832 not allowed). Filters: status, store, date from, and a search by complaint, order or customer.
 * Agreed differences: no export (no API), and no payment method filter (not part of a complaint).
 */
export function ComplaintsList() {
  const t = useTranslations('complaints');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<ComplaintStatus | ''>('pending');
  const [vendorId, setVendorId] = useState('');
  const [from, setFrom] = useState('');
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<{ rows: Complaint[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim().slice(0, 64)), 300);
    return () => clearTimeout(id);
  }, [search]);
  const stores = useCan('vendors'); // without it the store filter is hidden, not refused (QA U-22)
  useEffect(() => {
    if (stores) loadAll<Vendor>('admin', '/api/admin/vendors?status=active').then(setVendors, () => {});
  }, [stores]);
  const key = `${status}|${vendorId}|${from}|${q}`;
  const cursors = paging.key === key ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key, cursors: next });
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0); // only the newest request sets the list
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    const query = new URLSearchParams({ ...(status && { status }), ...(vendorId && { vendorId }), ...(from && { from }), ...(q && { q }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<ComplaintPage>('admin', `/api/admin/complaints?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [status, vendorId, from, q, cursor]);
  useEffect(() => void load(), [load]);

  const columns = useMemo<ColumnDef<Complaint, unknown>[]>(
    () => [
      {
        id: 'number',
        header: t('cols.number'),
        meta: { width: 135, skeleton: 70 },
        cell: ({ row: { original: c } }) => (
          <RowLink href={`/admin/complaints/${c.id}`} dir="ltr" className="text-body-m text-ember">#{c.number}</RowLink>
        ),
      },
      { id: 'customer', header: t('cols.customer'), meta: { width: 190, skeleton: 110 }, cell: ({ row }) => row.original.customer.name ?? '—' },
      { id: 'order', header: t('cols.order'), meta: { width: 110, skeleton: 60 }, cell: ({ row }) => <bdi dir="ltr">#{row.original.order.number}</bdi> },
      { id: 'reason', header: t('cols.reason'), meta: { width: 230, skeleton: 160 }, cell: ({ row }) => t(`reasons.${row.original.reason}`) },
      { id: 'priority', header: t('cols.priority'), meta: { width: 120, skeleton: 60 }, cell: ({ row }) => <Badge type={PRIORITY_BADGE[row.original.priority]}>{t(`priorities.${row.original.priority}`)}</Badge> },
      { id: 'status', header: t('cols.status'), meta: { width: 130, skeleton: 90 }, cell: ({ row }) => <Badge type={STATUS_BADGE[row.original.status]}>{t(`statuses.${row.original.status}`)}</Badge> },
      { id: 'since', header: t('cols.since'), meta: { width: 184, skeleton: 70 }, cell: ({ row }) => since(row.original.createdAt, locale) },
    ],
    [t, locale],
  );

  const vendor = vendors.find((v) => v.id === vendorId);
  const applied = [
    ...(status ? [{ key: 'status', label: t('chip.status', { value: t(`statuses.${status}`) }), onRemove: () => setStatus('') }] : []),
    ...(vendorId ? [{ key: 'vendor', label: t('chip.vendor', { value: vendor ? nameOf(vendor.name, locale) : '' }), onRemove: () => setVendorId('') }] : []),
    ...(from ? [{ key: 'from', label: t('chip.from', { value: dateOf(from, locale) }), onRemove: () => setFrom('') }] : []),
  ];
  const filtered = applied.length > 0 || q !== '';
  const clear = () => {
    setSearch('');
    setStatus('');
    setVendorId('');
    setFrom('');
  };
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      {data === 'loading' && paging.key === '' && !filtered ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        <>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('search')} clearLabel={t('clear')} applied={applied}>
            <Select aria-label={t('status')} value={status} onChange={(e) => setStatus(e.target.value as ComplaintStatus | '')} className="flex-1">
              <option value="">{t('status')}</option>
              {COMPLAINT_STATUSES.map((s) => (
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
            <DatePicker aria-label={t('from')} placeholder={t('from')} value={from} onChange={setFrom} className="shrink-0" />
          </FiltersBar>
          {empty ? (
            <StateCard
              kind="search"
              title={t(filtered ? 'empty.title' : 'empty.noneTitle')}
              body={t(filtered ? 'empty.body' : 'empty.noneBody')}
              action={filtered ? <Button variant="secondary" onClick={clear}>{t('empty.action')}</Button> : undefined}
            />
          ) : (
            <DataTable
              mobileCells={{
                number: 'max-lg:order-1',
                status: 'max-lg:order-2 max-lg:justify-end',
                customer: 'max-lg:order-3',
                priority: 'max-lg:order-4 max-lg:justify-end',
                reason: 'max-lg:order-5 max-lg:col-span-2',
                order: 'max-lg:order-6',
                since: 'max-lg:order-7 max-lg:justify-end',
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
              onRowClick={(c) => router.push(`/admin/complaints/${c.id}`)}
            />
          )}
        </>
      )}
    </>
  );
}
