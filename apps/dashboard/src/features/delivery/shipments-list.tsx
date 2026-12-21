'use client';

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
import { toast } from '@/components/ui/toast';
import { CourierDialog } from '@/features/orders/courier-card';
import { dateOf } from '@/features/orders/format';
import { useCan } from '@/features/staff/me-context';
import { Link } from '@/i18n/navigation';
import { dayOf } from '@/lib/date';
import { sar } from '@/lib/money';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { NEXT, SHIPMENT_STATUSES, shortRef, type Shipment, type ShipmentPage, type ShipmentStatus } from './types';

const ASSIGNABLE: ShipmentStatus[] = ['created', 'assigned'];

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
    <nav aria-label={t('label')} className="flex h-12 w-full gap-s4 overflow-x-auto">
      {pages.map((p) => (
        <Link key={p.key} href={p.href} aria-current={p.key === current ? 'page' : undefined} className={cn('flex shrink-0 flex-col justify-between whitespace-nowrap px-s16 text-label-m', p.key === current ? 'text-ember' : 'text-ink-2')}>
          {t(p.key)}
          <span aria-hidden className={cn('w-full', p.key === current ? 'h-[3px] bg-ember' : 'h-px bg-line')} />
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
      ...(orders ? [{ id: 'order', header: t('cols.order'), meta: { width: 120, skeleton: 80 }, cell: ({ row }) => <Link href={`/admin/orders/${row.original.orderId}`} className="text-ember underline-offset-2 hover:underline">{t('openOrder')}</Link> } satisfies ColumnDef<Shipment, unknown>] : []),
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
      { id: 'status', header: t('cols.status'), meta: { width: 140, skeleton: 80 }, cell: ({ row }) => <Badge type={BADGE[row.original.status]}>{t(`statuses.${row.original.status}`)}</Badge> },
      { id: 'attempts', header: t('cols.attempts'), meta: { width: 100, skeleton: 40 }, cell: ({ row }) => row.original.attempts },
      { id: 'cod', header: t('cols.cod'), meta: { width: 130, skeleton: 70 }, cell: ({ row }) => (row.original.codAmountHalalas > 0 ? <bdi dir="ltr">{sar(row.original.codAmountHalalas, locale)}</bdi> : '—') },
      { id: 'date', header: t('cols.date'), meta: { width: 130, skeleton: 80 }, cell: ({ row }) => dayOf(row.original.createdAt, locale) },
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
              rowActions={(s) =>
                NEXT[s.status].length > 0 ? (
                  <Button size="S" variant="secondary" className="max-lg:static" aria-label={t('moveFor', { ref: shortRef(s.id) })} onClick={() => setMoving(s)}>{t('move')}</Button>
                ) : null
              }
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
