'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InputField } from '@/components/ui/form-field';
import { PhoneInput } from '@/components/ui/phone-input';
import { toast } from '@/components/ui/toast';
import { ApiError, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { formatNational, toE164 } from '@/lib/phone';
import type { Order } from './types';

/** The statuses a delivery order has an open shipment in (from ready until delivered or returned). */
const WITH_SHIPMENT: Order['status'][] = ['ready', 'picked_up', 'out_for_delivery', 'delivery_failed'];

/**
 * «المندوب» (ADM-DSH-2, manual delivery; no frame of its own, the detail's side cards): who carries a delivery order, from
 * `order.courier`, and «تعيين مندوب» for the admin (name and mobile on the open shipment). `onAssigned` reads the order again.
 */
export function CourierCard({ order, className, onAssigned }: { order: Order; className: string; onAssigned: () => void }) {
  const t = useTranslations('orderDetail.courier');
  const ts = useTranslations('state');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const canAssign = WITH_SHIPMENT.includes(order.status);
  const errors = { name: name.trim() ? undefined : t('nameRequired'), phone: toE164(phone) ? undefined : t('phoneInvalid') };

  function start() {
    setName(order.courier?.name ?? '');
    setPhone(order.courier ? formatNational(order.courier.phone.replace(/^\+966/, '')) : '');
    setShown(false);
    setOpen(true);
  }
  async function save() {
    setShown(true);
    if (errors.name || errors.phone || saving) return;
    setSaving(true);
    try {
      await panelFetch('admin', `/api/admin/orders/${order.id}/courier`, { method: 'POST', body: JSON.stringify({ courierName: name.trim(), courierPhone: toE164(phone) }) });
      setOpen(false);
      toast('success', t('saved'));
      onAssigned();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : t(code === 'ORDER_SHIPMENT_REQUIRED' ? 'noShipment' : code === 'VALIDATION_FAILED' ? 'phoneInvalid' : 'failed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={className} aria-labelledby="courier-title">
      <h2 id="courier-title" className="text-h3 text-ink">{t('title')}</h2>
      {order.courier ? (
        <p className="text-body-m text-ink">
          {order.courier.name} ·{' '}
          <a href={`tel:${order.courier.phone}`} className="underline-offset-2 hover:underline"><bdi dir="ltr">{order.courier.phone}</bdi></a>
        </p>
      ) : (
        <p className="text-body-m text-ink-2">{t(canAssign ? 'none' : 'notYet')}</p>
      )}
      {canAssign && <Button size="S" variant="secondary" onClick={start}>{t(order.courier ? 'change' : 'assign')}</Button>}
      <ConfirmDialog open={open} onOpenChange={(o) => !saving && setOpen(o)} title={t('dialogTitle', { number: order.number })} body={t('dialogBody')} confirmLabel={t('confirm')} loading={saving} onConfirm={() => void save()}>
        <InputField label={t('name')} maxLength={120} value={name} error={shown ? errors.name : undefined} onChange={(e) => setName(e.target.value)} />
        <PhoneInput label={t('phone')} placeholder="5X XXX XXXX" value={phone} error={shown ? errors.phone : undefined} onChange={setPhone} />
      </ConfirmDialog>
    </section>
  );
}
