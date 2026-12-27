'use client';

import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Button, buttonVariants } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimeInput } from '@/components/ui/date-picker';
import { FormField, InputField } from '@/components/ui/form-field';
import { Notice } from '@/components/ui/notice';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { StatusTimeline, type TimelineStep } from '@/components/ui/status-timeline';
import { toast } from '@/components/ui/toast';
import { useFeatures } from '@/features/flags/context';
import { Link } from '@/i18n/navigation';
import { cancelReason } from '@/lib/cancel-reason';
import { timeOf } from '@/lib/date';
import { halalasOf, sar, sarInput, weight } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, ORDER_TRANSITION_NOT_ALLOWED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import type { OrdersPanel } from './backend';
import { code39 } from './barcode';
import { Badge } from '@/components/ui/badge';
import { BADGE, dateOf, hm, mapsDirections, nameOf } from './format';
import { SlotField } from './slot-field';
import { InternalNoteCard, OrderTimelineCard } from './admin-cards';
import { CourierCard } from './courier-card';
import { FreshnessForm } from './freshness-form';
import { validateSlaughterTime } from './slaughter-time';
import { awaitsCodReview, canReschedule } from './state-machine';
import { useOrderEvents } from './use-order-events';
import type { DayOption, Order, OrderAction, OrderStatus } from './types';
import { usePlatformVendorId } from '@/features/staff/me-context';
import { OrderCookingCard } from '@/features/cooking/order-cooking-card';
import { adminJobOf } from '@/features/cooking/types';

const PinMap = dynamic(() => import('@/features/vendor-onboarding/pin-map').then((m) => m.PinMap), { ssr: false });

const card = 'flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s20';
const actions: Partial<Record<OrderStatus, OrderAction>> = {
  confirmed: 'accept', preparing: 'start-preparing', ready: 'mark-ready', collected: 'mark-collected',
};
type Dialog = 'startPreparing' | 'cancel' | 'refund' | 'codReject' | 'reschedule' | null;
type State = Order | 'loading' | 'error' | 'denied' | 'notFound' | 'soon';

/** What a cancel gives back (PAY-API-1 / WAL-API-1), as the mock does: the wallet part always to the wallet, the gateway part only once captured. */
/** The wallet part kept: taken less given back (an online part that failed returns it, QA M-11). */
/** What the wallet paid (#686): never a declined or expired order's held part. */
export const walletPaidOf = (o: Order) => o.payment.walletPaidHalalas;
export const refundOf = (o: Order) => ({ paid: o.payment.status === 'captured' ? o.payment.cardOrCashPaidHalalas : 0, wallet: walletPaidOf(o) - o.payment.walletGivenBackHalalas });

/**
 * ORD-DSH-1: one order (135:49134 and its states) for admins and vendors: items with their options, payment and
 * delivery, customer contact, the address on the map, the status timeline with the moves the state machine allows,
 * and for admins the COD review, cancel & refund (135:49317) and reschedule (135:49465). The printable A6 label
 * (135:49613) replaces the body.
 */
