'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { dateOf, nameOf } from '@/features/orders/format';
import { Link, useRouter } from '@/i18n/navigation';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { FeedTabs, STATUS_TABS } from './feed-tabs';
import { ListingQuerySchema } from './schema';
import { isBadCursor } from './list-query';
import { useListQuery, useSearchField } from './use-list-query';
import {
  FEATURE_DISABLED, type FeedT, type FeedType, LISTING_STATUSES, type ListingRow, type ListingStatus, type Owner, type Page, type RequestStatus, type TypeRef, nameOr, postBadges,
} from './types';

type PostRow = { id: string; status: ListingStatus | RequestStatus; type: TypeRef; city: string; openReports: number };
type Tab = { key: string; query: Record<string, string>; count: (c: Record<string, number>) => number; statuses: readonly string[] };

/** What differs between «إشراف الإعلانات» and «طلبات الشراء»; the messages under `feed.<section>` share one shape. */
export type PostsConfig<R extends PostRow> = {
  section: 'listings' | 'requests';
  api: string;
  href: string;
  tabs: Tab[];
  ownerOf: (r: R) => Owner;
  /** A listing's own title; a buy request's built one (`requestTitle`). `t` is scoped to `feed`. */
  titleOf: (r: R, t: FeedT, locale: string) => string;
  /** The price per unit (listings) or the quantity (requests) column. */
  amount: (r: R, t: FeedT, locale: string) => React.ReactNode;
  thumbOf?: (r: R) => string | null;
};

