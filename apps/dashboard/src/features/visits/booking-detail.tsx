'use client';

import { notFound } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { Kv } from '@/features/feed/kv';
import { Link } from '@/i18n/navigation';
import { longDay } from '@/lib/calendar';
import { at, slotTime } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { feeCreditOf, type FeeCredit } from './fee-credit';
import { AnimalBadge, Card, PhoneLink, ReasonDialog, VisitBadge, VISITS_URL } from './parts';
import type { VendorVisitAction, VisitBooking } from './types';

type Animal = NonNullable<VisitBooking['animals']>[number];
const PATH: Record<VendorVisitAction, string> = { check_in: 'check-in', no_show: 'no-show', cancel: 'cancel' };
const TIMES = ['createdAt', 'bookedAt', 'feePaidAt', 'checkedInAt', 'noShowAt', 'cancelledAt', 'completedAt'] as const;
const CREDIT: Record<FeeCredit, string> = { off: 'feeCreditOff', none: 'feeCreditNone', used: 'feeCreditUsed', now: 'feeCreditNow', later: 'feeCreditLater', ended: 'feeCreditEnded' };

/** The animal statuses the vendor can still cancel (animals.md §4.1). */
const CANCELLABLE: Animal['status'][] = ['reserved', 'deposit_paid'];

