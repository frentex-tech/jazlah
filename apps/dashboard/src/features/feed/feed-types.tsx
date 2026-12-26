'use client';

// No Figma frame (feed.md §4.7, manager decision): built on the catalog lookup pattern (catalog/categories.tsx): a bounded
// list, «إضافة» and «تعديل» in a ConfirmDialog form, visibility per row; the order is each type's `sortOrder`.
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { InputField } from '@/components/ui/form-field';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { nameOf } from '@/features/orders/format';
import { ApiError, PERMISSION_DENIED, failedState, panelFetch } from '@/lib/panel-fetch';
import { FeedTabs } from './feed-tabs';
import { TYPE, type FeedType } from './types';

const URL_TYPES = '/api/admin/feed/types';
const bySort = (a: FeedType, b: FeedType) => a.sortOrder - b.sortOrder;
type Field = 'code' | 'ar' | 'en' | 'sortOrder';
type Editing = { item: FeedType | null } & Record<Field, string>;

/** «أنواع الأعلاف»: GET/POST /v1/admin/feed/types, PATCH /:id. Open whatever the `feed` flag (feed.md §1). */
export function FeedTypes() {
  const t = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [data, setData] = useState<FeedType[] | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = useCallback(async () => {
    setData('loading');
    try {
      setData((await panelFetch<{ items: FeedType[] }>('admin', URL_TYPES)).items.sort(bySort));
    } catch (e) {
      setData(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const items = Array.isArray(data) ? data : [];
  /** The answer replaces its row, in sortOrder. */
  const put = (x: FeedType) => setData((d) => (Array.isArray(d) ? [...d.filter((y) => y.id !== x.id), x].sort(bySort) : d));
  const open = (item: FeedType | null) =>
    setEditing({
      item, code: item?.code ?? '', ar: item?.name.ar ?? '', en: item?.name.en ?? '',
      sortOrder: String(item?.sortOrder ?? Math.min(TYPE.sortOrder[1], Math.max(0, ...items.map((x) => x.sortOrder)) + 1)),
    });

  async function toggle(x: FeedType) {
    setToggling(x.id);
    try {
      const next = await panelFetch<FeedType>('admin', `${URL_TYPES}/${x.id}`, { method: 'PATCH', body: JSON.stringify({ isHidden: !x.isHidden }) });
      put(next);
      toast('success', t(next.isHidden ? 'types.toast.hidden' : 'types.toast.shown', { name: nameOf(next.name, locale) }));
    } catch (e) {
      if (e instanceof ApiError && e.code === PERMISSION_DENIED) setData('denied');
      else toast('error', (e instanceof ApiError && e.serverMessage) || t('types.toast.failed'));
    } finally {
      setToggling(null);
    }
  }

  // Rebuilt each render: a bounded list, and the cells read the busy row.
  const columns: ColumnDef<FeedType, unknown>[] = [
    { id: 'ar', header: t('types.cols.ar'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => <span className="text-label-m text-ink">{row.original.name.ar}</span> },
    { id: 'en', header: t('types.cols.en'), meta: { width: 170, skeleton: 90 }, cell: ({ row }) => <bdi dir="ltr">{row.original.name.en}</bdi> },
    { id: 'code', header: t('types.cols.code'), meta: { width: 150, skeleton: 80 }, cell: ({ row }) => <bdi dir="ltr" className="text-caption text-ink-2">{row.original.code}</bdi> },
    { id: 'order', header: t('types.cols.order'), meta: { width: 90, skeleton: 40 }, cell: ({ row }) => row.original.sortOrder },
    { id: 'listings', header: t('types.cols.listings'), meta: { width: 130, skeleton: 40 }, cell: ({ row }) => row.original.activeListingsCount },
    {
      id: 'status',
      header: t('types.cols.status'),
      meta: { width: 100, skeleton: 60 },
      cell: ({ row }) => <Badge type={row.original.isHidden ? 'neutral' : 'success'}>{t(row.original.isHidden ? 'types.hidden' : 'types.visible')}</Badge>,
    },
    {
      id: 'actions',
      header: t('types.cols.actions'),
      meta: { width: 190, skeleton: 100 },
      cell: ({ row: { original: x } }) => {
        const name = nameOf(x.name, locale);
        return (
          <span className="flex gap-s8">
            <Button size="S" variant="secondary" aria-label={t('types.editOf', { name })} onClick={() => open(x)}>{t('types.edit')}</Button>
            <Button size="S" variant="ghost" loading={toggling === x.id} aria-label={t(x.isHidden ? 'types.showOf' : 'types.hideOf', { name })} onClick={() => void toggle(x)}>
              {t(x.isHidden ? 'types.show' : 'types.hide')}
            </Button>
          </span>
        );
      },
    },
  ];

  const card = 'h-[360px]';
  return (
    <>
      <PageHeader breadcrumb={t('types.breadcrumb')} title={t('types.title')} actions={<Button onClick={() => Array.isArray(data) && open(null)}>{t('types.add')}</Button>} />
      <FeedTabs current="types" />
      {data === 'denied' ? (
        <StateCard kind="denied" className={card} title={t('types.denied.title')} body={t('types.denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" className={card} title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" className={card} title={t('types.error.title')} body={t('types.error.body')} action={<Button onClick={() => void load()}>{t('retry')}</Button>} />
      ) : Array.isArray(data) && data.length === 0 ? (
        <StateCard kind="orders" className={card} title={t('types.empty.title')} body={t('types.empty.body')} action={<Button variant="secondary" onClick={() => open(null)}>{t('types.add')}</Button>} />
      ) : (
        <DataTable tall label={t('types.title')} columns={columns} data={items} status={data === 'loading' ? 'loading' : 'ready'} loadingRows={5} hasPrev={false} hasNext={false} onPrev={() => {}} onNext={() => {}} />
      )}
      {editing && (
        <TypeDialog
          editing={editing}
          onChange={setEditing}
          onClose={() => setEditing(null)}
          onSaved={(x) => {
            put(x);
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

function TypeDialog({ editing, onChange, onClose, onSaved }: { editing: Editing; onChange: (e: Editing) => void; onClose: () => void; onSaved: (x: FeedType) => void }) {
  const t = useTranslations('feed.types');
  const locale = useLocale();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const { item } = editing;
  const [min, max] = TYPE.name;
  const [lo, hi] = TYPE.sortOrder;

  async function save() {
    const ar = editing.ar.trim();
    const en = editing.en.trim();
    const order = editing.sortOrder.trim();
    const name = (s: string) => (s.length < min || s.length > max ? t('errors.name', { min, max }) : undefined);
    const e: Partial<Record<Field, string>> = {
      code: !item && !TYPE.code.test(editing.code.trim()) ? t('errors.code') : undefined,
      ar: name(ar),
      en: name(en),
      sortOrder: !/^\d+$/.test(order) || Number(order) < lo || Number(order) > hi ? t('errors.sortOrder', { min: lo, max: hi }) : undefined,
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setBusy(true);
    try {
      const body = item
        ? {
            ...((ar !== item.name.ar || en !== item.name.en) && { name: { ar, en } }),
            ...(Number(order) !== item.sortOrder && { sortOrder: Number(order) }),
          }
        : { code: editing.code.trim(), name: { ar, en }, sortOrder: Number(order) };
      if (item && Object.keys(body).length === 0) return onClose();
      const saved = await panelFetch<FeedType>('admin', item ? `${URL_TYPES}/${item.id}` : URL_TYPES, { method: item ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      toast('success', t('toast.saved', { name: nameOf(saved.name, locale) }));
      onSaved(saved);
    } catch (err) {
      const f = fieldErrors(err);
      if (f) {
        return setErrors({
          code: f.code && t('errors.code'),
          ar: (f['name.ar'] || f.name) && t('errors.name', { min, max }),
          en: (f['name.en'] || f.name) && t('errors.name', { min, max }),
          sortOrder: f.sortOrder && t('errors.sortOrder', { min: lo, max: hi }),
        });
      }
      if (err instanceof ApiError && err.code === 'FEED_TYPE_CODE_TAKEN') return setErrors({ code: err.serverMessage ?? t('errors.codeTaken') });
      toast('error', (err instanceof ApiError && err.serverMessage) || t('toast.saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  const set = (k: Field, v: string) => {
    onChange({ ...editing, [k]: v });
    setErrors(({ [k]: _, ...rest }) => rest);
  };
  return (
    <ConfirmDialog
      wide
      open
      onOpenChange={(o) => !o && !busy && onClose()}
      title={item ? t('editTitle', { name: nameOf(item.name, locale) }) : t('addTitle')}
      confirmLabel={t('save')}
      loading={busy}
      onConfirm={() => void save()}
    >
      <InputField
        label={t('code')}
        hint={item ? t('codeFixed') : t('codeHint')}
        value={editing.code}
        disabled={!!item}
        dir="ltr"
        className="rtl:text-end"
        maxLength={40}
        autoCapitalize="none"
        spellCheck={false}
        error={errors.code}
        onChange={(e) => set('code', e.target.value)}
      />
      <div className="grid grid-cols-2 gap-s24 max-md:grid-cols-1">
        <InputField label={t('nameAr')} hint={t('nameHint', { min, max })} value={editing.ar} maxLength={max} error={errors.ar} onChange={(e) => set('ar', e.target.value)} />
        <InputField label={t('nameEn')} hint={t('nameHint', { min, max })} value={editing.en} maxLength={max} dir="ltr" error={errors.en} onChange={(e) => set('en', e.target.value)} />
      </div>
      <InputField
        label={t('sortOrder')}
        hint={t('sortOrderHint', { min: lo, max: hi })}
        inputMode="numeric"
        dir="ltr"
        className="rtl:text-end"
        value={editing.sortOrder}
        error={errors.sortOrder}
        onChange={(e) => set('sortOrder', e.target.value)}
      />
    </ConfirmDialog>
  );
}
