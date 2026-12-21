'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InputField } from '@/components/ui/form-field';
import { PhoneInput } from '@/components/ui/phone-input';
import { toast } from '@/components/ui/toast';
import { ApiError, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { useCan } from '@/features/staff/me-context';
import { formatNational, toE164 } from '@/lib/phone';
import type { Order } from './types';

/** The statuses a delivery order has an open shipment in (from ready until delivered or returned). */
const WITH_SHIPMENT: Order['status'][] = ['ready', 'picked_up', 'out_for_delivery', 'delivery_failed'];

/**
 * «المندوب» (ADM-DSH-2, manual delivery; no frame of its own, the detail's side cards): who carries a delivery order, from
 * `order.courier`, and «تعيين مندوب» for staff with the `delivery` area (the API's, QA U-6). `onAssigned` reads the order again.
 */
export function CourierCard({ order, className, onAssigned }: { order: Order; className: string; onAssigned: () => void }) {
  const t = useTranslations('orderDetail.courier');
  const [open, setOpen] = useState(false);
  const delivery = useCan('delivery'); // the assign API is the `delivery` area's, not `orders`' (QA U-6)
  const canAssign = WITH_SHIPMENT.includes(order.status) && delivery;

  return (
    <section className={className} aria-labelledby="courier-title">
      <h2 id="courier-title" className="text-h3 text-ink">{t('title')}</h2>
      {order.courier ? (
        <p className="text-body-m text-ink">
          {order.courier.name} ·{' '}
          <a href={`tel:${order.courier.phone}`} className="underline-offset-2 hover:underline"><bdi dir="ltr">{order.courier.phone}</bdi></a>
        </p>
      ) : (
        <p className="text-body-m text-ink-2">{t(WITH_SHIPMENT.includes(order.status) ? 'none' : 'notYet')}</p>
      )}
      {canAssign && <Button size="S" variant="secondary" onClick={() => setOpen(true)}>{t(order.courier ? 'change' : 'assign')}</Button>}
      {open && (
        <CourierDialog
          title={t('dialogTitle', { number: order.number })}
          current={order.courier ?? null}
          url={`/api/admin/orders/${order.id}/courier`}
          onClose={() => setOpen(false)}
          onSaved={() => (setOpen(false), onAssigned())}
        />
      )}
    </section>
  );
}

/** «تعيين مندوب»: the courier's name and Saudi mobile, posted to `url` (the order's route or the shipment's). */
export function CourierDialog({ title, current, url, onClose, onSaved }: {
  title: string; current: { name: string; phone: string } | null; url: string; onClose: () => void; onSaved: () => void;
}) {
  const t = useTranslations('orderDetail.courier');
  const ts = useTranslations('state');
  const [name, setName] = useState(current?.name ?? '');
  const [phone, setPhone] = useState(current ? formatNational(current.phone.replace(/^\+966/, '')) : '');
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const errors = { name: name.trim() ? undefined : t('nameRequired'), phone: toE164(phone) ? undefined : t('phoneInvalid') };

  async function save() {
    setShown(true);
    if (errors.name || errors.phone || saving) return;
    setSaving(true);
    try {
      await panelFetch('admin', url, { method: 'POST', body: JSON.stringify({ courierName: name.trim(), courierPhone: toE164(phone) }) });
      toast('success', t('saved'));
      onSaved();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : t(code === 'ORDER_SHIPMENT_REQUIRED' ? 'noShipment' : code === 'VALIDATION_FAILED' ? 'phoneInvalid' : 'failed'));
      setSaving(false);
    }
  }

  return (
    <ConfirmDialog open onOpenChange={(o) => !o && !saving && onClose()} title={title} body={t('dialogBody')} confirmLabel={t('confirm')} loading={saving} onConfirm={() => void save()}>
      <InputField label={t('name')} maxLength={120} value={name} error={shown ? errors.name : undefined} onChange={(e) => setName(e.target.value)} />
      <PhoneInput label={t('phone')} placeholder="5X XXX XXXX" value={phone} error={shown ? errors.phone : undefined} onChange={setPhone} />
    </ConfirmDialog>
  );
}
