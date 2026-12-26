'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FiltersBar } from '@/components/ui/filters-bar';
import { RowLink } from '@/components/ui/row-link';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { Tabs } from '@/components/ui/tabs';
import { dateOf } from '@/features/orders/format';
import { useRouter } from '@/i18n/navigation';
import { since } from '@/lib/date';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { FeedTabs, STATUS_TABS } from './feed-tabs';
import { ReportQuerySchema } from './schema';
import { isBadCursor } from './list-query';
import { useListQuery, useSearchField } from './use-list-query';
import { FEATURE_DISABLED, type Page, REPORT_REASONS, REPORT_TABS, type ReportCounts, type ReportReason, type ReportRow, type ReportTab, nameOr, reportBadge } from './types';

/**
 * «بلاغات المحادثات» (131-46679) on moderation.md §5.4: conversation reports only, the status as tabs (جديدة first),
 * search by number or name, reason and report-day filters. «المدينة» is left out: no admin cities endpoint (feed.md D-3).
 */
export function ReportsList() {
  const t = useTranslations('feed.reports');
  const tf = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const ok = (k: 'status' | 'reason' | 'from' | 'to' | 'q') => (v: string) => ReportQuerySchema.shape[k].safeParse(v).success;
  const { view, set, cursors, setCursors } = useListQuery(
    { tab: 'open', reason: '', from: '', to: '', q: '' },
    { tab: ok('status'), reason: ok('reason'), from: ok('from'), to: ok('to'), q: ok('q') },
  );
  const { from, to, q } = view;
  const tab = view.tab as ReportTab;
  const reason = view.reason as ReportReason | '';
  const [search, setSearch] = useSearchField(q, set);
  const setTab = (v: ReportTab) => set({ tab: v });
  const setReason = (v: ReportReason | '') => set({ reason: v });
  const setFrom = (v: string) => set({ from: v });
  const setTo = (v: string) => set({ to: v });
  const [counts, setCounts] = useState<ReportCounts['conversation'] | null>(null);
  const [data, setData] = useState<{ rows: ReportRow[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');


  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    const query = new URLSearchParams({ targetType: 'conversation', status: tab, ...(q && { q }), ...(reason && { reason }), ...(from && { from }), ...(to && { to }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<Page<ReportRow>>('admin', `/api/admin/feed/reports?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req !== latest.current) return;
      if (cursor && e instanceof ApiError && isBadCursor(e.code, e.details)) return setCursors([undefined]);
      setData(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'missing' : failedState(e));
    }
  }, [tab, q, reason, from, to, cursor, setCursors]);
  useEffect(() => void load(), [load]);
  const loadCounts = useCallback(() => {
    panelFetch<ReportCounts>('admin', '/api/admin/feed/reports/counts').then((c) => setCounts(c.conversation), () => setCounts(null));
  }, []);
  useEffect(loadCounts, [loadCounts]);

  const columns = useMemo<ColumnDef<ReportRow, unknown>[]>(
    () => [
      { id: 'reason', header: t('cols.reason'), meta: { width: 180, skeleton: 110 }, cell: ({ row }) => tf(`reasons.${row.original.reason}`) },
      {
        id: 'conversation',
        header: t('cols.conversation'),
        meta: { width: 230, skeleton: 140 },
        cell: ({ row: { original: r } }) => {
          // One line as in the frame (230px, D4-14): cut with an ellipsis, the whole names in the tooltip.
          const v = t('between', { reporter: nameOr(tf, r.reporter.name), reported: nameOr(tf, r.reportedUser.name) });
          return <span className="truncate" title={v}>{v}</span>;
        },
      },
      { id: 'post', header: t('cols.post'), meta: { width: 210, skeleton: 110 }, cell: ({ row }) => row.original.context.title },
      { id: 'reporter', header: t('cols.reporter'), meta: { width: 140, skeleton: 90 }, cell: ({ row }) => nameOr(tf, row.original.reporter.name) },
      { id: 'time', header: t('cols.time'), meta: { width: 100, skeleton: 60 }, cell: ({ row }) => since(row.original.createdAt, locale) },
      {
        id: 'status',
        header: t('cols.status'),
        meta: { width: 110, skeleton: 60 },
        cell: ({ row }) => {
          const b = reportBadge(row.original.status);
          return <Badge type={b.type}>{tf(`reportStatus.${b.key}`)}</Badge>;
        },
      },
      {
        id: 'open',
        header: '',
        meta: { width: 110, skeleton: 50 },
        cell: ({ row: { original: r } }) => (
          <RowLink href={`/admin/feed/reports/${r.id}`} aria-label={t('openLabel', { number: r.number })} className={buttonVariants({ variant: 'secondary', size: 'S' })}>
            {t('open')}
          </RowLink>
        ),
      },
    ],
    [t, tf, locale],
  );

  const applied = [
    ...(reason ? [{ key: 'reason', label: t('chip.reason', { value: tf(`reasons.${reason}`) }), onRemove: () => setReason('') }] : []),
    ...(from ? [{ key: 'from', label: t('chip.from', { value: dateOf(from, locale) }), onRemove: () => setFrom('') }] : []),
    ...(to ? [{ key: 'to', label: t('chip.to', { value: dateOf(to, locale) }), onRemove: () => setTo('') }] : []),
  ];
  const filtered = applied.length > 0 || q !== '';
  const clear = () => {
    setSearch('');
    set({ q: '', reason: '', from: '', to: '' });
  };
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <FeedTabs current="reports" />
      {data === 'denied' ? (
        <StateCard kind="denied" title={t('denied.title')} body={t('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'missing' ? (
        <StateCard kind="search" title={ts('notFound.title')} body={ts('notFound.body')} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : (
        <>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('search')} searchPlaceholder={t('searchShort')} searchWidth={280} clearLabel={tf('clear')} applied={applied}>
            <Select aria-label={t('reason')} value={reason} onChange={(e) => setReason(e.target.value as ReportReason | '')} className="flex-1">
              <option value="">{t('reason')}</option>
              {REPORT_REASONS.map((r) => <option key={r} value={r}>{tf(`reasons.${r}`)}</option>)}
            </Select>
            <DatePicker aria-label={t('from')} placeholder={t('from')} value={from} onChange={setFrom} className="shrink-0" />
            <DatePicker aria-label={t('to')} placeholder={t('to')} value={to} min={from || undefined} onChange={setTo} className="shrink-0" />
          </FiltersBar>
          <div className={STATUS_TABS}>
            <Tabs
              label={t('tabsLabel')}
              value={tab}
              onChange={setTab}
              tabs={REPORT_TABS.map((k) => ({ key: k, label: counts ? t('tabCount', { label: t(`tabs.${k}`), count: counts[k] }) : t(`tabs.${k}`) }))}
            />
          </div>
          {data === 'error' ? (
            <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => { void load(); loadCounts(); }}>{tf('retry')}</Button>} />
          ) : empty ? (
            filtered ? (
              <StateCard kind="search" title={t('empty.title')} body={t('empty.body')} action={<Button variant="secondary" onClick={clear}>{t('empty.action')}</Button>} />
            ) : (
              <StateCard kind="search" title={t('empty.noneTitle')} body={t('empty.noneBody')} />
            )
          ) : (
            <DataTable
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
              onRowClick={(r) => router.push(`/admin/feed/reports/${r.id}`)}
            />
          )}
        </>
      )}
    </>
  );
}
