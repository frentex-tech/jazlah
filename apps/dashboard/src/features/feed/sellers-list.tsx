'use client';

// No Figma frame (moderation.md §5.2, manager decision): built on the stores list pattern (admin-vendors/vendors-list.tsx):
// FiltersBar search, status Tabs, DataTable, StateCard states.
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { FiltersBar } from '@/components/ui/filters-bar';
import { RowLink } from '@/components/ui/row-link';
import { StateCard } from '@/components/ui/state-card';
import { Tabs } from '@/components/ui/tabs';
import { useRouter } from '@/i18n/navigation';
import { dayOf } from '@/lib/date';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { formatNational } from '@/lib/phone';
import { FeedTabs, STATUS_TABS } from './feed-tabs';
import { ApplicationQuerySchema } from './schema';
import { isBadCursor } from './list-query';
import { useListQuery, useSearchField } from './use-list-query';
import { APPLICATION_STATUSES, FEATURE_DISABLED, type ApplicationStatus, type Page, type SellerApplication, type SellerApplicationCounts, nameOr } from './types';

export const APPLICATION_BADGE: Record<ApplicationStatus, BadgeType> = { pending: 'warning', approved: 'success', rejected: 'danger' };
/** «+966 50 000 0001», as the login screen shows a number; anything else as it came. */
export const phoneOf = (p: string) => (p.startsWith('+966') ? `+966 ${formatNational(p.slice(4))}` : p);
/** A mobile number, or «غير مضاف» when the API has none (`phone: null`). */
export function Phone({ value, className }: { value: string | null; className?: string }) {
  const t = useTranslations('feed');
  return value ? <bdi dir="ltr" className={className}>{phoneOf(value)}</bdi> : <span className={className}>{t('fallback.notAdded')}</span>;
}
export { searchOf } from './use-list-query';

