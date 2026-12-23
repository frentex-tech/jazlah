'use client';

import { Trash } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormSection } from '@/components/ui/form-section';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { SmallInput } from '@/features/catalog/product-form/small-input';
import { useFeatures } from '@/features/flags/context';
import { nameOf } from '@/features/orders/format';
import { useCan } from '@/features/staff/me-context';
import { sar } from '@/lib/money';
import { ApiError, panelFetch } from '@/lib/panel-fetch';
import { codeOf, failedOf } from './client';
import { useActiveDishes } from './product-order-type';
import { cookBody, cookRow, cookRowsOf, type CookRow } from './product-order';
import type { OrderType, ProductCooking as Cooking, ProductDish } from './schema';

type RowErrors = Record<number, { dishId?: string; price?: string }>;

/**
 * KIT-DSH-1 §5.4: «خيارات الطبخ», the dishes a JAZLA ready-meat product can be cooked as, each with its extra price
 * (GET/PUT /admin/products/:id/cooking, the full replace). An Adha product's options are listed read-only (the Adha
 * track edits them). Nothing without the `kitchens` flag and area, or on a cooked product. No Figma frame: built from
 * the DS as the product form's sizes rows.
 */
export function ProductCooking({ productId, orderType }: { productId: string; orderType: OrderType }) {
  const flag = useFeatures().kitchens;
  const allowed = useCan('kitchens');
  return flag && allowed && orderType !== 'cooked' ? <CookOptions productId={productId} readOnly={orderType === 'adha'} /> : null;
}

