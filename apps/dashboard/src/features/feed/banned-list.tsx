'use client';

// No Figma frame (moderation.md §5.5, manager decision): built on the list pattern (occasions/occasions-list.tsx):
// FiltersBar search, DataTable, StateCard states, with a ConfirmDialog for «رفع الإيقاف» per row.
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { FiltersBar } from '@/components/ui/filters-bar';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { Link } from '@/i18n/navigation';
import { dayOf } from '@/lib/date';
import { ApiError, PERMISSION_DENIED, failedState, panelFetch } from '@/lib/panel-fetch';
import { FeedTabs } from './feed-tabs';
import { BannedQuerySchema } from './schema';
import { Phone } from './sellers-list';
import { isBadCursor } from './list-query';
import { useListQuery, useSearchField } from './use-list-query';
import { FEATURE_DISABLED, FEED_CHANGED, type BanState, type Page, nameOr } from './types';

/** «المستخدمون الموقوفون»: GET /v1/admin/feed/banned-users, newest ban first; «رفع الإيقاف» posts the unban. */
export function BannedList() {
  const t = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const { view: { q }, set, cursors, setCursors } = useListQuery({ q: '' }, { q: (v) => BannedQuerySchema.shape.q.safeParse(v).success });
  const [search, setSearch] = useSearchField(q, set);
  const [data, setData] = useState<{ rows: BanState[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');
  const [unban, setUnban] = useState<BanState | null>(null);
  const [busy, setBusy] = useState(false);

  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async (quiet = false) => {
    const req = ++latest.current;
    if (!quiet) setData('loading');
    const query = new URLSearchParams({ ...(q && { q }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<Page<BanState>>('admin', `/api/admin/feed/banned-users?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req !== latest.current) return;
      if (cursor && e instanceof ApiError && isBadCursor(e.code, e.details)) return setCursors([undefined]);
      setData(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'missing' : failedState(e));
    }
  }, [q, cursor, setCursors]);
  useEffect(() => void load(), [load]);

  async function confirmUnban() {
    if (!unban) return;
    setBusy(true);
    try {
      await panelFetch<BanState>('admin', `/api/admin/feed/users/${unban.id}/unban`, { method: 'POST', body: '{}' });
      toast('success', t('banned.toast.unbanned', { name: nameOr(t, unban.name) }));
      window.dispatchEvent(new Event(FEED_CHANGED));
      void load(true);
    } catch (e) {
      const c = e instanceof ApiError ? e.code : '';
      if (c === PERMISSION_DENIED) return setData('denied');
      if (c === FEATURE_DISABLED) return setData('missing');
      // FEED_BAN_UNCHANGED: already lifted elsewhere; the API's message, and the list as it is now.
      toast('error', c === 'FEED_BAN_UNCHANGED' ? ((e as ApiError).serverMessage ?? t('banned.toast.unchanged')) : t('banned.toast.failed'));
      if (c === 'FEED_BAN_UNCHANGED') void load(true);
    } finally {
      setBusy(false);
      setUnban(null);
    }
  }

  const columns = useMemo<ColumnDef<BanState, unknown>[]>(
    () => [
      {
        id: 'user',
        header: t('banned.cols.user'),
        meta: { width: 230, skeleton: 120 },
        cell: ({ row: { original: u } }) => (
          <span className="flex flex-col">
            <span className="text-label-m text-ink">{nameOr(t, u.name)}</span>
            <Phone value={u.phone} className="text-caption text-ink-2" />
          </span>
        ),
      },
      {
        id: 'seller',
        header: t('banned.cols.seller'),
        meta: { width: 110, skeleton: 50 },
        cell: ({ row }) => <Badge type={row.original.isFeedSeller ? 'success' : 'neutral'}>{t(row.original.isFeedSeller ? 'sellers.yes' : 'sellers.no')}</Badge>,
      },
      { id: 'reason', header: t('banned.cols.reason'), meta: { width: 200, skeleton: 110 }, cell: ({ row }) => row.original.feedBanReason ?? t('banned.noReason') },
      { id: 'by', header: t('banned.cols.by'), meta: { width: 130, skeleton: 80 }, cell: ({ row }) => (row.original.bannedBy ? nameOr(t, row.original.bannedBy.name) : t('banned.unknown')) },
      { id: 'date', header: t('banned.cols.date'), meta: { width: 140, skeleton: 90 }, cell: ({ row }) => (row.original.feedBannedAt ? dayOf(row.original.feedBannedAt, locale) : t('banned.unknown')) },
      {
        id: 'report',
        header: t('banned.cols.report'),
        meta: { width: 120, skeleton: 70 },
        cell: ({ row: { original: u } }) =>
          u.reportId ? (
            <Link href={`/admin/feed/reports/${u.reportId}`} aria-label={t('banned.openReportOf', { name: nameOr(t, u.name) })} className="text-label-m text-ember">
              {t('banned.openReport')}
            </Link>
          ) : (
            t('banned.noReport')
          ),
      },
      {
        id: 'unban',
        header: t('banned.cols.action'),
        meta: { width: 130, skeleton: 80 },
        cell: ({ row: { original: u } }) => (
          <Button size="S" variant="secondary" aria-label={t('banned.unbanOf', { name: nameOr(t, u.name) })} onClick={() => setUnban(u)}>
            {t('banned.unban')}
          </Button>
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
      <PageHeader breadcrumb={t('banned.breadcrumb')} title={t('banned.title')} />
      <FeedTabs current="banned" />
      {data === 'denied' ? (
        <StateCard kind="denied" className={card} title={t('banned.denied.title')} body={t('banned.denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'missing' ? (
        <StateCard kind="search" className={card} title={ts('notFound.title')} body={ts('notFound.body')} />
      ) : (
        <>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('banned.search')} searchPlaceholder={t('banned.search')} searchWidth={280} clearLabel={t('clear')} />
          {data === 'soon' ? (
            <StateCard kind="soon" className={card} title={ts('soon.title')} body={ts('soon.body')} />
          ) : data === 'error' ? (
            <StateCard kind="error" className={card} title={t('banned.error.title')} body={t('banned.error.body')} action={<Button onClick={() => void load()}>{t('retry')}</Button>} />
          ) : empty ? (
            <StateCard
              kind="search"
              className={card}
              title={t(filtered ? 'banned.empty.filteredTitle' : 'banned.empty.title')}
              body={t(filtered ? 'banned.empty.filteredBody' : 'banned.empty.body')}
              action={filtered && <Button variant="secondary" onClick={() => setSearch('')}>{ts('noResults.action')}</Button>}
            />
          ) : (
            <DataTable
              tall
              label={t('banned.title')}
              columns={columns}
              data={typeof data === 'object' ? data.rows : []}
              status={data === 'loading' ? 'loading' : 'ready'}
              loadingRows={6}
              hasPrev={cursors.length > 1}
              hasNext={typeof data === 'object' && !!data.next}
              onPrev={() => setCursors(cursors.slice(0, -1))}
              onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
            />
          )}
        </>
      )}
      <ConfirmDialog
        open={unban !== null}
        onOpenChange={(o) => !o && !busy && setUnban(null)}
        title={unban ? t('banned.dialog.title', { name: nameOr(t, unban.name) }) : ''}
        body={t('banned.dialog.body')}
        confirmLabel={t('banned.unban')}
        loading={busy}
        onConfirm={() => void confirmUnban()}
      />
    </>
  );
}
