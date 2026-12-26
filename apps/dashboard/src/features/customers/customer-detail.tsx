'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { InputField } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { RowLink } from '@/components/ui/row-link';
import { useFeatures } from '@/features/flags/context';
import { useCan } from '@/features/staff/me-context';
import { BADGE, nameOf } from '@/features/orders/format';
import type { OrderSummary, Page } from '@/features/orders/types';
import { Link, useRouter } from '@/i18n/navigation';
import { dayOf } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { averageOrder, type Customer } from './types';

const card = 'flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s20';

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-s4 tabular-nums">
      <h2 className="text-body-m text-ink-2">{label}</h2>
      <p className="break-words text-h2 text-ink max-md:text-h3">{value}</p>
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-s12 text-body-m">
      <dt className="text-ink-2">{label}</dt>
      <dd className="text-end text-ink">{value}</dd>
    </div>
  );
}

/**
 * «تفاصيل العميل» (135:51930 and its states 135:52094 loading, 135:52232 empty, 135:52415 error, 135:52558 not allowed):
 * the totals, the last orders (found by mobile), the customer's data, and «تعليق الحساب» with a reason or «إلغاء
 * التعليق». Agreed differences (not in the contract): no city, default address or «إرسال إشعار»; no month-on-month change.
 */
