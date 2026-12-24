'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { notFound } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { InputField } from '@/components/ui/form-field';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { nameOf } from '@/features/orders/format';
import { sar } from '@/lib/money';
import { panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { codeOf, detailField, failedOf } from './client';
import type { Dish, DishPage } from './contract.tmp';
import { byField, DISH, dishBody, dishDraft, DishSchema, emptyDish, zodErrors, type DishDraft, type FieldErrors } from './schema';

/**
 * KIT-DSH-1: «الأطباق», the dishes kitchens cook (contract §5.1). No Figma frame: built from the DS, a DataTable and a
 * dialog as the charity batches. Every save re-reads the list.
 */
export function DishesTab() {
  const t = useTranslations('kitchens.dish');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [data, setData] = useState<DishPage | 'loading' | 'error' | 'denied' | 'soon' | 'off'>('loading');
  const [editing, setEditing] = useState<Dish | 'new' | null>(null);

  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<DishPage>('admin', `/api/admin/dishes${cursor ? `?${new URLSearchParams({ cursor })}` : ''}`);
      if (req === latest.current) setData(p);
    } catch (e) {
      if (req === latest.current) setData(failedOf(e));
    }
  }, [cursor]);
  useEffect(() => void load(), [load]);

  const columns = useMemo<ColumnDef<Dish, unknown>[]>(
    () => [
      { id: 'name', header: t('cols.name'), meta: { width: 230, skeleton: 110 }, cell: ({ row }) => <span className="text-label-m text-ink">{nameOf(row.original.name, locale)}</span> },
      { id: 'serves', header: t('cols.serves'), meta: { width: 140, skeleton: 60 }, cell: ({ row }) => t('serves', { count: row.original.servesPeople }) },
      { id: 'cost', header: t('cols.cost'), meta: { width: 150, skeleton: 70 }, cell: ({ row }) => sar(row.original.costHalalas, locale) },
      { id: 'kitchens', header: t('cols.kitchens'), meta: { width: 140, skeleton: 60 }, cell: ({ row }) => t('kitchens', { count: row.original.kitchensCount }) },
      { id: 'status', header: t('cols.status'), meta: { width: 130, skeleton: 60 }, cell: ({ row }) => <Badge type={row.original.isActive ? 'success' : 'neutral'}>{t(row.original.isActive ? 'active' : 'inactive')}</Badge> },
    ],
    [t, locale],
  );

  if (data === 'off') notFound();
  const add = <Button onClick={() => setEditing('new')}>{t('new')}</Button>;
  return (
    <>
      {data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : typeof data === 'object' && !data.items.length && cursors.length === 1 ? (
        <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} action={add} />
      ) : (
        <>
          <div className="flex justify-end">{add}</div>
          <DataTable
            inset
            label={t('cols.name')}
            columns={columns}
            data={typeof data === 'object' ? data.items : []}
            status={data === 'loading' ? 'loading' : 'ready'}
            loadingRows={5}
            hasPrev={cursors.length > 1}
            hasNext={typeof data === 'object' && !!data.nextCursor}
            onPrev={() => setCursors(cursors.slice(0, -1))}
            onNext={() => typeof data === 'object' && data.nextCursor && setCursors([...cursors, data.nextCursor])}
            onRowClick={setEditing}
          />
        </>
      )}
      <DishDialog
        dish={editing}
        onClose={() => setEditing(null)}
        onSaved={(d, created) => {
          toast('success', t(created ? 'created' : 'saved', { name: nameOf(d.name, locale) }));
          setEditing(null);
          void load();
        }}
        onDenied={() => {
          setEditing(null);
          setData('denied');
        }}
      />
    </>
  );
}

function DishDialog({ dish, onClose, onSaved, onDenied }: { dish: Dish | 'new' | null; onClose: () => void; onSaved: (d: Dish, created: boolean) => void; onDenied: () => void }) {
  const t = useTranslations('kitchens.dish');
  const ts = useTranslations('state');
  const [draft, setDraft] = useState<DishDraft>(emptyDish);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!dish) return;
    setDraft(dish === 'new' ? emptyDish() : dishDraft(dish));
    setErrors({});
  }, [dish]);
  if (off) notFound();

  const edit = <K extends keyof DishDraft>(k: K, v: DishDraft[K]) => {
    setDraft((o) => ({ ...o, [k]: v }));
    const f = { nameAr: 'name.ar', nameEn: 'name.en', servesPeople: 'servesPeople', cost: 'costHalalas', isActive: 'isActive' }[k];
    setErrors(({ [f]: _, ...rest }) => rest);
  };
  const message = (f: string) => {
    const c = errors[f];
    if (!c) return undefined;
    if (c === 'taken') return t('errors.nameTaken');
    if (f.startsWith('name.')) return t('errors.name', { min: DISH.name[0], max: DISH.name[1] });
    if (f === 'servesPeople') return t('errors.serves', { min: DISH.serves[0], max: DISH.serves[1] });
    return t('errors.cost', { max: (DISH.cost[1] / 100).toLocaleString('en') });
  };

  async function save() {
    if (!dish || saving) return;
    const parsed = DishSchema.safeParse(dishBody(draft));
    if (!parsed.success) return setErrors(byField(zodErrors(parsed.error)));
    setSaving(true);
    try {
      const created = dish === 'new';
      const d = await panelFetch<Dish>('admin', created ? '/api/admin/dishes' : `/api/admin/dishes/${dish.id}`, { method: created ? 'POST' : 'PATCH', body: JSON.stringify(parsed.data) });
      onSaved(d, created);
    } catch (e) {
      const code = codeOf(e);
      const fields = fieldErrors(e);
      if (code === 'DISH_NAME_TAKEN') setErrors({ [`name.${detailField(e) === 'en' ? 'en' : 'ar'}`]: 'taken' });
      else if (fields) setErrors(byField(fields));
      else if (code === PERMISSION_DENIED) onDenied();
      else if (code === 'FEATURE_DISABLED') setOff(true);
      else toast('error', code === 'NOT_IMPLEMENTED' ? ts('soon.toast') : t('failed'));
    } finally {
      setSaving(false);
    }
  }

  const field = (k: 'nameAr' | 'nameEn' | 'servesPeople' | 'cost', f: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <InputField label={t(k)} error={message(f)} value={draft[k]} onChange={(e) => edit(k, e.target.value)} {...extra} />
  );
  return (
    <ConfirmDialog
      wide
      open={!!dish}
      onOpenChange={(o) => !o && !saving && onClose()}
      title={t(dish === 'new' ? 'newTitle' : 'editTitle')}
      confirmLabel={t(dish === 'new' ? 'create' : 'save')}
      cancelLabel={t('cancel')}
      loading={saving}
      onConfirm={() => void save()}
    >
      {field('nameAr', 'name.ar', { maxLength: DISH.name[1] })}
      {field('nameEn', 'name.en', { maxLength: DISH.name[1], dir: 'ltr', className: 'rtl:text-end' })}
      {field('servesPeople', 'servesPeople', { inputMode: 'numeric', dir: 'ltr', className: 'rtl:text-end' })}
      <InputField label={t('cost')} hint={t('costHint')} error={message('costHalalas')} value={draft.cost} onChange={(e) => edit('cost', e.target.value)} inputMode="decimal" dir="ltr" className="rtl:text-end" />
      <Switch label={t('isActive')} checked={draft.isActive} onChange={(v) => edit('isActive', v)} />
    </ConfirmDialog>
  );
}
