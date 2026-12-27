'use client';

import { tabBar, tabClass } from '@/components/ui/tab-styles';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FiltersBar } from '@/components/ui/filters-bar';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { FormField } from '@/components/ui/form-field';
import { toast } from '@/components/ui/toast';
import { CourierDialog } from '@/features/orders/courier-card';
import { dateOf, hm } from '@/features/orders/format';
import { SlotField } from '@/features/orders/slot-field';
import type { DayOption } from '@/features/orders/types';
import { useCan } from '@/features/staff/me-context';
import { Link } from '@/i18n/navigation';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { NEXT, SHIPMENT_STATUSES, shortRef, type Shipment, type ShipmentPage, type ShipmentStatus } from './types';

const ASSIGNABLE: ShipmentStatus[] = ['created', 'assigned'];
/** The open shipment of a ready order (created/assigned) or a failed delivery: the API reschedules both (QA U-6). */
const RESCHEDULABLE: ShipmentStatus[] = ['created', 'assigned', 'failed'];

export const BADGE: Record<ShipmentStatus, BadgeType> = {
  created: 'neutral', assigned: 'info', picked_up: 'info', in_transit: 'info', delivered: 'success', failed: 'danger', cancelled: 'neutral', returned: 'warning',
};

/** «التوصيل»: shipments, failed deliveries (the orders' «توصيل متعثر» view, where rescheduling and cancelling live) and cash on delivery. */
export function DeliveryTabs({ current }: { current: 'shipments' | 'cod' }) {
  const t = useTranslations('delivery.tabs');
  const cash = useCan('finance'); // the cash pages are the API's `finance` area
  const orders = useCan('orders'); // «التوصيل الفاشل» is the orders list's view (QA U-6)
  const pages = [
    { key: 'shipments', href: '/admin/delivery' },
    ...(orders ? [{ key: 'failed', href: '/admin/orders?view=failed' }] : []),
    ...(cash ? [{ key: 'cod', href: '/admin/delivery/cod' }] : []),
  ];
  return (
    <nav aria-label={t('label')} className={tabBar}>
      {pages.map((p) => (
        <Link key={p.key} href={p.href} aria-current={p.key === current ? 'page' : undefined} className={tabClass(p.key === current)}>
          {t(p.key)}
        </Link>
      ))}
    </nav>
  );
}

/**
 * DLV-DSH-1 «الشحنات» (135:54788, manual delivery since 2026-12-18): each shipment with its order, courier, status (failures
 * highlighted) and cash due, filtered by status and delivery day on the server, the manual status moves the API allows,
 * and «تعيين مندوب» (QA U-6). Agreed differences: no map, no KPI cards and no driver roster (the API has no courier
 * positions or list).
 */