export function OrderDetail({ panel, id }: { panel: OrdersPanel; id: string }) {
  const t = useTranslations('orderDetail');
  const to = useTranslations('orders');
  const ts = useTranslations('state');
  const tc = useTranslations('catalog.form');
  const locale = useLocale();
  const [order, setOrder] = useState<State>('loading');
  const [view, setView] = useState<'detail' | 'label'>('detail');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const tr = useTranslations('cancelReasons');
  const reasonText = (r: string) => { const p = cancelReason(r); return p.code ? [tr(p.code), p.text].filter(Boolean).join(' · ') : r; };
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [refundTo, setRefundTo] = useState<'card' | 'wallet'>('card');
  const attempt = useRef(''); // the refund's Idempotency-Key: one per opened dialog, sent again on a retry
  const [amount, setAmount] = useState('');
  const [amountError, setAmountError] = useState<string>();
  const [days, setDays] = useState<DayOption[] | 'loading' | 'error'>('loading');
  const [day, setDay] = useState('');
  const [slotId, setSlotId] = useState('');
  const [slaughterTime, setSlaughterTime] = useState('');
  const [slaughterError, setSlaughterError] = useState<string>();

  // JAZLA's store from /admin/me, which every admin may read: an admin with orders but not vendors still gets the
  // courier and freshness actions on JAZLA's orders (QA U-21).
  const platformVendorId = usePlatformVendorId();

  const fetchOrder = useCallback(
    async (quiet = false) => {
      if (!quiet) setOrder('loading');
      try {
        setOrder(await panelFetch<Order>(panel, `/api/${panel}/orders/${id}`));
      } catch (e) {
        setOrder(e instanceof ApiError && e.code === 'NOT_FOUND' ? 'notFound' : failedState(e));
      }
    },
    [panel, id],
  );
  // Live: a committed change to this order (or a resync hint) re-reads it quietly; the manual actions below still do.
  useOrderEvents(panel, (hint) => {
    if (hint.orderId === undefined || hint.orderId === id) void fetchOrder(true);
  });
  useEffect(() => void fetchOrder(), [fetchOrder]);

  const o = typeof order === 'object' ? order : null;
  const admin = panel === 'admin';
  const { cancellation, kitchens } = useFeatures();
  const job = adminJobOf(o);
  // Reschedule is not in the contract yet: on the API it shows disabled, as drawn. Cancel & refund is CAN-API-1.
  const cancellable = !!o && admin && o.canCancel;
  // A returned order, or a cancelled one with money still held (a partial cancel refund, QA G-2).
  const refundable = !!o && admin && (o.status === 'returned' || o.status === 'cancelled') && o.refundableHalalas > 0;
  const openLabel = () => (view === 'label' ? window.print() : setView('label'));
  const header = (
    <PageHeader
      breadcrumb={o ? t('breadcrumb', { number: o.number }) : t('breadcrumbLoading')}
      title={o ? t('title', { number: o.number }) : t('titleLoading')}
      actions={
        o && (
          <>
            <Button variant="secondary" onClick={openLabel}>{t('printLabel')}</Button>
            {admin && (
              <Button variant="secondary" disabled={!cancellable} onClick={() => openDialog('cancel')}>
                {t('cancelRefund')}
              </Button>
            )}
          </>
        )
      }
    />
  );

  if (order === 'loading') {
    return (
      <>
        {header}
        <PanelLoading />
      </>
    );
  }
  if (!o) {
    return (
      <>
        {header}
        {order === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void fetchOrder()}>{ts('error.action')}</Button>} />}
        {order === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel={panel} />} />}
        {order === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} action={<BackButton label={ts('denied.action')} panel={panel} />} />}
        {order === 'notFound' && (
          <StateCard
            kind="orders"
            title={t('notFound.title')}
            body={t(admin ? 'notFound.adminBody' : 'notFound.body')}
            action={<Link href={`/${panel}/orders`} className={buttonVariants({ variant: 'secondary' })}>{t('notFound.action')}</Link>}
          />
        )}
      </>
    );
  }

  function openDialog(d: Dialog) {
    setSlaughterTime('');
    setSlaughterError(undefined);
    setReason('');
    setReasonError(undefined);
    setRefundTo(d === 'refund' && !o?.refundableCardHalalas ? 'wallet' : 'card');
    if (o) setAmount(sarInput(d === 'refund' ? o.refundableHalalas : refundOf(o).paid + refundOf(o).wallet));
    attempt.current = crypto.randomUUID();
    setAmountError(undefined);
    setDialog(d);
    if (d === 'reschedule') {
      setDays('loading');
      setDay('');
      setSlotId('');
      panelFetch<DayOption[]>('admin', `/api/admin/orders/${id}/reschedule`).then(
        (list) => {
          setDays(list);
          setDay(list.find((x) => x.isAvailable && (!!o!.adha || x.date !== o!.fulfilmentDate))?.date ?? '');
        },
        () => setDays('error'),
      );
    }
  }

  /** One action: the answer replaces the order and a toast says what happened; a race reloads the order. */
  async function act(key: string, url: string, body: object, success: string, headers?: HeadersInit) {
    setBusy(key);
    try {
      const next = await panelFetch<Order>(panel, url, { method: 'POST', body: JSON.stringify(body), headers });
      // The answer is the order as its detail reads it, timeline and courier included (#780).
      setOrder(next);
      setDialog(null);
      toast('success', success);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'NETWORK';
      if (code === 'VALIDATION_FAILED' && (dialog === 'cancel' || dialog === 'codReject' || dialog === 'refund')) return setReasonError(t(dialog === 'refund' ? 'refund.reasonRequired' : 'cancel.reasonRequired'));
      // What can still be refunded changed meanwhile (another refund): the field says the new maximum.
      if (code === 'REFUND_EXCEEDS_PAID') {
        const max = (e as ApiError).details as { refundableHalalas?: number } | undefined;
        return setAmountError(t(dialog === 'refund' ? 'refund.amountInvalid' : 'cancel.amountInvalid', { max: sar(max?.refundableHalalas ?? 0, locale) }));
      }
      if (code === 'DAY_NOT_AVAILABLE' || code === 'DAY_FULL') {
        toast('error', t('toast.dayGone'));
        return openDialog('reschedule');
      }
      if (key === 'preparing' && code === 'SLAUGHTER_TIME_REQUIRED') {
        if (dialog !== 'startPreparing') openDialog('startPreparing');
        setSlaughterError(t('slaughter.required'));
        return;
      }
      if (dialog === 'startPreparing' && (code === 'SLAUGHTER_TIME_INVALID' || code === 'VALIDATION_FAILED')) {
        setSlaughterError(t('slaughter.invalid'));
        return;
      }
      setDialog(null);
      if (code === PERMISSION_DENIED) return setOrder('denied');
      if (code === 'FEATURE_DISABLED') return toast('error', t('cancel.disabled'));
      const conflict = code === ORDER_TRANSITION_NOT_ALLOWED || code === 'TRANSACTION_CONFLICT' || code === 'ORDER_NOT_RETURNED';
      const said = conflict ? 'toast.conflict' : code === 'ORDER_SHIPMENT_REQUIRED' ? 'toast.shipmentRequired' : code === 'ORDER_READY_BY_KITCHEN' ? 'toast.readyByKitchen' :
        code === 'OCCASION_BALANCE_UNPAID' ? 'toast.balanceUnpaid' : code === 'SERVICE_UNAVAILABLE' ? 'toast.unavailable' : code === 'NOT_FOUND' ? 'toast.missing' : null;
      // A code this page has no text for (a new payment rule, say) says what the API says, in the page's language.
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : said ? t(said) : (e instanceof ApiError && e.serverMessage) || t('toast.failed'));
      // The moves changed (another user, the customer, an expiry): reload for the new allowedTransitions.
      if (conflict || code === 'NOT_FOUND' || code === 'ORDER_READY_BY_KITCHEN' || code === 'OCCASION_BALANCE_UNPAID') void fetchOrder(true);
    } finally {
      setBusy(null);
    }
  }

  const actionUrl = (action: string) => `/api/${panel}/orders/${id}/${action}`;
  const transitionMessage = (status: OrderStatus) => status === 'confirmed' && awaitsCodReview(o)
    ? t('toast.codConfirmed', { number: o.number })
    : t('toast.transitioned', { status: to(`statuses.${status}`) });

  function move(status: OrderStatus) {
    if (status === 'preparing' && !o!.slaughteredAt && (o!.orderType === 'carcass' || o!.orderType === 'adha')) {
      openDialog('startPreparing');
      return;
    }
    const action = actions[status];
    void act(status, actionUrl(action ?? 'transition'), action ? {} : { to: status }, transitionMessage(status));
  }

  function confirmDialog() {
    if (dialog === 'startPreparing') {
      const time = validateSlaughterTime(slaughterTime);
      if (time.error) {
        setSlaughterError(t(time.error));
        return;
      }
      void act('preparing', actionUrl('start-preparing'), time, transitionMessage('preparing'));
      return;
    }
    if (dialog === 'reschedule') {
      if (day && (!slots || slotId)) void act('reschedule', `/api/admin/orders/${id}/reschedule`, { date: day, ...(slots && { slotId }) }, t('toast.rescheduled'));
      return;
    }
    const r = reason.trim();
    if (!r || r.length > 500) return setReasonError(t(r ? 'cancel.reasonTooLong' : dialog === 'refund' ? 'refund.reasonRequired' : 'cancel.reasonRequired'));
    if (dialog === 'refund') {
      if (r.length < 3) return setReasonError(t('cancel.reasonTooShort'));
      if (!refund) return setAmountError(t('refund.amountInvalid', { max: sar(full, locale) }));
      // Left out when it is all of it, as for a cancel.
      const body = { reason: r, refundTo, ...(refund !== full && { refundHalalas: refund }) };
      return void act('refund', `/api/admin/orders/${id}/refund`, body, t('toast.refunded', { amount: sar(refund, locale), number: o!.number }), { 'Idempotency-Key': attempt.current });
    }
    // COD reject is a plain move to `cancelled` (nothing was paid); cancel & refund is CAN-API-1's route.
    if (dialog === 'codReject') return void act('cancel', `/api/${panel}/orders/${id}/transition`, { to: 'cancelled', note: r }, t('toast.cancelled', { number: o!.number }));
    if (r.length < 3) return setReasonError(t('cancel.reasonTooShort'));
    if (refund === null) return setAmountError(t('cancel.amountInvalid', { max: sar(full, locale) }));
    // Left out when it is all of it: the API then refunds what can still be refunded, even if that moved.
    void act('cancel', `/api/admin/orders/${id}/cancel`, { reason: r, refundTo, ...(refund !== full && { refundHalalas: refund }) }, t('toast.cancelled', { number: o!.number }));
  }

  // A returned order's refund is what the API still holds (`refundable*`); a cancel's is what was paid.
  const { paid, wallet } = dialog === 'refund' ? { paid: o.refundableCardHalalas, wallet: o.refundableHalalas - o.refundableCardHalalas } : refundOf(o);
  const full = paid + wallet;
  // The amount typed (SAR), or null when it is not 0 to `full`; `card` takes as much as the card paid, the rest goes to the wallet.
  const typed = halalasOf(amount);
  const refund = typed !== null && typed <= full ? typed : null;
  // While the amount is not valid the summary keeps the full amount, so it never names another destination (QA7 V-1).
  const shown = refund ?? full;
  const toCard = refundTo === 'card' ? Math.min(shown, paid) : 0;
  const methodName = `${to(`methods.${o.paymentMethod}`)}${o.payment.cardLast4 ? ` ••${o.payment.cardLast4}` : ''}`;
  const refundText =
    full === 0
      ? t('cancel.nothing')
      : refund === 0
        ? t('cancel.none')
        : toCard > 0
          ? t(shown > toCard ? 'cancel.split' : 'cancel.original', { amount: sar(toCard, locale), method: methodName, wallet: sar(shown - toCard, locale) })
          : t('cancel.wallet', { amount: sar(shown, locale) });
  const chosen = typeof days === 'object' ? days.find((x) => x.date === day) : undefined;
  // An Eid al-Adha order moves to a slot of the new day (#131); any other order to the day alone.
  const slots = o?.adha ? chosen?.slots : null;
  const slotWindow = slots ? slots.find((s) => s.id === slotId) : chosen?.window;
  // The moves come from the order (`allowedTransitions` for this caller); cancel has its own dialogs. COD review
  // (confirm / reject) is shown for both admin and vendor when `allowedTransitions` includes those moves.
  const codReview = awaitsCodReview(o);
  const canConfirm = codReview && o.allowedTransitions.includes('confirmed');
  const canReject = codReview && o.allowedTransitions.includes('cancelled');
  const transitions = o.allowedTransitions.filter((s) => s !== 'cancelled' && !(s === 'confirmed' && codReview) && !(s === 'ready' && job)); // D-4: the kitchen marks a cooking order ready
  const canRequestCourier = (!admin || o.vendor.id === platformVendorId) && o.status === 'ready' && o.fulfilment === 'delivery';
  const place = o.fulfilment === 'pickup' ? o.pickupPoint : o.address;
  const placeText = o.address
    ? [o.address.district, o.address.street, o.address.building, o.address.city].filter(Boolean).join('، ')
    : o.pickupPoint
      ? [nameOf(o.pickupPoint.name, locale), o.pickupPoint.address && nameOf(o.pickupPoint.address, locale)].filter(Boolean).join(' · ')
      : '';
  const slot = o.window ? t('payment.slotValue', { date: dateOf(o.fulfilmentDate, locale), start: hm(o.window.start, locale), end: hm(o.window.end, locale) }) : dateOf(o.fulfilmentDate, locale);
  // Why a disabled admin action is off, said next to it (QA U-17).
  const reschedulable = canReschedule(o);
  const closedText = (s: OrderStatus) => (['cancelled', 'returned', 'delivered', 'collected'].includes(s) ? t(`why.${s}`) : null);
  const whyNot = admin
    ? [!cancellable && (closedText(o.status) ?? t(cancellation ? 'why.cancel' : 'why.cancelOff')), !reschedulable && !closedText(o.status) && t(o.fulfilment === 'pickup' ? 'why.reschedulePickup' : 'why.reschedule')].filter(Boolean)
    : [];
  const freshness = (o.status === 'preparing' || o.status === 'ready') && (
    <section className={card}>
      <FreshnessForm key={o.id} panel={panel} order={o} />
    </section>
  );
  const actionsRow = (
    <div className="flex flex-col gap-s8">
      <div className="flex flex-wrap gap-s12">
        <Button variant="secondary" onClick={openLabel}>{t('printLabelA6')}</Button>
        {admin && (
          <>
            <Button size="S" variant="secondary" disabled={!reschedulable} aria-describedby={whyNot.length ? 'order-why-not' : undefined} onClick={() => openDialog('reschedule')}>{t('reschedule')}</Button>
            <Button size="S" variant="ghost" className="min-h-11 text-danger" disabled={!cancellable} aria-describedby={whyNot.length ? 'order-why-not' : undefined} onClick={() => openDialog('cancel')}>{t('cancelRefund')}</Button>
            {refundable && <Button size="S" onClick={() => openDialog('refund')}>{t('refund.action')}</Button>}
          </>
        )}
      </div>
      {whyNot.length > 0 && <p id="order-why-not" className="text-caption text-ink-2">{whyNot.join(' · ')}</p>}
    </div>
  );

  return (
    <>
      {header}
      {view === 'label' ? (
        <OrderLabel order={o} slot={slot} onBack={() => setView('detail')} />
      ) : (
        <div className="flex flex-col gap-s24 tabular-nums">
          <section className="grid items-center gap-s12 border-b border-line pb-s16 lg:grid-cols-2 lg:gap-s24">
            <div>
              <Badge type={BADGE[o.status]} size="M">{to(`statuses.${o.status}`)}</Badge>
              <dl>
                <Row
                  label={t('payment.customer')}
                  value={
                    <>
                      {o.customer.name ?? '—'} ·{' '}
                      <a href={`tel:${o.customer.phone.replace(/\s/g, '')}`} className="inline-flex min-h-11 items-center font-bold text-ember underline-offset-2 hover:underline">
                        <bdi dir="ltr">{o.customer.phone}</bdi>
                      </a>
                    </>
                  }
                />
              </dl>
            </div>
            <div className="flex flex-col gap-s12">
              {(canConfirm || canReject) && (
                <>
                  <Notice tone="sand" role="status" text={t('cod.notice')} />
                  <div className="flex gap-s12">
                    {canConfirm && <Button size="S" className="min-h-11 flex-1" loading={busy === 'confirmed'} disabled={!!busy} onClick={() => void move('confirmed')}>{t('cod.confirm')}</Button>}
                    {canReject && <Button size="S" variant="secondary" className="min-h-11 flex-1" disabled={!!busy} onClick={() => openDialog('codReject')}>{t('cod.reject')}</Button>}
                  </div>
                </>
              )}
              {(transitions.length > 0 || canRequestCourier) && (
                <div role="group" aria-label={t('status.actions')} className="flex flex-wrap gap-s12">
                  {transitions.map((s, i) => (
                    <Button key={s} size="S" variant={i === 0 ? 'primary' : 'secondary'} className="min-h-11 flex-1" loading={busy === s} disabled={!!busy} onClick={() => void move(s)}>
                      {t(`next.${s}`)}
                    </Button>
                  ))}
                  {canRequestCourier && (
                    <Button size="S" variant="secondary" className="min-h-11 flex-1" loading={busy === 'request-courier'} disabled={!!busy}
                      onClick={() => void act('request-courier', actionUrl('request-courier'), {}, t('toast.courierRequested'))}>
                      {t('requestCourier')}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </section>
          <div className="flex w-full items-start gap-s24 max-lg:flex-col max-lg:items-stretch">
            <div className="flex min-w-0 flex-1 flex-col gap-s24">
              <section className="flex flex-col gap-s12">
                <h2 className="text-h3 text-ink">{t('items.title', { count: o.items.length })}</h2>
                <div role="table" aria-label={t('items.title', { count: o.items.length })} className="overflow-hidden rounded-md border border-line">
                  <div role="row" className="flex h-12 items-center bg-sand px-s24 text-label-m text-ink max-md:px-s8">
                    <span role="columnheader" aria-label={t('items.image')} className="w-16 shrink-0 px-s8 max-md:w-auto" />
                    <span role="columnheader" className="min-w-0 flex-1 px-s8">{t('items.product')}</span>
                    <span role="columnheader" className="w-[90px] shrink-0 px-s8 max-md:w-auto">{t('items.qty')}</span>
                    <span role="columnheader" className="w-[140px] shrink-0 px-s8 max-md:w-auto">{t('items.price')}</span>
                  </div>
                  {o.items.map((i) => {
                    const opts = [
                      i.size.tag ? nameOf(i.size.tag, locale) : i.size.approxWeightGrams > 0 && weight(i.size.approxWeightGrams, locale),
                      i.cutting && t('items.cut', { value: nameOf(i.cutting.name, locale) }),
                      i.cook && t('items.cook', { value: nameOf(i.cook.name, locale) }),
                      i.packaging && i.packaging !== 'none' && t('items.packaging', { value: tc(`packaging.${i.packaging}`) }),
                      i.exclusions.length > 0 && t('items.without', { value: i.exclusions.map((x) => nameOf(x.name, locale)).join('، ') }),
                    ].filter(Boolean);
                    return (
                      <div key={i.id} role="row" className="flex min-h-16 items-center border-t border-line px-s24 text-body-m text-ink max-md:px-s8">
                        <span role="cell" className="w-16 shrink-0 px-s8 max-md:w-auto">
                          {i.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is
                            <img src={i.imageUrl} alt="" className="size-10 rounded-sm object-cover" />
                          ) : (
                            <span aria-hidden className="block size-10 rounded-sm bg-sand" />
                          )}
                        </span>
                        <span role="cell" className="flex min-w-0 flex-1 flex-col px-s8 py-s8">
                          {nameOf(i.name, locale)}
                          {opts.length > 0 && <span className="text-caption text-ink-2">{opts.join(' · ')}</span>}
                        </span>
                        <span role="cell" className="w-[90px] shrink-0 px-s8 max-md:w-auto">{i.quantity}</span>
                        <span role="cell" className="w-[140px] shrink-0 px-s8 max-md:w-auto">{sar(i.totalHalalas, locale)}</span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {!admin && freshness}
              <section className={card}>
                <h2 className="text-h3 text-ink">{t('payment.title')}</h2>
                <dl className="flex flex-col gap-s16">
                  <Row label={t('payment.subtotal')} value={sar(o.subtotalHalalas, locale)} />
                  {o.discountHalalas > 0 && <Row label={t('payment.discount')} value={`- ${sar(o.discountHalalas, locale)}`} />}
                  {o.fulfilment === 'delivery' && <Row label={t('payment.delivery')} value={sar(o.deliveryFeeHalalas, locale)} />}
                  {o.serviceFeeHalalas > 0 && <Row label={t('payment.serviceFee')} value={sar(o.serviceFeeHalalas, locale)} />}
                  <Row label={t('payment.total')} value={sar(o.totalHalalas, locale)} />
                  {/* An occasion is paid in parts (deposit, balance): what is paid and what is left in cash, straight from the API. */}
                  {o.occasionRequestId && <Row label={t('payment.paid')} value={sar(o.paidHalalas, locale)} />}
                  {o.occasionRequestId && o.cashToCollectHalalas > 0 && <Row label={t('payment.cashToCollect')} value={sar(o.cashToCollectHalalas, locale)} />}
                  {admin && o.occasionRequestId && (
                    <Row label={t('payment.occasion')} value={<Link href={`/admin/occasions/${o.occasionRequestId}`} className="text-ember underline-offset-2 hover:underline">{t('payment.openOccasion')}</Link>} />
                  )}
                  <Row label={t('payment.method')} value={methodName} />
                  {walletPaidOf(o) > 0 && o.paymentMethod !== 'wallet' && <Row label={t('payment.fromWallet')} value={sar(walletPaidOf(o), locale)} />}
                  {o.payment.walletGivenBackHalalas > 0 && <Row label={t('payment.walletGivenBack')} value={sar(o.payment.walletGivenBackHalalas, locale)} />}
                  {refundable && <Row label={t('payment.held')} value={sar(o.refundableHalalas, locale)} />}
                  {o.refunds.map((r) => (
                    <Row key={r.id} label={t(`payment.refund.${r.destination}`)} value={`${sar(r.amountHalalas, locale)} · ${t(`payment.refundStatus.${r.status}`)}`} />
                  ))}
                  <Row label={t('payment.store')} value={[nameOf(o.vendor.name, locale), o.vendor.city].filter(Boolean).join(' · ')} />
                  <Row label={t(o.fulfilment === 'pickup' ? 'payment.pickupSlot' : 'payment.slot')} value={slot} />
                  {o.notes && <Row label={t('payment.notes')} value={o.notes} />}
                  {o.cancelReason && <Row label={t('payment.cancelReason')} value={reasonText(o.cancelReason)} />}
                </dl>
                {actionsRow}
              </section>
            </div>

            <aside className="flex w-[378px] shrink-0 flex-col gap-s24 max-lg:w-full">
              <section className={card}>
                <h2 className="text-h3 text-ink">{t('status.title')}</h2>
                <StatusTimeline label={t('status.title')} steps={stepsOf(o, (k) => to(`statuses.${k}`), (k) => t(`status.steps.${k}`), locale)} />
              </section>

              {admin && kitchens && job && <OrderCookingCard job={job} className={card} />}
              {admin && o.fulfilment === 'delivery' && <CourierCard order={o} className={card} onAssigned={() => void fetchOrder(true)} />}

              {admin && <InternalNoteCard key={o.id} order={o} className={card} onSaved={setOrder} />}
              {admin && <OrderTimelineCard order={o} className={card} />}

              {admin && o.vendor.id === platformVendorId && freshness}

              {place && (
                <section className={card}>
                  <h2 className="text-h3 text-ink">{t(o.fulfilment === 'pickup' ? 'location.pickup' : 'location.delivery')}</h2>
                  {place.location && (
                    <div className="h-40 overflow-hidden rounded-md bg-sand">
                      <PinMap value={place.location} label={t(o.fulfilment === 'pickup' ? 'location.pickup' : 'location.delivery')} pin="address" />
                    </div>
                  )}
                  {/* The order's saved point (delivery address or pickup store), as the pin shows it. */}
                  {place.location && (
                    <a
                      href={mapsDirections(place.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ variant: 'secondary', size: 'S' })}
                    >
                      {t('location.openMaps')}
                    </a>
                  )}
                  <p className="text-body-m text-ink-2">{placeText}</p>
                  {o.address?.driverInstructions && <p className="text-body-m text-ink-2">{t('location.notes', { value: o.address.driverInstructions })}</p>}
                </section>
              )}
            </aside>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(v) => !v && !busy && setDialog(null)}
        title={dialog === 'startPreparing' ? t('next.preparing') : dialog === 'reschedule' ? t('rescheduleDialog.title', { number: o.number }) : dialog === 'codReject' ? t('codReject.title', { number: o.number }) : dialog === 'refund' ? t('refund.title', { number: o.number }) : t('cancel.title', { number: o.number })}
        body={
          dialog === 'startPreparing' ? t('slaughter.hint') : dialog === 'reschedule'
            ? chosen && slotWindow
              ? t('rescheduleDialog.body', { date: dateOf(chosen.date, locale), start: hm(slotWindow.start, locale), end: hm(slotWindow.end, locale) })
              : t('rescheduleDialog.pick')
            : dialog === 'codReject'
              ? t('codReject.body')
              : refundText
        }
        confirmLabel={dialog === 'startPreparing' ? t('next.preparing') : dialog === 'reschedule' ? t('rescheduleDialog.confirm') : dialog === 'codReject' ? t('codReject.confirm') : dialog === 'refund' ? t('refund.confirm') : t('cancel.confirm')}
        cancelLabel={dialog === 'cancel' || dialog === 'codReject' || dialog === 'refund' ? t('cancel.back') : undefined}
        destructive={dialog === 'cancel' || dialog === 'codReject' || dialog === 'refund'}
        loading={busy === 'cancel' || busy === 'refund' || busy === 'reschedule' || busy === 'preparing'}
        disabled={dialog === 'reschedule' && (!chosen || (!!slots && !slotId))}
        wide
        onConfirm={confirmDialog}
      >
        {dialog === 'startPreparing' && (
          <FormField label={t('slaughter.date')} error={slaughterError}>
            {({ id: fieldId, describedBy }) => (
              <DateTimeInput id={fieldId} value={slaughterTime} timeLabel={t('slaughter.time')} defaultTime="" invalid={!!slaughterError}
                aria-describedby={describedBy} onChange={(value) => { setSlaughterTime(value); setSlaughterError(undefined); }} />
            )}
          </FormField>
        )}
        {dialog === 'reschedule' &&
          (days === 'loading' ? (
            <p role="status" className="text-body-m text-ink-2">{ts('loading')}</p>
          ) : days === 'error' ? (
            <p role="alert" className="text-body-m text-danger">{ts('error.body')}</p>
          ) : (
            <FormField label={t('rescheduleDialog.day')}>
              {({ id: fid }) => (
                <Select id={fid} value={day} onChange={(e) => (setDay(e.target.value), setSlotId(''))} className="w-full">
                  <option value="" disabled>{t('rescheduleDialog.pick')}</option>
                  {days.map((x) => (
                    <option key={x.date} value={x.date} disabled={!x.isAvailable || (!o.adha && x.date === o.fulfilmentDate)}>
                      {dateOf(x.date, locale)}
                      {x.date === o.fulfilmentDate ? ` (${t('rescheduleDialog.current')})` : x.reason ? ` (${t(`rescheduleDialog.reasons.${x.reason}`)})` : ''}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
          ))}
        {dialog === 'reschedule' && slots && <SlotField slots={slots} value={slotId} onChange={setSlotId} current={chosen?.date === o.fulfilmentDate ? o.adha?.slotId : undefined} />}
        {(dialog === 'cancel' || dialog === 'refund') && full > 0 && (
          <InputField
            label={t('cancel.amount')}
            error={amountError}
            inputMode="decimal"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              // Over what can go back is said while typing, not only on confirm (QA7 V-1).
              const over = (halalasOf(e.target.value) ?? 0) > full;
              setAmountError(over ? t(dialog === 'refund' ? 'refund.amountInvalid' : 'cancel.amountInvalid', { max: sar(full, locale) }) : undefined);
            }}
          />
        )}
        {(dialog === 'cancel' || dialog === 'refund') && paid > 0 && (
          <div role="group" aria-label={t('cancel.refundTo')} className="flex flex-wrap gap-s8">
            <Chip selected={refundTo === 'card'} onClick={() => setRefundTo('card')}>{t('cancel.toOriginal', { method: methodName })}</Chip>
            <Chip selected={refundTo === 'wallet'} onClick={() => setRefundTo('wallet')}>{t('cancel.toWallet')}</Chip>
          </div>
        )}
        {(dialog === 'cancel' || dialog === 'codReject' || dialog === 'refund') && (
          <InputField
            label={t(dialog === 'refund' ? 'refund.reason' : 'cancel.reason')}
            error={reasonError}
            maxLength={500}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setReasonError(undefined);
            }}
          />
        )}
      </ConfirmDialog>
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-s12 text-body-m">
      <dt className="text-ink-2">{label}</dt>
      <dd className="text-end text-ink">{value}</dd>
    </div>
  );
}

/** Timeline of 135:49134: received, preparing, slaughtered and prepared, on the way, delivered (pickup: collected). */
function stepsOf(o: Order, statusLabel: (s: OrderStatus) => string, stepLabel: (s: string) => string, locale: string): TimelineStep[] {
  const path: OrderStatus[] = o.fulfilment === 'pickup' ? ['confirmed', 'preparing', 'ready', 'collected'] : ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
  const at = (s: OrderStatus) => [...o.history].reverse().find((h) => h.to === s)?.at;
  const reached = Math.max(-1, ...o.history.map((h) => path.indexOf(h.to === 'picked_up' ? 'ready' : h.to)));
  const steps: TimelineStep[] = path.map((s, i) => {
    const time = at(s);
    return { key: s, label: stepLabel(s), time: i <= reached && time ? timeOf(time, locale) : undefined, state: i < reached ? 'done' : i === reached ? 'current' : 'todo' };
  });
  const final = o.status === 'delivered' || o.status === 'collected';
  if (final) return steps.map((s) => ({ ...s, state: 'done' }));
  if (o.status === 'pending_payment' || o.status === 'new') return [{ key: o.status, label: statusLabel(o.status), time: timeOf(o.createdAt, locale), state: 'current' }, ...steps];
  if (o.status === 'cancelled' || o.status === 'delivery_failed' || o.status === 'returned') {
    const time = at(o.status);
    return [
      ...steps.slice(0, reached + 1).map((s) => ({ ...s, state: 'done' as const })),
      { key: o.status, label: statusLabel(o.status), time: time ? timeOf(time, locale) : undefined, state: 'current', danger: true },
    ];
  }
  return steps;
}

/** The A6 label (135:49613): order number, customer, store, slot, weight, and the Code 39 barcode of the number. */
function OrderLabel({ order: o, slot, onBack }: { order: Order; slot: string; onBack: () => void }) {
  const t = useTranslations('orderDetail.label');
  const locale = useLocale();
  const grams = o.items.reduce((a, i) => a + i.size.approxWeightGrams * i.quantity, 0);
  const bars = code39(o.number);
  return (
    <div className="flex min-h-[520px] w-full flex-col items-center justify-center gap-s16 bg-bg">
      <section className="print-label flex w-[420px] flex-col gap-s16 rounded-md border border-line bg-paper p-s20" aria-label={t('title')}>
        <h2 className="text-h3 text-ink print:hidden">{t('title')}</h2>
        <dl className="flex flex-col gap-s16">
          <Row label={t('number')} value={<bdi dir="ltr">{o.number}</bdi>} />
          <Row label={t('customer')} value={o.customer.name ?? '—'} />
          <Row label={t('store')} value={nameOf(o.vendor.name, locale)} />
          <Row label={t(o.fulfilment === 'pickup' ? 'pickupSlot' : 'slot')} value={slot} />
          {grams > 0 && <Row label={t('weight')} value={t('kg', { value: Number((grams / 1000).toFixed(2)) })} />}
        </dl>
        {bars && (
          <svg role="img" aria-label={t('barcode', { number: o.number })} viewBox={`0 0 ${bars.length} 56`} preserveAspectRatio="none" className="h-14 w-[168px] self-start text-ink">
            {[...bars].map((b, i) => (b === '1' ? <rect key={i} x={i} width={1} height={56} fill="currentColor" /> : null))}
          </svg>
        )}
      </section>
      <div className="flex gap-s12 print:hidden">
        <Button onClick={() => window.print()}>{t('print')}</Button>
        <Button variant="secondary" onClick={onBack}>{t('back')}</Button>
      </div>
    </div>
  );
}
