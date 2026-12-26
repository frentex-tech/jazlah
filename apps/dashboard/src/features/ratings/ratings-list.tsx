'use client';

import { Star } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { FiltersBar } from '@/components/ui/filters-bar';
import { InputField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import type { Vendor } from '@/features/admin-vendors/types';
import { loadAll } from '@/features/catalog/client';
import { nameOf } from '@/features/orders/format';
import { dayOf } from '@/lib/date';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { REASON_MAX, type Rating, type RatingPage } from './types';
import { useCan } from '@/features/staff/me-context';

/** «★ 4»: the stars of one part, read out as «4 من 5». */
function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-s4" aria-label={label}>
      <Star size={16} weight="fill" className={value <= 2 ? 'text-danger' : 'text-gold'} aria-hidden />
      <span aria-hidden>{value}</span>
    </span>
  );
}

/**
 * RAT-DSH-1: «التقييمات» (no Figma frame: built from the design system in the complaints-queue pattern). Filters: store,
 * at most N store stars (the low ones), shown or hidden. Hiding withholds the comment publicly (the stars still count) and
 * is audited by the API with its reason. Agreed difference: no «has comment» filter (the API has none).
 */
export function RatingsList() {
  const t = useTranslations('ratings');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [vendorId, setVendorId] = useState('');
  const [maxStars, setMaxStars] = useState('');
  const [hidden, setHidden] = useState<'' | 'true' | 'false'>('');
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<{ rows: Rating[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [hiding, setHiding] = useState<Rating | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const stores = useCan('vendors'); // without it the store filter is hidden, not refused (QA U-22)
  useEffect(() => {
    if (stores) loadAll<Vendor>('admin', '/api/admin/vendors').then(setVendors, () => {});
  }, [stores]);
  const key = `${vendorId}|${maxStars}|${hidden}`;
  const cursors = paging.key === key ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key, cursors: next });
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0); // only the newest request sets the list
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    const query = new URLSearchParams({ ...(vendorId && { vendorId }), ...(maxStars && { maxStars }), ...(hidden && { hidden }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<RatingPage>('admin', `/api/admin/ratings?${query}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [vendorId, maxStars, hidden, cursor]);
  useEffect(() => void load(), [load]);

  const replace = (r: Rating) => setData((d) => (typeof d === 'object' ? { ...d, rows: d.rows.map((x) => (x.id === r.id ? r : x)) } : d));
  async function unhide(r: Rating) {
    setBusy(r.id);
    try {
      replace(await panelFetch<Rating>('admin', `/api/admin/ratings/${r.id}/unhide`, { method: 'POST' }));
      toast('success', t('unhidden'));
    } catch {
      toast('error', t('failed'));
    } finally {
      setBusy(null);
    }
  }

  const storeName = useCallback((id: string) => {
    const v = vendors.find((x) => x.id === id);
    return v ? nameOf(v.name, locale) : '—';
  }, [vendors, locale]);
  const columns = useMemo<ColumnDef<Rating, unknown>[]>(
    () => [
      { id: 'order', header: t('cols.order'), meta: { width: 150, skeleton: 90 }, cell: ({ row }) => <bdi dir="ltr">#{row.original.orderNumber}</bdi> },
      { id: 'store', header: t('cols.store'), meta: { width: 170, skeleton: 100 }, cell: ({ row }) => storeName(row.original.vendorId) },
      { id: 'author', header: t('cols.author'), meta: { width: 150, skeleton: 90 }, cell: ({ row }) => row.original.authorName },
      {
        id: 'stars',
        header: t('cols.stars'),
        meta: { width: 190, skeleton: 110 },
        cell: ({ row: { original: r } }) => (
          <span className="flex flex-wrap gap-s12">
            <Stars value={r.vendorStars} label={t('stars.store', { value: r.vendorStars })} />
            <Stars value={r.orderStars} label={t('stars.order', { value: r.orderStars })} />
            {r.deliveryStars !== null && <Stars value={r.deliveryStars} label={t('stars.delivery', { value: r.deliveryStars })} />}
          </span>
        ),
      },
      {
        id: 'comment',
        header: t('cols.comment'),
        meta: { width: 320, skeleton: 200 },
        cell: ({ row: { original: r } }) => (
          <span className="flex min-w-0 flex-col gap-s4 whitespace-normal">
            {r.comment ? <span className={r.isHidden ? 'text-ink-2 line-through' : 'text-ink'}>{r.comment}</span> : <span className="text-ink-2">{t('noComment')}</span>}
            {r.isHidden && (
              <span className="flex flex-wrap items-center gap-s8">
                <Badge type="neutral">{t('hiddenBadge')}</Badge>
                {r.hiddenReason && <span className="text-caption text-ink-2">{t('hiddenReason', { reason: r.hiddenReason })}</span>}
              </span>
            )}
          </span>
        ),
      },
      { id: 'date', header: t('cols.date'), meta: { width: 140, skeleton: 80 }, cell: ({ row }) => dayOf(row.original.createdAt, locale) },
    ],
    [t, locale, storeName],
  );

  const vendor = vendors.find((v) => v.id === vendorId);
  const applied = [
    ...(vendorId ? [{ key: 'vendor', label: t('chip.vendor', { value: vendor ? nameOf(vendor.name, locale) : '' }), onRemove: () => setVendorId('') }] : []),
    ...(maxStars ? [{ key: 'stars', label: t('chip.stars', { value: Number(maxStars) }), onRemove: () => setMaxStars('') }] : []),
    ...(hidden ? [{ key: 'hidden', label: t(`visibility.${hidden === 'true' ? 'hidden' : 'shown'}`), onRemove: () => setHidden('') }] : []),
  ];
  const filtered = applied.length > 0;
  const clear = () => (setVendorId(''), setMaxStars(''), setHidden(''));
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
          <FiltersBar clearLabel={t('clear')} applied={applied}>
            {stores && (
              <Select aria-label={t('vendor')} value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="flex-1">
                <option value="">{t('vendor')}</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{nameOf(v.name, locale)}</option>
                ))}
              </Select>
            )}
            <Select aria-label={t('stars.label')} value={maxStars} onChange={(e) => setMaxStars(e.target.value)} className="flex-1">
              <option value="">{t('stars.label')}</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={String(n)}>{t('stars.atMost', { value: n })}</option>
              ))}
            </Select>
            <Select aria-label={t('visibility.label')} value={hidden} onChange={(e) => setHidden(e.target.value as '' | 'true' | 'false')} className="flex-1">
              <option value="">{t('visibility.label')}</option>
              <option value="false">{t('visibility.shown')}</option>
              <option value="true">{t('visibility.hidden')}</option>
            </Select>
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
                order: 'max-lg:order-1 max-lg:col-span-2',
                stars: 'max-lg:order-2',
                date: 'max-lg:order-3 max-lg:justify-end',
                comment: 'max-lg:order-4 max-lg:col-span-2',
                store: 'max-lg:order-5',
                author: 'max-lg:order-6 max-lg:justify-end',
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
              rowActions={(r) =>
                !r.comment ? null : r.isHidden ? (
                  <Button size="S" variant="secondary" className="max-lg:static" loading={busy === r.id} aria-label={t('unhideFor', { order: r.orderNumber })} onClick={() => void unhide(r)}>{t('unhide')}</Button>
                ) : (
                  <Button size="S" variant="secondary" className="max-lg:static" aria-label={t('hideFor', { order: r.orderNumber })} onClick={() => setHiding(r)}>{t('hide')}</Button>
                )
              }
            />
          )}
        </>
      )}
      {hiding && <HideDialog rating={hiding} onClose={() => setHiding(null)} onDone={(r) => (replace(r), setHiding(null))} />}
    </>
  );
}

/** «إخفاء التعليق»: the reason is required (1–200), kept on the rating and in the audit log. */
function HideDialog({ rating, onClose, onDone }: { rating: Rating; onClose: () => void; onDone: (r: Rating) => void }) {
  const t = useTranslations('ratings');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  async function save() {
    const r = reason.trim();
    if (!r) return setError(t('dialog.required'));
    setBusy(true);
    try {
      onDone(await panelFetch<Rating>('admin', `/api/admin/ratings/${rating.id}/hide`, { method: 'POST', body: JSON.stringify({ reason: r }) }));
      toast('success', t('hidden'));
    } catch {
      toast('error', t('failed'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ConfirmDialog
      open
      destructive
      onOpenChange={(o) => !o && !busy && onClose()}
      title={t('dialog.title')}
      body={t('dialog.body', { author: rating.authorName })}
      confirmLabel={t('hide')}
      loading={busy}
      onConfirm={() => void save()}
    >
      <InputField label={t('dialog.reason')} hint={t('dialog.hint')} maxLength={REASON_MAX} value={reason} error={error} onChange={(e) => (setReason(e.target.value), setError(undefined))} autoFocus />
    </ConfirmDialog>
  );
}
