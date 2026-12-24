'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass, FormField } from '@/components/ui/form-field';
import { toast } from '@/components/ui/toast';
import { dayOf, timeOf } from '@/lib/date';
import { sar } from '@/lib/money';
import { panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { NOTE_MAX, type Order, timelineActor } from './types';

/** «ملاحظة داخلية» (ADM-DSH-2, no frame: a side card): the admins' note, never shown to the customer or the store. */
export function InternalNoteCard({ order, className, onSaved }: { order: Order; className: string; onSaved: (o: Order) => void }) {
  const t = useTranslations('orderDetail.note');
  const [note, setNote] = useState(order.internalNote ?? '');
  const [saving, setSaving] = useState(false);
  const changed = note.trim() !== (order.internalNote ?? '');
  async function save() {
    setSaving(true);
    try {
      const o = await panelFetch<Order>('admin', `/api/admin/orders/${order.id}/internal-note`, { method: 'PATCH', body: JSON.stringify({ note: note.trim() }) });
      setNote(o.internalNote ?? '');
      onSaved(o);
      toast('success', t(o.internalNote ? 'saved' : 'cleared'));
    } catch {
      toast('error', t('failed'));
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className={className} aria-labelledby="note-title">
      <h2 id="note-title" className="text-h3 text-ink">{t('title')}</h2>
      <FormField label={t('label')} hint={t('hint')}>
        {({ id, describedBy }) => (
          <textarea id={id} aria-describedby={describedBy} rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)}
            className={cn(fieldClass(false), 'h-auto min-h-[96px] resize-y py-[13px] focus:py-[12px]')} />
        )}
      </FormField>
      <Button size="S" variant="secondary" className="self-start" loading={saving} disabled={!changed} onClick={() => void save()}>{t('save')}</Button>
    </section>
  );
}

/** «السجل الكامل» (ADM-DSH-2): everything that happened to the order, oldest first, in the API's words. */
export function OrderTimelineCard({ order, className }: { order: Order; className: string }) {
  const t = useTranslations('orderDetail.timeline');
  const locale = useLocale();
  if (order.timeline.length === 0) return null;
  return (
    <section className={className} aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="text-h3 text-ink">{t('title')}</h2>
      <ol className="flex flex-col gap-s12">
        {order.timeline.map((e, i) => (
          <li key={i} className="flex flex-col gap-s4 border-s-2 border-line ps-s12">
            <span className="text-body-m text-ink">
              {locale === 'en' ? e.labelEn : e.labelAr}
              {e.amountHalalas !== null && <> · <bdi dir="ltr">{sar(e.amountHalalas, locale)}</bdi></>}
            </span>
            <span className="text-caption text-ink-2">
              {dayOf(e.at, locale)} · {timeOf(e.at, locale)}
              {e.actorName && <> · {t('by', { name: timelineActor(e, order.cookingJob?.kitchenName, locale) ?? '' })}</>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