/** The list page of a feed post kind: the tabs with fixed counts (§5.3), search, status/type/date filters, chips. */
export function PostsList<R extends PostRow>({ config: c }: { config: PostsConfig<R> }) {
  const t = useTranslations(`feed.${c.section}`);
  const tf = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const { view, set, cursors, setCursors } = useListQuery(
    { tab: c.tabs[0]!.key, status: '', typeId: '', from: '', to: '', q: '' },
    { tab: (v) => c.tabs.some((k) => k.key === v), typeId: ok('typeId'), from: ok('from'), to: ok('to'), q: ok('q') },
  );
  const { tab, typeId, from, to, q } = view;
  const current = c.tabs.find((k) => k.key === tab)!;
  // A status outside the tab's own (an edited link) is no filter.
  const status = current.statuses.includes(view.status) ? view.status : '';
  const [search, setSearch] = useSearchField(q, set);
  const setStatus = (v: string) => set({ status: v });
  const setTypeId = (v: string) => set({ typeId: v });
  const setFrom = (v: string) => set({ from: v });
  const setTo = (v: string) => set({ to: v });
  const [types, setTypes] = useState<FeedType[]>([]);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [data, setData] = useState<{ rows: R[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');

  useEffect(() => {
    panelFetch<{ items: FeedType[] }>('admin', '/api/admin/feed/types').then((r) => setTypes(r.items), () => setTypes([]));
  }, []);

  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    // A chosen status narrows the tab's own statuses (the select offers only those).
    const query = new URLSearchParams({ ...current.query, ...(status && { status }), ...(typeId && { typeId }), ...(q && { q }), ...(from && { from }), ...(to && { to }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<Page<R>>('admin', `${c.api}?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req !== latest.current) return;
      if (cursor && e instanceof ApiError && isBadCursor(e.code, e.details)) return setCursors([undefined]);
      setData(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'missing' : failedState(e));
    }
  }, [c.api, current, status, typeId, q, from, to, cursor, setCursors]);
  useEffect(() => void load(), [load]);
  const loadCounts = useCallback(() => {
    panelFetch<Record<string, number>>('admin', `${c.api}/counts`).then(setCounts, () => setCounts(null));
  }, [c.api]);
  useEffect(loadCounts, [loadCounts]);

  const columns = useMemo<ColumnDef<R, unknown>[]>(
    () => [
      {
        id: 'post',
        header: t('cols.post'),
        meta: { width: 250, skeleton: 150 }, // grows into the spare width; 250 leaves room for the wider status (D4-1) at 1440
        cell: ({ row: { original: r } }) => {
          const thumb = c.thumbOf?.(r);
          return (
            <span className="flex min-w-0 items-center gap-s12 text-label-m text-ink">
              {c.thumbOf && (thumb ? (
                // eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is
                <img src={thumb} alt="" className="size-11 shrink-0 rounded-sm object-cover" />
              ) : (
                <span aria-hidden className="size-11 shrink-0 rounded-sm bg-sand" />
              ))}
              <span className="truncate">{c.titleOf(r, tf, locale)}</span>
            </span>
          );
        },
      },
      { id: 'owner', header: t('cols.owner'), meta: { width: 210, skeleton: 120 }, cell: ({ row }) => nameOr(tf, c.ownerOf(row.original).name, c.section === 'listings') },
      { id: 'type', header: t('cols.type'), meta: { width: 90, skeleton: 50 }, cell: ({ row }) => nameOf(row.original.type.name, locale) },
      { id: 'amount', header: t('cols.amount'), meta: { width: 130, skeleton: 70 }, cell: ({ row }) => c.amount(row.original, tf, locale) },
      { id: 'city', header: t('cols.city'), meta: { width: 100, skeleton: 60 }, cell: ({ row }) => row.original.city },
      {
        id: 'status',
        header: t('cols.status'),
        // Two badges side by side (D4-1); a third wraps and the row grows (`grow` below), never over the next row.
        meta: { width: 180, skeleton: 80 },
        cell: ({ row: { original: r } }) => (
          <span className="flex flex-wrap gap-s4">
            {postBadges(r, c.ownerOf(r).feedBanned).map((b) => <Badge key={b.key} type={b.type}>{tf(`badge.${b.key}`)}</Badge>)}
          </span>
        ),
      },
      {
        id: 'review',
        header: '',
        meta: { width: 110, skeleton: 70 },
        cell: ({ row: { original: r } }) => (
          <RowLink href={`${c.href}/${r.id}`} aria-label={t('open', { title: c.titleOf(r, tf, locale) })} className={buttonVariants({ variant: 'secondary', size: 'S' })}>{t('review')}</RowLink>
        ),
      },
    ],
    [t, tf, locale, c],
  );

  const typeName = (id: string) => nameOf(types.find((x) => x.id === id)?.name ?? { ar: '', en: '' }, locale);
  const applied = [
    ...(status ? [{ key: 'status', label: t('chip.status', { value: tf(`badge.${status}`) }), onRemove: () => setStatus('') }] : []),
    ...(typeId ? [{ key: 'type', label: t('chip.type', { value: typeName(typeId) }), onRemove: () => setTypeId('') }] : []),
    ...(from ? [{ key: 'from', label: t('chip.from', { value: dateOf(from, locale) }), onRemove: () => setFrom('') }] : []),
    ...(to ? [{ key: 'to', label: t('chip.to', { value: dateOf(to, locale) }), onRemove: () => setTo('') }] : []),
  ];
  const filtered = applied.length > 0 || q !== '';
  const clear = () => {
    setSearch('');
    set({ status: '', typeId: '', from: '', to: '', q: '' });
  };
  const pick = (k: string) => set(c.tabs.find((x) => x.key === k)!.statuses.includes(status) ? { tab: k } : { tab: k, status: '' });
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;
  const card = 'h-[360px]';

  // Shortcut: no export endpoint, so the frame's «تصدير القائمة» is left out (not-built-yet.md, #151).
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <FeedTabs current={c.section} />
      {data === 'missing' ? (
        <StateCard kind="search" className={card} title={ts('notFound.title')} body={ts('notFound.body')} />
      ) : (
        <>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('search')} searchPlaceholder={t('searchShort')} searchWidth={280} clearLabel={tf('clear')} applied={data === 'denied' ? [] : applied}>
            <Select aria-label={t('status')} value={status} onChange={(e) => setStatus(e.target.value)} className="flex-1">
              <option value="">{t('status')}</option>
              {current.statuses.map((s) => <option key={s} value={s}>{tf(`badge.${s}`)}</option>)}
            </Select>
            <Select aria-label={t('type')} value={typeId} onChange={(e) => setTypeId(e.target.value)} className="flex-1">
              <option value="">{t('type')}</option>
              {types.map((x) => <option key={x.id} value={x.id}>{nameOf(x.name, locale)}</option>)}
            </Select>
            <DatePicker aria-label={t('from')} placeholder={t('from')} value={from} onChange={setFrom} className="shrink-0" />
            <DatePicker aria-label={t('to')} placeholder={t('to')} value={to} min={from || undefined} onChange={setTo} className="shrink-0" />
          </FiltersBar>
          {data === 'denied' ? (
            <StateCard kind="denied" className={card} title={t('denied.title')} body={t('denied.body')} action={<Link href="/admin" className={buttonVariants({ variant: 'secondary' })}>{t('denied.action')}</Link>} />
          ) : (
            <>
              <div className={STATUS_TABS}>
                <Tabs label={t('tabsLabel')} value={tab} onChange={pick}
                  tabs={c.tabs.map((k) => ({ key: k.key, label: counts ? t('tabCount', { label: t(`tabs.${k.key}`), count: String(k.count(counts)) }) : t(`tabs.${k.key}`) }))} />
              </div>
              {data === 'soon' ? (
                <StateCard kind="soon" className={card} title={ts('soon.title')} body={ts('soon.body')} />
              ) : data === 'error' ? (
                <StateCard kind="error" className={card} title={t('error.title')} body={t('error.body')} action={<Button onClick={() => { void load(); loadCounts(); }}>{tf('retry')}</Button>} />
              ) : empty ? (
                <StateCard kind="search" className={card} title={t('empty.title')} body={t('empty.body')} action={filtered && <Button variant="secondary" onClick={clear}>{t('empty.action')}</Button>} />
              ) : (
                <DataTable
                  inset
                  label={t('title')}
                  columns={columns}
                  data={typeof data === 'object' ? data.rows : []}
                  status={data === 'loading' ? 'loading' : 'ready'}
                  loadingRows={6}
                  hasPrev={cursors.length > 1}
                  hasNext={typeof data === 'object' && !!data.next}
                  onPrev={() => setCursors(cursors.slice(0, -1))}
                  onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
                  onRowClick={(r) => router.push(`${c.href}/${r.id}`)}
                  rowClassName={grow}
                />
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

/** A query value the API would take (the listing and buy-request queries check these fields alike). */
const ok = (k: 'typeId' | 'from' | 'to' | 'q') => (v: string) => ListingQuerySchema.shape[k].safeParse(v).success;

/** The table's 56px rows grow with their cells on desktop (the phone cards already do): a wrapped badge stays in its row. */
const grow = () => 'min-h-14 h-auto lg:[&>[role=cell]]:h-auto lg:[&>[role=cell]]:min-h-14';

/** «38.00 ر.س للبالة» / "SAR 38.00 per bale" (feed.md §3.2). */
export const unitPrice = (halalas: number, unit: string, t: FeedT, locale: string) => t('units.price', { price: sar(halalas, locale), per: t(`units.perUnit.${unit}`) });

// §3.4: the three frame tabs; the counts are the endpoint's, whatever the filters.
const LISTINGS: PostsConfig<ListingRow> = {
  section: 'listings',
  api: '/api/admin/feed/listings',
  href: '/admin/feed/listings',
  tabs: [
    { key: 'reported', query: { reported: 'true' }, count: (n) => n.reported!, statuses: LISTING_STATUSES },
    { key: 'published', query: { status: 'active,paused,expired' }, count: (n) => n.published!, statuses: ['active', 'paused', 'expired'] },
    { key: 'removed', query: { group: 'removed_or_banned' }, count: (n) => n.removedOrBanned!, statuses: LISTING_STATUSES },
  ],
  ownerOf: (r) => r.seller,
  titleOf: (r) => r.title,
  // The price on one line as in the frame, the unit under it (D4-3); one line on the phone card.
  amount: (r, t, locale) => (
    <span className="flex flex-col max-lg:flex-row max-lg:gap-s4">
      <span className="whitespace-nowrap">{sar(r.priceHalalasPerUnit, locale)}</span>
      {' ' /* read and copied as «92.00 ر.س للكيس»; a flex gap draws the space */}
      <span className="text-caption text-ink-2 max-lg:text-body-m max-lg:text-ink">{t(`units.perUnit.${r.unit}`)}</span>
    </span>
  ),
  thumbOf: (r) => r.images[0]?.url ?? null,
};

/** «إشراف الإعلانات» (53-FED-DES-1 Feed/Listings, 131-44649) on moderation.md §5.3. */
export function ListingsList() {
  return <PostsList config={LISTINGS} />;
}
