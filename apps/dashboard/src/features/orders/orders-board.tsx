'use client';

import { BellRinging } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import type { Vendor } from '@/features/admin-vendors/types';
import { loadAll } from '@/features/catalog/client';
import { useFeatures } from '@/features/flags/context';
import { Link, useRouter } from '@/i18n/navigation';
import { at, riyadhToday } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import type { OrdersPanel } from './backend';
import { pollFeed, streamFeed } from './feed';
import { BADGE, nameOf } from './format';
import { LANES, toLanes, type Lane, type OrderAction, type OrderSummary, type Page } from './types';
import { useAlarm } from './use-alarm';
import { useCan } from '@/features/staff/me-context';

type Data = OrderSummary[] | 'loading' | 'error' | 'denied' | 'soon';

/**
 * VOP-DSH-1 (135:39184 and its states): the live orders board staff keep open all day, one Riyadh day in four lanes.
 * A new order rings until someone opens or accepts it (135:39379); the quick moves run here, the ones that need a form
 * (slaughter time, freshness photos, the label) open the order. Vendors see their own orders, admins every store's.
 */
export function OrdersBoard({ panel, live, initialDate }: { panel: OrdersPanel; live: boolean; initialDate?: string }) {
  const t = useTranslations('orders');
  const tb = useTranslations('orders.board');
  const td = useTranslations('orderDetail');
  const ts = useTranslations('state');
  const kitchens = useFeatures().kitchens; // KIT-DSH-1 §8: an order with a cooking job goes ready when its kitchen marks it
  const locale = useLocale();
  const router = useRouter();
  const [date, setDate] = useState(() => initialDate ?? riyadhToday());
  const [vendorId, setVendorId] = useState('');
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [data, setData] = useState<Data>('loading');
  const [feeding, setFeeding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const { ringing, ring, ack } = useAlarm((o) => ({ title: tb('notification.title'), body: tb('notification.body', { number: `\u2066${o.number}\u2069` }) }));

  const canStores = useCan('vendors');
  const stores = panel === 'admin' && canStores; // without vendors the store filter is hidden, not refused (QA U-22)
  useEffect(() => {
    if (stores) loadAll<Vendor>('admin', '/api/admin/vendors?status=active').then(setVendors, () => {});
  }, [stores]);

  const latest = useRef(0);
  const load = useCallback(
    async (quiet = false) => {
      const req = ++latest.current;
      if (!quiet) setData('loading');
      try {
        const orders = panel === 'admin'
          ? (await panelFetch<{ columns: { orders: OrderSummary[] }[] }>('admin', `/api/admin/orders/board?${new URLSearchParams({ date, ...(vendorId && { vendorId }) })}`)).columns.flatMap((c) => c.orders)
          // shortcut: the vendor API has no board route, so the day's first 50 orders; add a vendor board route when a store passes 50 a day.
          : (await panelFetch<Page<OrderSummary>>('vendor', `/api/vendor/orders?${new URLSearchParams({ fulfilmentDate: date, limit: '50' })}`)).items;
        if (req === latest.current) setData(orders);
        setFeeding(true);
      } catch (e) {
        const state = failedState(e);
        if (state !== 'error') setFeeding(false);
        if (!quiet && req === latest.current) setData(state);
      }
    },
    [panel, date, vendorId],
  );
  useEffect(() => void load(), [load]);

  // New orders ring whatever day is shown; every event reloads the day quietly (a burst: one read).
  const reload = useRef(load);
  reload.current = load;
  const bump = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!feeding) return;
    const later = () => {
      clearTimeout(bump.current);
      bump.current = setTimeout(() => void reload.current(true), 1_500);
    };
    const stop = (live ? streamFeed(panel) : pollFeed(panel)).subscribe((o) => (ring(o), later()), undefined, later);
    return () => {
      stop();
      clearTimeout(bump.current);
    };
  }, [panel, live, feeding, ring]);

  async function act(o: OrderSummary, action: OrderAction, success: string) {
    setBusy(`${o.id}:${action}`);
    try {
      await panelFetch(panel, `/api/${panel}/orders/${o.id}/${action}`, { method: 'POST', body: '{}' });
      if (action === 'accept') ack(o.id);
      toast('success', success);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'NETWORK';
      if (code === PERMISSION_DENIED) return setData('denied');
      const key = code === 'ORDER_TRANSITION_NOT_ALLOWED' || code === 'TRANSACTION_CONFLICT' ? 'toast.conflict' : code === 'ORDER_SHIPMENT_REQUIRED' ? 'toast.shipmentRequired' : code === 'ORDER_READY_BY_KITCHEN' ? 'toast.readyByKitchen' :
        code === 'OCCASION_BALANCE_UNPAID' ? 'toast.balanceUnpaid' : code === 'NOT_FOUND' ? 'toast.missing' : null;
      // A code with no text of our own says what the API says, in the page's language.
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : key ? td(key) : (e instanceof ApiError && e.serverMessage) || td('toast.failed'));
    } finally {
      setBusy(null);
      void load(true);
    }
  }

  const open = (id: string) => {
    ack(id);
    router.push(`/${panel}/orders/${id}`);
  };
  const first = ringing[0];
  const lanes = typeof data === 'object' ? toLanes(data) : null;

  function actions(o: OrderSummary) {
    const quick = (action: OrderAction, label: string, success: string, variant: 'primary' | 'secondary' = 'primary') => (
      <Button variant={variant} className="h-auto min-h-11 w-full whitespace-normal" loading={busy === `${o.id}:${action}`} disabled={!!busy} onClick={() => void act(o, action, success)}>{label}</Button>
    );
    const go = (label: string) => (
      <Link href={`/${panel}/orders/${o.id}`} onClick={() => ack(o.id)} className={cn(buttonVariants({ size: 'S', variant: 'secondary' }), 'min-h-11 w-full whitespace-normal')}>{label}</Link>
    );
    switch (o.status) {
      case 'new': return quick('accept', tb('accept'), td('toast.transitioned', { status: t('statuses.confirmed') }));
      case 'confirmed': return go(tb('setSlaughter'));
      case 'preparing': return <>{go(tb('freshness'))}{!(kitchens && o.hasCookingJob) && quick('mark-ready', tb('markReady'), td('toast.transitioned', { status: t('statuses.ready') }), 'secondary')}</>;
      case 'ready': return <>{go(td('printLabel'))}{o.fulfilment === 'pickup' ? quick('mark-collected', tb('markCollected'), td('toast.transitioned', { status: t('statuses.collected') }), 'secondary') : quick('request-courier', td('requestCourier'), td('toast.courierRequested'), 'secondary')}</>;
      default: return go(tb('track'));
    }
  }

  return (
    <>
      <PageHeader
        breadcrumb={tb('breadcrumb')}
        title={tb('title')}
        actions={<Link href={`/${panel}/orders`} className={buttonVariants({ variant: 'secondary' })}>{tb('list')}</Link>}
      />
      <div className="flex flex-wrap items-center gap-s12">
        <DatePicker aria-label={t('date')} placeholder={t('date')} value={date} onChange={(d) => setDate(d || riyadhToday())} className="shrink-0" />
        {stores && (
          <Select aria-label={t('vendor')} value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="min-w-[200px]">
            <option value="">{t('vendor')}</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{nameOf(v.name, locale)}</option>
            ))}
          </Select>
        )}
      </div>
      {first && (
        // 135:39379: the alert stays (and rings) until the order is opened or accepted.
        <div role="alert" className="flex flex-wrap items-center gap-s12 rounded-md border border-gold bg-gold-bg px-s16 py-s12">
          <BellRinging size={24} weight="fill" className="shrink-0 text-gold-text" aria-hidden />
          <p className="flex-1 text-body-m text-ink">{tb('alert', { number: `\u2066${first.number}\u2069`, count: ringing.length }) /* LTR-isolated in the sentence */}</p>
          <Button size="S" onClick={() => open(first.id)}>{tb('view')}</Button>
        </div>
      )}
      {data === 'loading' ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel={panel} />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : lanes && Object.values(lanes).every((l) => l.length === 0) ? (
        <StateCard kind="orders" title={tb('empty.title')} body={tb('empty.body')} />
      ) : (
        <>
        <nav aria-label={tb('overview')} className="grid grid-cols-2 gap-s8 xl:hidden">
          {(Object.keys(LANES) as Lane[]).map((lane) => (
            <a key={lane} href={`#lane-${lane}`} className="flex min-h-11 items-center justify-between gap-s4 rounded-md border border-line bg-paper px-s12 text-label-m text-ink">
              {tb(`lanes.${lane}`)} <strong className="tabular-nums">{lanes![lane].length}</strong>
            </a>
          ))}
        </nav>
        <div className="grid grid-cols-1 gap-s24 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {(Object.keys(LANES) as Lane[]).map((lane) => (
            <section id={`lane-${lane}`} tabIndex={-1} key={lane} aria-label={tb(`lanes.${lane}`)} className="flex min-w-0 scroll-mt-24 flex-col gap-s12">
              <h2 className="flex items-center justify-between border-b border-line pb-s8 text-h3 text-ink">
                {tb(`lanes.${lane}`)}
                <span className="text-label-m text-ink-2">{lanes![lane].length}</span>
              </h2>
              {lanes![lane].map((o) => (
                <article key={o.id} aria-label={t('open', { number: o.number })}
                  className={cn('flex flex-col gap-s8 rounded-md border bg-paper [overflow-wrap:anywhere] p-s12', ringing.some((r) => r.id === o.id) ? 'border-brand' : 'border-line')}>
                  <div className="flex flex-wrap items-center justify-between gap-s8">
                    <Link href={`/${panel}/orders/${o.id}`} onClick={() => ack(o.id)} className="whitespace-nowrap text-body-m font-bold text-ink"><bdi dir="ltr">{o.number}</bdi></Link>
                    <Badge type={BADGE[o.status]}>{t(`statuses.${o.status}`)}</Badge>
                  </div>
                  <p className="text-label-m text-ink">{o.customer.name ?? '—'}</p>
                  {!!o.itemNames?.length && <p className="text-body-m text-ink">{o.itemNames.map((n) => nameOf(n, locale)).join(locale === 'ar' ? '، ' : ', ')}{(o.itemCount ?? 0) > o.itemNames.length && <bdi> +{(o.itemCount ?? 0) - o.itemNames.length}</bdi>}</p>}
                  <time dateTime={o.createdAt} className="text-caption text-ink-2">{tb('placed', { time: at(o.createdAt, locale) })}</time>
                  {o.fulfilmentDate < riyadhToday() && <strong className="text-label-m text-danger">{tb('overdue')}</strong>}
                  <div className="flex flex-wrap items-center justify-between gap-s4 text-caption text-ink-2">
                    <span>{panel === 'admin' ? nameOf(o.vendor.name, locale) : tb(`fulfilment.${o.fulfilment}`)}</span>
                    <span className="text-label-m tabular-nums text-ink">{sar(o.totalHalalas, locale)}</span>
                  </div>
                  <div className="flex flex-col gap-s8">{actions(o)}</div>
                </article>
              ))}
            </section>
          ))}
        </div>
        </>
      )}
    </>
  );
}
