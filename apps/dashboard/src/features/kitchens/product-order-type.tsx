'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { FormField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Select } from '@/components/ui/select';
import { loadAll } from '@/features/catalog/client';
import { nameOf } from '@/features/orders/format';
import type { Dish, ProductDish } from './schema';
import type { OrderDraft } from './product-order';

/** The active dishes a product can be cooked as (contract §5.1), or 'error'; nothing is read while `on` is false. */
export function useActiveDishes(on = true) {
  const [dishes, setDishes] = useState<Dish[] | 'loading' | 'error'>('loading');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!on) return;
    let live = true;
    loadAll<Dish>('admin', '/api/admin/dishes?isActive=true').then((d) => live && setDishes(d), () => live && setDishes('error'));
    return () => void (live = false);
  }, [tick, on]);
  return { dishes, reload: () => setTick((n) => n + 1) };
}

/**
 * KIT-DSH-1 §5.4 and adha §4.1: a product's order type among `types` (ready meat always, a cooked dish with the
 * `kitchens` flag, an Adha sacrifice with the `adha` flag). A saved type the flags no longer offer stays listed, with a
 * hint: the API refuses to keep an Adha one with the flag off. No Figma frame: built from the DS as the form's sections.
 */
export function ProductOrderType({ types, saved, value, current, error, onChange, vendor, disabled }: {
  types: OrderDraft['orderType'][];
  /** The product's saved type (ready meat on create). */
  saved: OrderDraft['orderType'];
  value: OrderDraft;
  /** The product's saved dish, listed even when it is no longer active. */
  current: ProductDish | null;
  error: { field: 'orderType' | 'dishId'; reason: string } | null;
  onChange: (v: OrderDraft) => void;
  /** The vendor's form: no cook options to mention. */
  vendor?: boolean;
  /** Under review: read-only, as the rest of the form. */
  disabled?: boolean;
}) {
  const t = useTranslations('kitchens.product');
  const locale = useLocale();
  const { dishes } = useActiveDishes(types.includes('cooked'));
  const list: ProductDish[] = typeof dishes === 'object' ? dishes : [];
  const options = current && !list.some((d) => d.id === current.id) ? [current, ...list] : list;
  const kinds = types.includes(saved) ? types : [...types, saved];
  const message = (field: 'orderType' | 'dishId') => (error?.field === field ? t(`errors.${error.reason}`) : undefined);

  return (
    <FormSection title={t('type.title')} body={t(kinds.includes('adha') ? (kinds.includes('cooked') ? 'type.bodyAll' : 'type.bodyAdha') : 'type.body')} invalid={!!error}>
      <div className="grid grid-cols-2 gap-s24 max-md:grid-cols-1">
        <FormField label={t('type.label')} hint={t(!types.includes(value.orderType) ? `type.${value.orderType}Off` : vendor && value.orderType === 'ready_meat' ? 'type.ready_meatVendorHint' : `type.${value.orderType}Hint`)} error={message('orderType')}>
          {({ id, describedBy, invalid }) => (
            <Select id={id} field aria-describedby={describedBy} invalid={invalid} disabled={disabled} value={value.orderType} onChange={(e) => onChange({ ...value, orderType: e.target.value as OrderDraft['orderType'] })}>
              {kinds.map((k) => <option key={k} value={k}>{t(`type.${k}`)}</option>)}
            </Select>
          )}
        </FormField>
        {value.orderType === 'cooked' && (
          <FormField label={t('dish.label')} hint={dishes === 'error' ? t('dish.loadFailed') : t('dish.hint')} error={message('dishId')}>
            {({ id, describedBy, invalid }) => (
              <Select id={id} field aria-describedby={describedBy} invalid={invalid} value={value.dishId} onChange={(e) => onChange({ ...value, dishId: e.target.value })}>
                <option value="">{t('dish.choose')}</option>
                {options.map((d) => <option key={d.id} value={d.id}>{nameOf(d.name, locale)}</option>)}
              </Select>
            )}
          </FormField>
        )}
      </div>
    </FormSection>
  );
}