export function CustomerDetail({ id }: { id: string }) {
  const t = useTranslations('customers');
  const ts = useTranslations('state');
  const to = useTranslations('orders');
  const locale = useLocale();
  const router = useRouter();
  const { wallet, loyalty } = useFeatures();
  const canLoyalty = useCan('loyalty');
  const points = loyalty && canLoyalty; // QA U-13: the points page is the loyalty area's
  const [c, setC] = useState<Customer | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');
  const [orders, setOrders] = useState<OrderSummary[] | 'loading' | 'error'>('loading');
  const [blocking, setBlocking] = useState(false);
  const [unblocking, setUnblocking] = useState(false);
  const [reason, setReason] = useState('');
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setC('loading');
    try {
      const next = await panelFetch<Customer>('admin', `/api/admin/customers/${id}`);
      setC(next);
      setOrders('loading');
      panelFetch<Page<OrderSummary>>('admin', `/api/admin/orders?${new URLSearchParams({ q: next.phone, limit: '5' })}`).then((p) => setOrders(p.items), () => setOrders('error'));
    } catch (e) {
      setC(e instanceof ApiError && e.code === 'NOT_FOUND' ? 'missing' : failedState(e));
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  async function act(path: 'block' | 'unblock') {
    if (path === 'block' && !reason.trim()) return setShown(true);
    setBusy(true);
    try {
      setC(await panelFetch<Customer>('admin', `/api/admin/customers/${id}/${path}`, { method: 'POST', ...(path === 'block' && { body: JSON.stringify({ reason: reason.trim() }) }) }));
      setBlocking(false);
      setUnblocking(false);
      toast('success', t(path === 'block' ? 'blocked' : 'unblocked'));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? ts('denied.title') : t('failed'));
    } finally {
      setBusy(false);
    }
  }

  const columns = useMemo<ColumnDef<OrderSummary, unknown>[]>(
    () => [
      { id: 'number', header: to('cols.number'), meta: { width: 140, skeleton: 70 }, cell: ({ row: { original: o } }) => <RowLink href={`/admin/orders/${o.id}`} className="text-ember"><bdi dir="ltr">{o.number}</bdi></RowLink> },
      { id: 'vendor', header: to('cols.vendor'), meta: { width: 180, skeleton: 100 }, cell: ({ row }) => nameOf(row.original.vendor.name, locale) },
      { id: 'status', header: to('cols.status'), meta: { width: 140, skeleton: 80 }, cell: ({ row }) => <Badge type={BADGE[row.original.status]}>{to(`statuses.${row.original.status}`)}</Badge> },
      { id: 'amount', header: to('cols.amount'), meta: { width: 130, skeleton: 70 }, cell: ({ row }) => sar(row.original.totalHalalas, locale) },
    ],
    [to, locale],
  );

  if (typeof c !== 'object') {
    return (
      <>
        <PageHeader breadcrumb={t('detail.breadcrumb', { name: '' })} title={t('title')} />
        {c === 'loading' && (
          <div role="status" aria-label={ts('loading')} className="flex w-full flex-col gap-s24">
            <div className="grid grid-cols-1 gap-s16 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[120px]" />)}</div>
            <Skeleton className="h-[280px] w-full" />
          </div>
        )}
        {c === 'missing' && <StateCard kind="search" title={t('detail.missing.title')} body={t('detail.missing.body')} action={<Link href="/admin/customers" className="text-label-m text-ember">{t('detail.missing.action')}</Link>} />}
        {c === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {c === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
        {c === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      </>
    );
  }

  const name = c.name ?? t('unnamed');
  const blocked = c.status === 'blocked';
  const avg = averageOrder(c);
  const toggle = blocked
    ? <Button variant="secondary" onClick={() => setUnblocking(true)}>{t('detail.unblock')}</Button>
    : <Button variant="secondary" onClick={() => { setReason(''); setShown(false); setBlocking(true); }}>{t('detail.block')}</Button>;
  return (
    <>
      <PageHeader breadcrumb={t('detail.breadcrumb', { name })} title={name} actions={toggle} />
      <div className="grid w-full grid-cols-2 gap-s16 border-b border-line pb-s16 max-md:[&>section:first-child]:col-span-2 md:grid-cols-3">
        <Kpi label={t('detail.orders')} value={c.ordersCount.toLocaleString('en')} />
        <Kpi label={t('detail.spent')} value={sar(c.totalSpentHalalas, locale)} />
        <Kpi label={t('detail.average')} value={avg === null ? '—' : sar(avg, locale)} />
      </div>
      <div className="flex w-full items-start gap-s24 max-lg:flex-col-reverse max-lg:items-stretch">
        <section aria-labelledby="last-orders" className="flex min-w-0 flex-1 flex-col gap-s12">
          <h2 id="last-orders" className="text-h3 text-ink">{t('detail.lastOrders')}</h2>
          {orders === 'error' ? (
            <p role="alert" className="text-body-m text-danger">{ts('error.body')}</p>
          ) : Array.isArray(orders) && orders.length === 0 ? (
            <p className="text-body-m text-ink-2">{t('detail.noOrders')}</p>
          ) : (
            <DataTable mobileCells={{ number: 'max-lg:order-1', status: 'max-lg:order-2 max-lg:justify-end', vendor: 'max-lg:order-3', amount: 'max-lg:order-4 max-lg:justify-end' }} label={t('detail.lastOrders')} columns={columns} data={Array.isArray(orders) ? orders : []} status={orders === 'loading' ? 'loading' : 'ready'} loadingRows={3}
              hasPrev={false} hasNext={false} onPrev={() => {}} onNext={() => {}} onRowClick={(o) => router.push(`/admin/orders/${o.id}`)} />
          )}
        </section>
        <aside className="flex w-[378px] shrink-0 flex-col gap-s24 max-lg:w-full">
          <section aria-labelledby="customer-data" className={card}>
            <h2 id="customer-data" className="text-h3 text-ink">{t('detail.data')}</h2>
            <dl className="flex flex-col gap-s12">
              <Row label={t('cols.phone')} value={<a href={`tel:${c.phone}`}><bdi dir="ltr">{c.phone}</bdi></a>} />
              {c.email && <Row label={t('detail.email')} value={<bdi dir="ltr">{c.email}</bdi>} />}
              <Row label={t('detail.joined')} value={dayOf(c.createdAt, locale)} />
              <Row label={t('cols.status')} value={<Badge type={blocked ? 'danger' : 'success'}>{t(`statuses.${c.status}`)}</Badge>} />
              {blocked && c.blockedReason && <Row label={t('detail.blockedReason')} value={c.blockedReason} />}
              {wallet && <Row label={t('detail.wallet')} value={sar(c.walletBalanceHalalas, locale)} />}
              <Row label={t('detail.marketing')} value={t(c.marketingConsent ? 'detail.yes' : 'detail.no')} />
            </dl>
            <div className="flex flex-wrap gap-s12">
              {toggle}
              {wallet && <Link href={`/admin/customers/${c.id}/wallet`} className="self-center text-label-m text-ember">{t('detail.openWallet')}</Link>}
              {points && <Link href={`/admin/customers/${c.id}/points`} className="self-center text-label-m text-ember">{t('detail.openPoints')}</Link>}
            </div>
          </section>
        </aside>
      </div>
      <ConfirmDialog open={blocking} onOpenChange={(o) => !busy && setBlocking(o)} title={t('detail.blockTitle', { name })} body={t('detail.blockBody')} confirmLabel={t('detail.block')} destructive loading={busy} onConfirm={() => void act('block')}>
        <InputField label={t('detail.reason')} maxLength={500} value={reason} error={shown && !reason.trim() ? t('detail.reasonRequired') : undefined} onChange={(e) => setReason(e.target.value)} />
      </ConfirmDialog>
      <ConfirmDialog open={unblocking} onOpenChange={(o) => !busy && setUnblocking(o)} title={t('detail.unblockTitle', { name })} body={t('detail.unblockBody')} confirmLabel={t('detail.unblock')} loading={busy} onConfirm={() => void act('unblock')} />
    </>
  );
}