function CookOptions({ productId, readOnly }: { productId: string; readOnly: boolean }) {
  const t = useTranslations('kitchens.product.cook');
  const tk = useTranslations('kitchens.product');
  const locale = useLocale();
  const url = `/api/admin/products/${productId}/cooking`;
  const [data, setData] = useState<Cooking | 'loading' | 'error' | 'soon' | 'hidden'>('loading');
  const [rows, setRows] = useState<CookRow[]>([]);
  const [errors, setErrors] = useState<RowErrors>({});
  const [busy, setBusy] = useState(false);
  // The dishes only for the editable rows: not while the section loads, is hidden or is the Adha read-only list.
  const { dishes, reload } = useActiveDishes(!readOnly && typeof data === 'object');

  const show = (c: Cooking) => {
    setData(c);
    setRows(cookRowsOf(c.cookOptions));
    setErrors({});
  };
  const load = useCallback(async () => {
    setData('loading');
    try {
      show(await panelFetch<Cooking>('admin', url));
    } catch (e) {
      // Not this product's section (another store's, cooked meanwhile), or not this admin's: nothing to show.
      const f = failedOf(e);
      setData(codeOf(e) === 'COOKING_PLATFORM_ONLY' || f === 'off' || f === 'denied' ? 'hidden' : f === 'soon' ? 'soon' : 'error');
    }
  }, [url]);
  useEffect(() => void load(), [load]);

  if (data === 'hidden') return null;
  const section = (children: React.ReactNode) => (
    <FormSection title={t('title')} body={t(readOnly ? 'bodyAdha' : 'body')}>
      {children}
    </FormSection>
  );
  if (data === 'loading') return section(<Skeleton className="h-11" />);
  if (data === 'soon') return section(<p className="text-body-m text-ink-2">{t('soon')}</p>);
  if (data === 'error') {
    return section(
      <div className="flex flex-wrap items-center gap-s12">
        <p role="alert" className="text-body-m text-danger">{t('loadFailed')}</p>
        <Button size="S" variant="secondary" onClick={() => void load()}>{t('retry')}</Button>
      </div>,
    );
  }

  const saved = data.cookOptions;
  if (readOnly) {
    return section(
      saved.length ? (
        <ul className="flex flex-col gap-s8">
          {saved.map((o) => (
            <li key={o.dishId} className="flex flex-wrap items-center gap-s12 text-body-m text-ink">
              <span>{nameOf(o.name, locale)}</span>
              <span className="text-ink-2">{t('extra', { amount: sar(o.extraPriceHalalas, locale) })}</span>
              {!o.isActive && <Badge type="neutral">{t('inactive')}</Badge>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-m text-ink-2">{t('none')}</p>
      ),
    );
  }

  const active: ProductDish[] = typeof dishes === 'object' ? dishes : [];
  // A row's saved dish is always listed (while the dishes load, after they fail, or switched off since, as the API keeps it).
  const choices = (r: CookRow) => {
    const own = saved.find((o) => o.dishId === r.dishId);
    return [...(own ? [{ id: own.dishId, name: own.name }] : []), ...active.filter((d) => d.id !== own?.dishId && (d.id === r.dishId || !rows.some((x) => x.dishId === d.id)))];
  };
  const left = active.filter((d) => !rows.some((x) => x.dishId === d.id));
  const message = (code?: string) => (code ? t(`errors.${code}`) : undefined);
  const patch = (key: string, p: Partial<CookRow>) => {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
    setErrors({});
  };

  async function save() {
    if (busy) return;
    const out = cookBody(rows);
    if ('errors' in out) return setErrors(out.errors);
    setBusy(true);
    try {
      show(await panelFetch<Cooking>('admin', url, { method: 'PUT', body: JSON.stringify(out.body) }));
      toast('success', t('saved'));
    } catch (e) {
      const code = codeOf(e);
      if (code === 'VALIDATION_FAILED' && e instanceof ApiError && Array.isArray(e.details)) {
        // `cookOptions.<i>.dishId`: a dish twice (the rows are sent in order).
        const byRow: RowErrors = {};
        for (const d of e.details as { field?: string }[]) {
          const m = /^cookOptions\.(\d+)\.dishId$/.exec(d.field ?? '');
          if (m) byRow[Number(m[1])] = { dishId: 'duplicate' };
        }
        if (Object.keys(byRow).length) return setErrors(byRow);
      }
      if (code === 'NOT_FOUND') reload(); // a dish was deleted meanwhile: offer the dishes as they are now
      toast('error', code === 'COOKING_PLATFORM_ONLY' ? tk('errors.platformOnly') : code === 'NOT_FOUND' ? t('errors.notFound') : t('saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  return section(
    <>
      {rows.map((r, i) => (
        <div key={r.key} className="flex flex-wrap items-center gap-s12">
          <div className="w-[260px] max-md:w-full">
            <Select field aria-label={t('dish', { n: i + 1 })} invalid={!!errors[i]?.dishId} value={r.dishId} onChange={(e) => patch(r.key, { dishId: e.target.value })}>
              <option value="">{tk('dish.choose')}</option>
              {choices(r).map((d) => <option key={d.id} value={d.id}>{nameOf(d.name, locale)}</option>)}
            </Select>
            {errors[i]?.dishId && <p role="alert" className="mt-s4 text-body-s text-danger">{message(errors[i]?.dishId)}</p>}
          </div>
          <SmallInput label={t('price', { n: i + 1 })} placeholder={t('free')} suffix={tk('sar')} inputMode="decimal" value={r.price} error={message(errors[i]?.price)} onChange={(price) => patch(r.key, { price })} className="w-[170px]" />
          <button type="button" aria-label={t('remove', { n: i + 1 })} onClick={() => (setRows(rows.filter((x) => x.key !== r.key)), setErrors({}))} className="flex size-9 items-center justify-center text-ink-2">
            <Trash size={20} aria-hidden />
          </button>
        </div>
      ))}
      {!rows.length && <p className="text-body-m text-ink-2">{t('none')}</p>}
      {dishes === 'error' && <p role="alert" className="text-body-m text-danger">{tk('dish.loadFailed')}</p>}
      <div className="flex flex-wrap gap-s12">
        <Button size="S" variant="secondary" disabled={!left.length || busy} onClick={() => (setRows([...rows, cookRow()]), setErrors({}))}>{t('add')}</Button>
        <Button size="S" loading={busy} onClick={() => void save()}>{t('save')}</Button>
      </div>
    </>,
  );
}