export function ShipmentsList() {
  const t = useTranslations('delivery');
  const ts = useTranslations('state');
  const locale = useLocale();
  const orders = useCan('orders'); // the order page is the `orders` area's (QA U-6)
  const [status, setStatus] = useState<ShipmentStatus | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [data, setData] = useState<{ rows: Shipment[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [moving, setMoving] = useState<Shipment | null>(null);
  const [assigning, setAssigning] = useState<Shipment | null>(null);
  const [rescheduling, setRescheduling] = useState<Shipment | null>(null);
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const q = new URLSearchParams();
      if (status) q.set('status', status);
      if (from) q.set('from', from);
      if (to) q.set('to', to);
      if (cursor) q.set('cursor', cursor);
      const p = await panelFetch<ShipmentPage>('admin', `/api/admin/delivery/shipments${q.size ? `?${q}` : ''}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [status, from, to, cursor]);
  useEffect(() => void load(), [load]);

  const columns = useMemo<ColumnDef<Shipment, unknown>[]>(
    () => [
      { id: 'ref', header: t('cols.ref'), meta: { width: 120, skeleton: 80 }, cell: ({ row }) => <bdi dir="ltr">#{shortRef(row.original.id)}</bdi> },
      {
        id: 'order',
        header: t('cols.order'),
        meta: { width: 150, skeleton: 100 },
        // The order page is the `orders` area's: the number alone without it (QA U-6).
        cell: ({ row: { original: s } }) =>
          orders ? <Link href={`/admin/orders/${s.orderId}`} className="text-ember underline-offset-2 hover:underline"><bdi dir="ltr">{s.orderNumber}</bdi></Link> : <bdi dir="ltr">{s.orderNumber}</bdi>,
      },
      {
        id: 'courier',
        header: t('cols.courier'),
        meta: { width: 200, skeleton: 120 },
        cell: ({ row: { original: s } }) => (
          <span className="flex flex-col items-start">
            {s.courierName ? <>{s.courierName}{s.courierPhone && <bdi dir="ltr" className="text-caption text-ink-2">{s.courierPhone}</bdi>}</> : <span className="text-ink-2">{t('noCourier')}</span>}
            {/* The API assigns an active shipment not picked up yet. */}
            {s.active && ASSIGNABLE.includes(s.status) && (
              <button type="button" className="text-label-s text-ember underline-offset-2 hover:underline" aria-label={t('assignFor', { ref: shortRef(s.id) })} onClick={() => setAssigning(s)}>
                {t(s.courierName ? 'reassign' : 'assign')}
              </button>
            )}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('cols.status'),
        meta: { width: 140, skeleton: 80 },
        // The move sits under the badge like «تعيين مندوب» and «إعادة جدولة»: a text button overflowed the 52px actions cell (QA7 V-6).
        cell: ({ row: { original: s } }) => (
          <span className="flex flex-col items-start gap-s4">
            <Badge type={BADGE[s.status]}>{t(`statuses.${s.status}`)}</Badge>
            {NEXT[s.status].length > 0 && (
              <button type="button" className="text-label-s text-ember underline-offset-2 hover:underline" aria-label={t('moveFor', { ref: shortRef(s.id) })} onClick={() => setMoving(s)}>
                {t('move')}
              </button>
            )}
          </span>
        ),
      },
      { id: 'attempts', header: t('cols.attempts'), meta: { width: 100, skeleton: 40 }, cell: ({ row }) => row.original.attempts },
      { id: 'cod', header: t('cols.cod'), meta: { width: 130, skeleton: 70 }, cell: ({ row }) => (row.original.codAmountHalalas > 0 ? <bdi dir="ltr">{sar(row.original.codAmountHalalas, locale)}</bdi> : '—') },
      {
        id: 'date',
        header: t('cols.date'),
        meta: { width: 170, skeleton: 100 },
        cell: ({ row: { original: s } }) => (
          <span className="flex flex-col items-start">
            {dateOf(s.deliveryDate, locale)}
            {s.window && <span className="text-caption text-ink-2">{hm(s.window.start, locale)} – {hm(s.window.end, locale)}</span>}
            {s.active && RESCHEDULABLE.includes(s.status) && (
              <button type="button" className="text-label-s text-ember underline-offset-2 hover:underline" aria-label={t('rescheduleFor', { ref: shortRef(s.id) })} onClick={() => setRescheduling(s)}>
                {t('reschedule')}
              </button>
            )}
          </span>
        ),
      },
    ],
    [t, locale, orders],
  );

  // A new filter starts from its first page.
  const filter = (f: { status?: ShipmentStatus | ''; from?: string; to?: string }) => {
    if (f.status !== undefined) setStatus(f.status);
    if (f.from !== undefined) setFrom(f.from);
    if (f.to !== undefined) setTo(f.to);
    setCursors([undefined]);
  };
  const filtered = !!(status || from || to);
  const rows = typeof data === 'object' ? data.rows : [];
  const applied = [
    ...(status ? [{ key: 'status', label: t(`statuses.${status}`), onRemove: () => filter({ status: '' }) }] : []),
    ...(from ? [{ key: 'from', label: t('chip.from', { value: dateOf(from, locale) }), onRemove: () => filter({ from: '' }) }] : []),
    ...(to ? [{ key: 'to', label: t('chip.to', { value: dateOf(to, locale) }), onRemove: () => filter({ to: '' }) }] : []),
  ];
  const empty = typeof data === 'object' && rows.length === 0;

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <DeliveryTabs current="shipments" />
      {data === 'loading' && cursors.length === 1 ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        <>
          <FiltersBar clearLabel={t('clear')} applied={applied}>
            <Select aria-label={t('status')} value={status} onChange={(e) => filter({ status: e.target.value as ShipmentStatus | '' })} className="flex-1">
              <option value="">{t('status')}</option>
              {SHIPMENT_STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
            </Select>
            <DatePicker aria-label={t('from')} placeholder={t('from')} value={from} onChange={(d) => filter({ from: d, ...(to && d > to && { to: '' }) })} className="shrink-0" />
            <DatePicker aria-label={t('to')} placeholder={t('to')} value={to} min={from || undefined} onChange={(d) => filter({ to: d })} className="shrink-0" />
          </FiltersBar>
          {empty && cursors.length === 1 && !(typeof data === 'object' && data.next) ? (
            <StateCard kind="orders" title={t(filtered ? 'empty.title' : 'empty.noneTitle')} body={t(filtered ? 'empty.body' : 'empty.noneBody')} action={filtered ? <Button variant="secondary" onClick={() => filter({ status: '', from: '', to: '' })}>{t('clear')}</Button> : undefined} />
          ) : (
            <DataTable
              mobileLabels={['attempts','date']}
              mobileCells={{
                ref: 'max-lg:order-1',
                status: 'max-lg:order-2 max-lg:justify-end',
                order: 'max-lg:order-3',
                cod: 'max-lg:order-4 max-lg:justify-end',
                courier: 'max-lg:order-5 max-lg:col-span-2',
                date: 'max-lg:order-6 max-lg:col-span-2',
                attempts: 'max-lg:order-7 max-lg:col-span-2',
              }}
              inset
              label={t('title')}
              columns={columns}
              data={rows}
              status={data === 'loading' ? 'loading' : 'ready'}
              loadingRows={7}
              rowClassName={(s) => (s.status === 'failed' ? 'bg-danger-bg' : undefined)}
              hasPrev={cursors.length > 1}
              hasNext={typeof data === 'object' && !!data.next}
              onPrev={() => setCursors(cursors.slice(0, -1))}
              onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
            />
          )}
        </>
      )}
      {assigning && (
        <CourierDialog
          title={t('assignTitle', { ref: shortRef(assigning.id) })}
          current={assigning.courierName && assigning.courierPhone ? { name: assigning.courierName, phone: assigning.courierPhone } : null}
          url={`/api/admin/delivery/shipments/${assigning.id}/assign`}
          onClose={() => setAssigning(null)}
          onSaved={() => (setAssigning(null), void load())}
        />
      )}
      {rescheduling && <RescheduleDialog shipment={rescheduling} onClose={() => setRescheduling(null)} onDone={() => (setRescheduling(null), void load())} />}
      {moving && <MoveDialog shipment={moving} onClose={() => setMoving(null)} onDone={() => (setMoving(null), void load())} />}
    </>
  );
}

/** «تحديث الحالة»: the next statuses the API allows; the order moves with the shipment and the customer is told. */
function MoveDialog({ shipment, onClose, onDone }: { shipment: Shipment; onClose: () => void; onDone: () => void }) {
  const t = useTranslations('delivery');
  const options = NEXT[shipment.status];
  const [to, setTo] = useState<ShipmentStatus>(options[0]!);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      await panelFetch('admin', `/api/admin/delivery/shipments/${shipment.id}/status`, { method: 'POST', body: JSON.stringify({ status: to }) });
      toast('success', t('moved', { status: t(`statuses.${to}`) }));
      onDone();
    } catch {
      toast('error', t('moveFailed'));
      setBusy(false);
    }
  }
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && !busy && onClose()}
      title={t('moveTitle', { ref: shortRef(shipment.id) })}
      body={t('moveBody', { status: t(`statuses.${shipment.status}`) })}
      confirmLabel={t('move')}
      loading={busy}
      onConfirm={() => void save()}
    >
      <Select aria-label={t('moveTo')} field value={to} onChange={(e) => setTo(e.target.value as ShipmentStatus)}>
        {options.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
      </Select>
    </ConfirmDialog>
  );
}

/**
 * «إعادة جدولة» from the shipments page (QA U-6): the days the API offers for the order (GET …/reschedule-days, open to
 * the `delivery` area), then the new day; the customer is told by the API. The order page has the same dialog.
 */
function RescheduleDialog({ shipment, onClose, onDone }: { shipment: Shipment; onClose: () => void; onDone: () => void }) {
  const t = useTranslations('orderDetail');
  const ts = useTranslations('state');
  const td = useTranslations('delivery');
  const locale = useLocale();
  const [days, setDays] = useState<DayOption[] | 'loading' | 'error'>('loading');
  const [day, setDay] = useState('');
  const [slotId, setSlotId] = useState('');
  const [busy, setBusy] = useState(false);
  const read = useCallback(() => {
    setDays('loading');
    panelFetch<DayOption[]>('admin', `/api/admin/orders/${shipment.orderId}/reschedule`).then(
      (list) => (setDays(list), setDay(list.find((x) => x.isAvailable)?.date ?? ''), setSlotId('')),
      () => setDays('error'),
    );
  }, [shipment.orderId]);
  useEffect(read, [read]);
  const chosen = typeof days === 'object' ? days.find((x) => x.date === day) : undefined;
  // The row has no order: an Eid al-Adha order's days are the ones that come with slots (#131).
  const slots = chosen?.slots;
  const slotWindow = slots ? slots.find((s) => s.id === slotId) : chosen?.window;

  async function save() {
    if (!day || (slots && !slotId)) return;
    setBusy(true);
    try {
      await panelFetch('admin', `/api/admin/delivery/reschedule/${shipment.orderId}`, { method: 'POST', body: JSON.stringify({ date: day, ...(slots && { slotId }) }) });
      toast('success', t('toast.rescheduled'));
      onDone();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      setBusy(false);
      if (code === 'DAY_NOT_AVAILABLE' || code === 'DAY_FULL') return (toast('error', t('toast.dayGone')), read());
      toast('error', (e instanceof ApiError && e.serverMessage) || td('rescheduleFailed')); // ADHA_SLOT_REQUIRED and the like, in the API's words
      // The order moved meanwhile (picked up, cancelled): the row is read again rather than retried as it was.
      if (code && code !== 'NETWORK' && code !== 'VALIDATION_FAILED') onDone();
    }
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && !busy && onClose()}
      title={td('rescheduleTitle', { number: shipment.orderNumber })}
      body={chosen && slotWindow ? t('rescheduleDialog.body', { date: dateOf(chosen.date, locale), start: hm(slotWindow.start, locale), end: hm(slotWindow.end, locale) }) : t('rescheduleDialog.pick')}
      confirmLabel={t('rescheduleDialog.confirm')}
      loading={busy}
      wide
      disabled={!chosen || (!!slots && !slotId)}
      onConfirm={() => void save()}
    >
      {days === 'loading' ? (
        <p role="status" className="text-body-m text-ink-2">{ts('loading')}</p>
      ) : days === 'error' ? (
        <p role="alert" className="text-body-m text-danger">{ts('error.body')}</p>
      ) : (
        <FormField label={t('rescheduleDialog.day')}>
          {({ id }) => (
            <Select id={id} field value={day} onChange={(e) => (setDay(e.target.value), setSlotId(''))} className="w-full">
              <option value="" disabled>{t('rescheduleDialog.pick')}</option>
              {days.map((x) => (
                <option key={x.date} value={x.date} disabled={!x.isAvailable}>
                  {dateOf(x.date, locale)}
                  {x.reason ? ` (${t(`rescheduleDialog.reasons.${x.reason}`)})` : ''}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      )}
      {slots && <SlotField slots={slots} value={slotId} onChange={setSlotId} />}
    </ConfirmDialog>
  );
}
