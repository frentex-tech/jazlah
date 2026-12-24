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
 * KIT-DSH-1 §5.4: a JAZLA product's order type, ready meat or a cooked dish (delivery only). An Adha product shows its
 * type as text: the Adha track owns it. No Figma frame: built from the DS as the product form's other sections.
 */
export function ProductOrderType({ value, current, error, onChange }: {
  value: OrderDraft;
  /** The product's saved dish, listed even when it is no longer active. */
  current: ProductDish | null;
  error: { field: 'orderType' | 'dishId'; reason: string } | null;
  onChange: (v: OrderDraft) => void;
}) {
  const t = useTranslations('kitchens.product');
  const locale = useLocale();
  const { dishes } = useActiveDishes();
  const list: ProductDish[] = typeof dishes === 'object' ? dishes : [];
  const options = current && !list.some((d) => d.id === current.id) ? [current, ...list] : list;
  const message = (field: 'orderType' | 'dishId') => (error?.field === field ? t(`errors.${error.reason}`) : undefined);

  return (
    <FormSection title={t('type.title')} body={t('type.body')} invalid={!!error}>
      {value.orderType === 'adha' ? (
        <p className="text-body-m text-ink">{t('type.adha')}</p>
      ) : (
        <div className="grid grid-cols-2 gap-s24 max-md:grid-cols-1">
          <FormField label={t('type.label')} hint={t(value.orderType === 'cooked' ? 'type.cookedHint' : 'type.readyHint')} error={message('orderType')}>
            {({ id, describedBy, invalid }) => (
              <Select id={id} field aria-describedby={describedBy} invalid={invalid} value={value.orderType} onChange={(e) => onChange({ ...value, orderType: e.target.value as OrderDraft['orderType'] })}>
                <option value="ready_meat">{t('type.ready_meat')}</option>
                <option value="cooked">{t('type.cooked')}</option>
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
      )}
    </FormSection>
  );
}
