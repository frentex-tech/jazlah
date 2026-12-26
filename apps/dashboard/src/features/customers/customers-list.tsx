'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { FiltersBar } from '@/components/ui/filters-bar';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { RowLink } from '@/components/ui/row-link';
import { useRouter } from '@/i18n/navigation';
import { dayOf } from '@/lib/date';
import { sar } from '@/lib/money';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { CUSTOMER_STATUSES, type CustomerPage, type CustomerStatus, type CustomerSummary } from './types';

/**
 * «العملاء» (135:50429 and its states 135:50666 filled, 135:50967 loading, 135:51194 empty, 135:51466 error, 135:51698
 * not allowed). Filters: status and a search by name or mobile. Agreed differences (not in the contract): no city
 * column, no store, payment or date filters, no «إضافة عميل» or export.
 */
export function CustomersList() {
  const t = useTranslations('customers');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<CustomerStatus | ''>('');
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<{ rows: CustomerSummary[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim().slice(0, 100)), 300);
    return () => clearTimeout(id);
  }, [search]);
  const key = `${status}|${q}`;
  const cursors = paging.key === key ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key, cursors: next });
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<CustomerPage>('admin', `/api/admin/customers?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...(cursor && { cursor }) })}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [status, q, cursor]);
  useEffect(() => void load(), [load]);

  const columns = useMemo<ColumnDef<CustomerSummary, unknown>[]>(
    () => [
      { id: 'name', header: t('cols.name'), meta: { width: 220, skeleton: 120 }, cell: ({ row: { original: c } }) => <RowLink href={`/admin/customers/${c.id}`} className="text-label-m text-ink">{c.name ?? t('unnamed')}</RowLink> },
      { id: 'phone', header: t('cols.phone'), meta: { width: 170, skeleton: 100 }, cell: ({ row }) => <bdi dir="ltr">{row.original.phone}</bdi> },
      { id: 'orders', header: t('cols.orders'), meta: { width: 110, skeleton: 30 }, cell: ({ row }) => row.original.ordersCount },
      { id: 'spent', header: t('cols.spent'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => sar(row.original.totalSpentHalalas, locale) },
      { id: 'last', header: t('cols.last'), meta: { width: 160, skeleton: 90 }, cell: ({ row }) => (row.original.lastOrderAt ? dayOf(row.original.lastOrderAt, locale) : '—') },
      { id: 'status', header: t('cols.status'), meta: { width: 130, skeleton: 70 }, cell: ({ row }) => <Badge type={row.original.status === 'blocked' ? 'danger' : 'success'}>{t(`statuses.${row.original.status}`)}</Badge> },
    ],
    [t, locale],
  );

  const applied = status ? [{ key: 'status', label: t('chip.status', { value: t(`statuses.${status}`) }), onRemove: () => setStatus('') }] : [];
  const filtered = applied.length > 0 || q !== '';
  const clear = () => {
    setSearch('');
    setStatus('');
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
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        <>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('search')} clearLabel={t('clear')} applied={applied}>
            <Select aria-label={t('status')} value={status} onChange={(e) => setStatus(e.target.value as CustomerStatus | '')} className="flex-1">
              <option value="">{t('status')}</option>
              {CUSTOMER_STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
            </Select>
          </FiltersBar>
          {empty ? (
            <StateCard kind="search" title={t(filtered ? 'empty.title' : 'empty.noneTitle')} body={t(filtered ? 'empty.body' : 'empty.noneBody')}
              action={filtered ? <Button variant="secondary" onClick={clear}>{t('empty.action')}</Button> : undefined} />
          ) : (
            <DataTable
              mobileLabels={['orders','last']}
              mobileCells={{
                name: 'max-lg:order-1',
                status: 'max-lg:order-2 max-lg:justify-end',
                phone: 'max-lg:order-3',
                spent: 'max-lg:order-4 max-lg:justify-end',
                orders: 'max-lg:order-5 max-lg:col-span-2',
                last: 'max-lg:order-6 max-lg:col-span-2',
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
              onRowClick={(c) => router.push(`/admin/customers/${c.id}`)}
            />
          )}
        </>
      )}
    </>
  );
}