/** A visit booking for its vendor (visits.md §3.4 vendor view, animals.md §4.5): no Figma frame, the house detail layout. */
export function BookingDetail({ id }: { id: string }) {
  const t = useTranslations('visits');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [b, setB] = useState<VisitBooking | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');
  const [dialog, setDialog] = useState<'no_show' | 'cancel' | Animal | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setB('loading');
    try {
      setB(await panelFetch<VisitBooking>('vendor', `/api/vendor/visits/${id}`));
    } catch (e) {
      if (!quiet) setB(e instanceof ApiError && e.code === 'NOT_FOUND' ? 'missing' : failedState(e));
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  if (b === 'missing') notFound();
  const header = <PageHeader breadcrumb={t('detail.breadcrumb')} title={t('detail.heading')} />;
  if (b === 'loading') {
    return (
      <>
        {header}
        <div role="status" aria-label={ts('loading')} className="flex w-full items-start gap-s24 max-lg:flex-col">
          <Skeleton className="h-[360px] flex-1 max-lg:w-full" />
          <Skeleton className="h-[360px] w-[380px] shrink-0 max-lg:w-full" />
        </div>
      </>
    );
  }
  if (typeof b !== 'object') {
    return (
      <>
        {header}
        {b === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {b === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="vendor" />} />}
        {b === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      </>
    );
  }

  function failed(e: unknown) {
    const code = e instanceof ApiError ? e.code : '';
    toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : (e instanceof ApiError && e.serverMessage) || t('failed'));
    // The booking or the animal moved meanwhile (the day passed, the customer cancelled): show it as it is now.
    if (code === 'VISIT_ACTION_NOT_ALLOWED' || code === 'ANIMAL_STATUS_CONFLICT' || code === 'NOT_FOUND') {
      setDialog(null);
      void load(true);
    }
  }

  async function act(action: VendorVisitAction) {
    const text = reason.trim();
    if (action === 'cancel' && (text.length < 2 || text.length > 300)) return setReasonError(t('detail.cancelAsk.error'));
    setBusy(action);
    try {
      const next = await panelFetch<VisitBooking>('vendor', `/api/vendor/visits/${id}/${PATH[action]}`, { method: 'POST', ...(action === 'cancel' && { body: JSON.stringify({ reason: text }) }) });
      setB(next);
      setDialog(null);
      toast('success', t(`detail.done.${action}`));
    } catch (e) {
      if (action === 'cancel' && e instanceof ApiError && e.code === 'VALIDATION_FAILED') setReasonError(t('detail.cancelAsk.error'));
      else failed(e);
    } finally {
      setBusy(null);
    }
  }

  async function cancelAnimal(a: Animal) {
    const note = reason.trim();
    if (note.length < 3 || note.length > 300) return setReasonError(t('detail.animals.ask.error'));
    setBusy(a.id);
    try {
      await panelFetch('vendor', `/api/vendor/animals/${a.id}/cancel`, { method: 'POST', body: JSON.stringify({ note }) });
      setDialog(null);
      toast('success', t('detail.animals.cancelled', { tag: a.tagNumber }));
      await load(true);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'VALIDATION_FAILED') setReasonError(t('detail.animals.ask.error'));
      else failed(e);
    } finally {
      setBusy(null);
    }
  }

  const open = (d: NonNullable<typeof dialog>) => {
    setReason('');
    setReasonError(undefined);
    setDialog(d);
  };
  const can = (a: VendorVisitAction) => b.allowedActions.includes(a);
  const registers = b.status === 'checked_in' || b.status === 'completed';
  const animals = b.animals ?? [];
  const credit = feeCreditOf(b);

  return (
    <>
      <PageHeader
        breadcrumb={t('detail.breadcrumb')}
        title={t('detail.title', { number: b.number })}
        actions={(registers || b.allowedActions.length > 0) && (
          <>
            {registers && <Link href={`${VISITS_URL}/${b.id}/animal`} className={buttonVariants()}>{t('detail.actions.register')}</Link>}
            {can('check_in') && <Button loading={busy === 'check_in'} disabled={busy !== null} onClick={() => void act('check_in')}>{t('detail.actions.check_in')}</Button>}
            {can('no_show') && <Button variant="secondary" disabled={busy !== null} onClick={() => open('no_show')}>{t('detail.actions.no_show')}</Button>}
            {can('cancel') && <Button variant="dangerOutline" disabled={busy !== null} onClick={() => open('cancel')}>{t('detail.actions.cancel')}</Button>}
          </>
        )}
      />
      <div className="flex w-full items-start gap-s24 max-lg:flex-col">
        <div className="flex min-w-0 flex-1 flex-col gap-s24 max-lg:w-full">
          <Card title={t('detail.booking')}>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('csv.status')} v={<VisitBadge status={b.status} />} />
              <Kv k={t('detail.date')} v={longDay(b.date, locale)} />
              <Kv k={t('detail.time')} v={t('detail.timeRange', { start: slotTime(b.start, locale), end: slotTime(b.end, locale) })} />
              <Kv k={t('detail.visitors')} v={t('week.visitors', { n: b.visitors })} />
              {b.cancelledBy && <Kv k={t('detail.cancelledBy')} v={t(`detail.by.${b.cancelledBy}`)} />}
              {b.cancelReason && <Kv k={t('detail.cancelReason')} v={<span dir="auto">{b.cancelReason}</span>} />}
            </dl>
          </Card>
          <Card title={t('detail.animals.title')}>
            {animals.length === 0 ? (
              <p className="text-body-m text-ink-2">{t('detail.animals.empty')}</p>
            ) : (
              <ul className="flex flex-col">
                {animals.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-s16 gap-y-s8 border-b border-line py-s12 last:border-b-0">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-label-l text-ink">
                        <bdi dir="ltr">{a.number}</bdi> · {t('detail.animals.tag')} <bdi dir="ltr">{a.tagNumber}</bdi>
                      </span>
                      <span className="text-body-m text-ink-2">{t('detail.animals.price')}: {sar(a.agreedPriceHalalas, locale)}</span>
                    </span>
                    <AnimalBadge status={a.status} />
                    {CANCELLABLE.includes(a.status) && (
                      <Button variant="dangerOutline" size="S" disabled={busy !== null} onClick={() => open(a)} aria-label={t('detail.animals.ask.title', { tag: a.tagNumber })}>
                        {t('detail.animals.cancel')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="flex w-[380px] shrink-0 flex-col gap-s24 max-lg:w-full">
          <Card title={t('detail.customer')}>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('detail.name')} v={b.customer.name ?? t('customer')} />
              <Kv k={t('detail.phone')} v={<PhoneLink phone={b.customer.phone} />} />
            </dl>
          </Card>
          <Card title={t('detail.payment')}>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('detail.fee')} v={b.feeHalalas === 0 ? t('detail.free') : sar(b.feeHalalas, locale)} />
              {b.feeHalalas > 0 && <Kv k={t('detail.paidWith')} v={b.paidWith ? t(`detail.methods.${b.paidWith}`) : t('detail.notPaid')} />}
              {b.feeHalalas > 0 && (
                <Kv k={t('detail.feeCredit')} v={credit === 'now' ? `${sar(b.feeCreditHalalas, locale)} · ${t('detail.feeCreditNow')}` : t(`detail.${CREDIT[credit]}`)} />
              )}
              {b.refundHalalas !== null && (
                <Kv k={t('detail.refund')} v={<>{sar(b.refundHalalas, locale)}{b.refundStatus && <Badge type={b.refundStatus === 'refunded' ? 'success' : 'warning'}>{t(`detail.refundStatus.${b.refundStatus}`)}</Badge>}</>} />
              )}
            </dl>
          </Card>
          <Card title={t('detail.history')}>
            <dl className="flex flex-col gap-s12">
              {TIMES.filter((k) => b[k]).map((k) => <Kv key={k} k={t(`detail.times.${k}`)} v={at(b[k]!, locale)} />)}
            </dl>
          </Card>
        </div>
      </div>

      {dialog === 'no_show' && (
        <ConfirmDialog open destructive onOpenChange={(o) => !o && !busy && setDialog(null)} title={t('detail.noShowAsk.title')} body={t('detail.noShowAsk.body')} confirmLabel={t('detail.actions.no_show')} cancelLabel={t('detail.keep')} loading={busy === 'no_show'} onConfirm={() => void act('no_show')} />
      )}
      {dialog === 'cancel' && (
        <ReasonDialog
          title={t('detail.cancelAsk.title')}
          body={t('detail.cancelAsk.body')}
          label={t('detail.cancelAsk.reason')}
          hint={t('detail.cancelAsk.hint')}
          error={reasonError}
          confirmLabel={t('detail.actions.cancel')}
          value={reason}
          onChange={(v) => (setReason(v), setReasonError(undefined))}
          loading={busy === 'cancel'}
          onConfirm={() => void act('cancel')}
          onClose={() => setDialog(null)}
        />
      )}
      {typeof dialog === 'object' && dialog && (
        <ReasonDialog
          title={t('detail.animals.ask.title', { tag: dialog.tagNumber })}
          body={t('detail.animals.ask.body')}
          label={t('detail.animals.ask.note')}
          hint={t('detail.animals.ask.hint')}
          error={reasonError}
          confirmLabel={t('detail.animals.ask.confirm')}
          value={reason}
          onChange={(v) => (setReason(v), setReasonError(undefined))}
          loading={busy === dialog.id}
          onConfirm={() => void cancelAnimal(dialog)}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