/** «طلبات البائعين»: the seller applications (GET /v1/admin/feed/seller-applications), pending first by default. */
export function SellersList() {
  const t = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const { view, set, cursors, setCursors } = useListQuery(
    { tab: 'pending', q: '' },
    { tab: (v) => ApplicationQuerySchema.shape.status.safeParse(v).success, q: (v) => ApplicationQuerySchema.shape.q.safeParse(v).success },
  );
  const tab = view.tab as ApplicationStatus;
  const { q } = view;
  const setTab = (v: ApplicationStatus) => set({ tab: v });
  const [search, setSearch] = useSearchField(q, set);
  const [data, setData] = useState<{ rows: SellerApplication[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');

  const cursor = cursors[cursors.length - 1];
  // Only the latest request may set the list: a slow answer under old filters must not overwrite newer results.
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    const query = new URLSearchParams({ status: tab, ...(q && { q }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<Page<SellerApplication>>('admin', `/api/admin/feed/seller-applications?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req !== latest.current) return;
      if (cursor && e instanceof ApiError && isBadCursor(e.code, e.details)) return setCursors([undefined]);
      setData(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'missing' : failedState(e));
    }
  }, [tab, q, cursor, setCursors]);
  useEffect(() => void load(), [load]);
  // P4U-8: each status tab with its count; a failed count only leaves the tabs without numbers.
  const [counts, setCounts] = useState<SellerApplicationCounts | null>(null);
  useEffect(() => {
    panelFetch<SellerApplicationCounts>('admin', '/api/admin/feed/seller-applications/counts').then(setCounts, () => setCounts(null));
  }, []);

  const columns = useMemo<ColumnDef<SellerApplication, unknown>[]>(
    () => [
      {
        id: 'applicant',
        header: t('sellers.cols.applicant'),
        meta: { width: 190, skeleton: 120 }, // grows into the spare width; 190 keeps the outlined «مراجعة» (D4-13) inside the row at 1440
        cell: ({ row: { original: a } }) => (
          <span className="flex flex-col">
            <span className="text-label-m text-ink">{nameOr(t, a.applicant.name)}</span>
            <Phone value={a.applicant.phone} className="text-caption text-ink-2" />
          </span>
        ),
      },
      { id: 'business', header: t('sellers.cols.business'), meta: { width: 220, skeleton: 110 }, cell: ({ row }) => row.original.businessName },
      {
        id: 'cr',
        header: t('sellers.cols.cr'),
        meta: { width: 150, skeleton: 90 },
        cell: ({ row }) => (row.original.crNumber ? <bdi dir="ltr">{row.original.crNumber}</bdi> : t('sellers.noCr')),
      },
      { id: 'city', header: t('sellers.cols.city'), meta: { width: 120, skeleton: 70 }, cell: ({ row }) => row.original.city },
      { id: 'date', header: t('sellers.cols.date'), meta: { width: 150, skeleton: 100 }, cell: ({ row }) => dayOf(row.original.createdAt, locale) },
      {
        id: 'status',
        header: t('sellers.cols.status'),
        meta: { width: 140, skeleton: 90 },
        cell: ({ row }) => <Badge type={APPLICATION_BADGE[row.original.status]}>{t(`applicationStatus.${row.original.status}`)}</Badge>,
      },
      {
        id: 'review',
        header: t('sellers.cols.action'),
        meta: { width: 110, skeleton: 70 },
        cell: ({ row: { original: a } }) => (
          <RowLink href={`/admin/feed/sellers/${a.id}`} aria-label={t('sellers.open', { name: nameOr(t, a.applicant.name) })} className={buttonVariants({ variant: 'secondary', size: 'S' })}>
            {t('sellers.review')}
          </RowLink>
        ),
      },
    ],
    [t, locale],
  );

  const filtered = q !== '';
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;
  const card = 'h-[360px]';

  return (
    <>
      <PageHeader breadcrumb={t('sellers.breadcrumb')} title={t('sellers.title')} />
      <FeedTabs current="sellers" />
      {data === 'denied' ? (
        <StateCard kind="denied" className={card} title={t('sellers.denied.title')} body={t('sellers.denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'missing' ? (
        <StateCard kind="search" className={card} title={ts('notFound.title')} body={ts('notFound.body')} />
      ) : (
        <>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('sellers.search')} searchPlaceholder={t('sellers.searchShort')} searchWidth={320} clearLabel={t('clear')} />
          <div className={STATUS_TABS}>
            <Tabs
              tabs={APPLICATION_STATUSES.map((k) => ({ key: k, label: counts ? t('sellers.tabCount', { label: t(`applicationStatus.${k}`), count: counts[k] }) : t(`applicationStatus.${k}`) }))}
              value={tab}
              onChange={setTab}
              label={t('sellers.tabsLabel')}
              controls="sellers-table"
              idPrefix="sellers-tab"
            />
          </div>
          <div id="sellers-table" role="tabpanel" aria-labelledby={`sellers-tab-${tab}`} className="w-full">
            {data === 'soon' ? (
              <StateCard kind="soon" className={card} title={ts('soon.title')} body={ts('soon.body')} />
            ) : data === 'error' ? (
              <StateCard kind="error" className={card} title={t('sellers.error.title')} body={t('sellers.error.body')} action={<Button onClick={() => void load()}>{t('retry')}</Button>} />
            ) : empty ? (
              <StateCard
                kind="search"
                className={card}
                title={filtered ? t('sellers.empty.filteredTitle') : t(`sellers.empty.${tab}`)}
                body={filtered ? t('sellers.empty.filteredBody') : t('sellers.empty.body')}
                action={filtered && <Button variant="secondary" onClick={() => setSearch('')}>{ts('noResults.action')}</Button>}
              />
            ) : (
              <DataTable
                tall
                label={t('sellers.title')}
                columns={columns}
                data={typeof data === 'object' ? data.rows : []}
                status={data === 'loading' ? 'loading' : 'ready'}
                loadingRows={6}
                hasPrev={cursors.length > 1}
                hasNext={typeof data === 'object' && !!data.next}
                onPrev={() => setCursors(cursors.slice(0, -1))}
                onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
                onRowClick={(a) => router.push(`/admin/feed/sellers/${a.id}`)}
              />
            )}
          </div>
        </>
      )}
    </>
  );
}
