'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { StatusTimeline } from '@/components/ui/status-timeline';
import { nameOf } from '@/features/orders/format';
import { longDay } from '@/lib/calendar';
import { at } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { feeCreditOf } from '../visits/fee-credit';
import { AnimalBadge } from '../visits/parts';
import { feeOf, refundOf, slotOf, STATUS_BADGE, timelineOf } from './format';
import { type AdminVisit, FEATURE_DISABLED } from './types';

const box = 'flex w-full flex-col gap-s12 border-b border-line pb-s20 tabular-nums';

function Kv({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-s12">
      <dt className="text-body-m text-ink-2">{k}</dt>
      <dd className="text-end text-body-m text-ink">{v}</dd>
    </div>
  );
}

/** One farm-visit booking for the admin (visits.md §3.4 admin view), read only: no actions in this part (§11). */
export function VisitDetail({ id }: { id: string }) {
  const t = useTranslations('adminVisits');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [v, setV] = useState<AdminVisit | 'loading' | 'error' | 'denied' | 'soon' | 'missing' | 'disabled'>('loading');

  const load = useCallback(async () => {
    setV('loading');
    try {
      setV(await panelFetch<AdminVisit>('admin', `/api/admin/visits/${id}`));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      setV(code === 'NOT_FOUND' ? 'missing' : code === FEATURE_DISABLED ? 'disabled' : failedState(e));
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  const back = <BackButton label={t('detail.back')} panel="admin" />;
  const header = (title: string) => <PageHeader breadcrumb={t('breadcrumb')} title={title} actions={back} />;
  if (v === 'loading') return <>{header(t('detail.title'))}<div role="status" aria-label={ts('loading')} className="flex flex-col gap-s16">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div></>;
  if (v === 'missing') return <>{header(t('detail.title'))}<StateCard kind="search" title={t('detail.notFound.title')} body={t('detail.notFound.body')} /></>;
  if (v === 'disabled') return <>{header(t('detail.title'))}<StateCard kind="soon" title={t('disabled.title')} body={t('disabled.body')} /></>;
  if (v === 'denied') return <>{header(t('detail.title'))}<StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} /></>;
  if (v === 'soon') return <>{header(t('detail.title'))}<StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} /></>;
  if (v === 'error') return <>{header(t('detail.title'))}<StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} /></>;

  const refund = refundOf(v);
  const credit = feeCreditOf(v);
  // §2: no moment is stored for the expiry (the type has no `paymentExpiresAt`), so its step shows without a time.
  const steps: { key: string; at?: string }[] = [...timelineOf(v), ...(v.status === 'expired' ? [{ key: 'expiredAt' }] : [])];
  const final = ['cancelled', 'no_show', 'expired'].includes(v.status);
  return (
    <>
      {header(t('detail.titleOf', { number: `\u2066${v.number}\u2069` } /* LTR isolate inside RTL */))}
      <div className="flex flex-col gap-s24 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-s24">
          <section aria-labelledby="vis-booking" className={box}>
            <div className="flex items-center justify-between gap-s8">
              <h2 id="vis-booking" className="text-h2 text-ink">{t('detail.booking')}</h2>
              <Badge type={STATUS_BADGE[v.status]}>{t(`statuses.${v.status}`)}</Badge>
            </div>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('detail.vendor')} v={<span className="inline-flex items-center gap-s4">{nameOf(v.vendor.name, locale)}{v.vendor.isPlatform && <Badge type="brand">{t('platform')}</Badge>}</span>} />
              <Kv k={t('detail.customer')} v={<>{v.customer.name ?? '—'} · <bdi dir="ltr">{v.customer.phone}</bdi></>} />
              <Kv k={t('detail.day')} v={longDay(v.date, locale)} />
              <Kv k={t('detail.slot')} v={slotOf(v, locale)} />
              <Kv k={t('detail.visitors')} v={t('visitors', { count: v.visitors })} />
            </dl>
          </section>
          <section aria-labelledby="vis-animals" className={box}>
            <h2 id="vis-animals" className="text-h3 text-ink">{t('detail.animals.title')}</h2>
            {!v.animals?.length ? (
              <p className="text-body-m text-ink-2">{t('detail.animals.empty')}</p>
            ) : (
              <ul className="flex flex-col">
                {v.animals.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-s16 gap-y-s8 border-b border-line py-s12 last:border-b-0">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-label-l text-ink">
                        <bdi dir="ltr">{a.number}</bdi> · {t('detail.animals.tag')} <bdi dir="ltr">{a.tagNumber}</bdi>
                      </span>
                      <span className="text-body-m text-ink-2">{t('detail.animals.price')}: {sar(a.agreedPriceHalalas, locale)}</span>
                    </span>
                    <AnimalBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <StatusTimeline label={t('detail.timeline')} steps={steps.map((s, i) => ({
            key: s.key,
            label: t(`detail.events.${s.key}`),
            time: s.at && at(s.at, locale),
            state: i === steps.length - 1 && !final && v.status !== 'completed' ? 'current' : 'done',
            danger: i === steps.length - 1 && final,
          }))} />
        </div>
        <div className="flex w-full flex-col gap-s24 lg:w-[388px] lg:shrink-0">
          <section aria-labelledby="vis-money" className={box}>
            <h2 id="vis-money" className="text-h3 text-ink">{t('detail.money')}</h2>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('detail.fee')} v={feeOf(v.feeHalalas, t, locale)} />
              {/* P5U2-3: the vendor detail's states (fee-credit.ts), so a used or void credit no longer reads "after check-in". */}
              {v.feeHalalas > 0 && <Kv k={t('detail.feeCredit')} v={credit === 'now' ? `${sar(v.feeCreditHalalas, locale)} · ${t('detail.credit.now')}` : t(`detail.credit.${credit}`)} />}
              <Kv k={t('detail.paidWith')} v={v.paidWith ? t(`paidWith.${v.paidWith}`) : '—'} />
              {v.feePaidAt && <Kv k={t('detail.feePaidAt')} v={at(v.feePaidAt, locale)} />}
              {v.payment && <Kv k={t('detail.payment')} v={`${sar(v.payment.amountHalalas, locale)} · ${t(`paymentStatus.${v.payment.status}`)}`} />}
            </dl>
          </section>
          {(v.status === 'cancelled' || refund) && (
            <section aria-labelledby="vis-cancel" className={box}>
              <h2 id="vis-cancel" className="text-h3 text-ink">{t(v.status === 'expired' ? 'detail.refundTitle' : 'detail.cancellation')}</h2>
              <dl className="flex flex-col gap-s12">
                {v.cancelledBy && <Kv k={t('detail.cancelledBy')} v={t(`detail.by.${v.cancelledBy}`)} />}
                {v.cancelReason && <Kv k={t('detail.cancelReason')} v={v.cancelReason} />}
                {refund && <Kv k={t('detail.refund')} v={refund.halalas === 0 ? t('refund.none') : sar(refund.halalas, locale)} />}
                {refund?.status && <Kv k={t('detail.refundStatus')} v={t(`refundStatus.${refund.status}`)} />}
              </dl>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
