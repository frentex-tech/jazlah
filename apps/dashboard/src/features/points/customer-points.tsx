'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { InputField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { RowLink } from '@/components/ui/row-link';
import { dayOf, timeOf } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { pointsErrors, pointsOf, type Points, type PointsAdjustment, type PointsPage, type PointsTransaction } from './types';

type Draft = { type: PointsAdjustment['type']; amount: string; reason: string };
const EMPTY: Draft = { type: 'credit', amount: '', reason: '' };
const count = new Intl.NumberFormat('en-US'); // Latin digits with thousands commas, as amounts are written

/**
 * QA U-13: a customer's points, as the wallet page: balance and its value, tier, history, and a manual credit or debit
 * with a reason. Behind the `loyalty` flag (the page) and the loyalty permission (the route guard and the API).
 */
export function CustomerPoints({ customerId }: { customerId: string }) {
  const t = useTranslations('points');
  const ts = useTranslations('state');
  const locale = useLocale();
  const base = `/api/admin/customers/${customerId}/points`;
  const [points, setPoints] = useState<Points | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [page, setPage] = useState<PointsPage | 'loading' | 'error' | 'soon'>('loading');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [shown, setShown] = useState(false); // errors show after the first send
  const [saving, setSaving] = useState(false);
  const key = useRef<string>(crypto.randomUUID()); // one per attempt: a retry of the same attempt moves nothing twice

  const loadPoints = useCallback(async () => {
    setPoints('loading');
    try {
      setPoints(await panelFetch<Points>('admin', base));
    } catch (e) {
      setPoints(failedState(e));
    }
  }, [base]);
  const cursor = cursors[cursors.length - 1];
  const loadPage = useCallback(async () => {
    setPage('loading');
    try {
      setPage(await panelFetch<PointsPage>('admin', `${base}/transactions${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`));
    } catch (e) {
      setPage(failedState(e) === 'soon' ? 'soon' : 'error');
    }
  }, [base, cursor]);
  useEffect(() => void loadPoints(), [loadPoints]);
  useEffect(() => void loadPage(), [loadPage]);

  const columns = useMemo<ColumnDef<PointsTransaction, unknown>[]>(
    () => [
      {
        id: 'date',
        header: t('cols.date'),
        meta: { width: 200, skeleton: 120 },
        cell: ({ row: { original: r } }) => `${dayOf(r.createdAt, locale)} · ${timeOf(r.createdAt, locale)}`,
      },
      { id: 'kind', header: t('cols.kind'), meta: { width: 180, skeleton: 100 }, cell: ({ row }) => <Badge type={row.original.points >= 0 ? 'success' : 'warning'}>{t(`kinds.${row.original.type}`)}</Badge> },
      {
        id: 'amount',
        header: t('cols.amount'),
        meta: { width: 160, skeleton: 80 },
        cell: ({ row: { original: r } }) => (
          <bdi className={cn('text-label-m', r.points >= 0 ? 'text-success' : 'text-danger')}>
            {r.points >= 0 ? '+' : '−'}
            {count.format(Math.abs(r.points))}
          </bdi>
        ),
      },
      { id: 'balance', header: t('cols.balance'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => count.format(row.original.balanceAfterPoints) },
      {
        id: 'note',
        header: t('cols.note'),
        meta: { width: 320, skeleton: 160 },
        cell: ({ row: { original: r } }) =>
          r.orderId ? (
            <RowLink href={`/admin/orders/${r.orderId}`} className="text-label-m text-ember">{r.orderNumber ?? t('order')}</RowLink>
          ) : (
            <span className="text-body-m text-ink-2">{r.note ?? '—'}</span>
          ),
      },
    ],
    [t, locale],
  );

  const balance = typeof points === 'object' ? points.balancePoints : 0;
  const amount = pointsOf(draft.amount);
  const errors = pointsErrors({ type: draft.type, points: amount, reason: draft.reason, typed: draft.amount.trim() !== '' }, balance);
  const edit = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    key.current = crypto.randomUUID(); // a changed form is a new attempt
  };

  async function adjust() {
    setShown(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const p = await panelFetch<Points>('admin', `${base}/adjustments`, {
        method: 'POST',
        headers: { 'Idempotency-Key': key.current },
        body: JSON.stringify({ type: draft.type, points: amount, reason: draft.reason.trim() }),
      });
      setPoints(p);
      toast('success', t(draft.type === 'credit' ? 'credited' : 'debited', { points: count.format(amount!) }));
      setOpen(false);
      setDraft(EMPTY);
      setShown(false);
      key.current = crypto.randomUUID();
      if (cursors.length > 1) setCursors([undefined]);
      else void loadPage();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === 'POINTS_INSUFFICIENT') {
        toast('error', t('insufficient'));
        void loadPoints(); // the balance moved meanwhile
      } else toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? t('denied') : t('failed'));
    } finally {
      setSaving(false);
    }
  }

  const header = (
    <PageHeader
      breadcrumb={t('breadcrumb')}
      title={t('title')}
      actions={typeof points === 'object' && <Button onClick={() => setOpen(true)}>{t('adjust')}</Button>}
    />
  );
  if (typeof points !== 'object') {
    return (
      <>
        {header}
        {points === 'loading' && <Skeleton className="h-[120px] w-full" />}
        {points === 'error' && <StateCard kind="error" className="h-[360px]" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void loadPoints()}>{ts('error.action')}</Button>} />}
        {points === 'denied' && <StateCard kind="denied" className="h-[360px]" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
        {points === 'soon' && <StateCard kind="soon" className="h-[360px]" title={ts('soon.title')} body={ts('soon.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      </>
    );
  }

  const err = (f: 'points' | 'reason') => (shown && errors[f] ? t(`errors.${f}.${errors[f]}`, { balance: count.format(balance) }) : undefined);
  const tier = points.tier;
  return (
    <>
      {header}
      <div className="grid w-full grid-cols-2 gap-s16 border-b border-line pb-s16">
        <section aria-label={t('balance')} className="flex min-w-0 flex-col gap-s4 tabular-nums">
          <h2 className="text-body-m text-ink-2">{t('balance')}</h2>
          <p className="break-words text-display-l text-ink max-md:text-h1">{count.format(points.balancePoints)}</p>
          <p className="text-body-m text-ink-2">{t('worth', { value: sar(points.balanceValueHalalas, locale) })}</p>
          {points.expiringPoints > 0 && points.expiringAt && <p className="text-body-m text-warning">{t('expiring', { points: count.format(points.expiringPoints), date: dayOf(points.expiringAt, locale) })}</p>}
        </section>
        <section aria-label={t('tier')} className="flex min-w-0 flex-col gap-s4 tabular-nums">
          <h2 className="text-body-m text-ink-2">{t('tier')}</h2>
          <p className="text-h1 text-ink">{t(`tiers.${tier.current}`)}</p>
          <p className="text-body-m text-ink-2">
            {tier.nextTier && tier.pointsToNext !== null ? t('toNext', { points: count.format(tier.pointsToNext), tier: t(`tiers.${tier.nextTier}`) }) : t('top')}
          </p>
          <p className="text-caption text-ink-2">{t('earned12m', { points: count.format(tier.earnedPoints12m) })}</p>
        </section>
      </div>

      <section aria-labelledby="points-history" className="flex w-full flex-col gap-s12">
        <h2 id="points-history" className="text-h2 text-ink">{t('history')}</h2>
        {page === 'soon' ? (
          <StateCard kind="soon" className="h-[280px]" title={ts('soon.title')} body={ts('soon.body')} />
        ) : page === 'error' ? (
          <StateCard kind="error" className="h-[280px]" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void loadPage()}>{ts('error.action')}</Button>} />
        ) : page !== 'loading' && page.items.length === 0 && cursors.length === 1 ? (
          <StateCard kind="search" className="h-[280px]" title={t('empty.title')} body={t('empty.body')} />
        ) : (
          <DataTable
            mobileLabels={['balance']}
            mobileCells={{
              kind: 'max-lg:order-1',
              amount: 'max-lg:order-2 max-lg:justify-end',
              date: 'max-lg:order-3 max-lg:col-span-2',
              balance: 'max-lg:order-4 max-lg:col-span-2',
              note: 'max-lg:order-5 max-lg:col-span-2',
            }}
            label={t('history')}
            columns={columns}
            data={page === 'loading' ? [] : page.items}
            status={page === 'loading' ? 'loading' : 'ready'}
            loadingRows={5}
            hasPrev={cursors.length > 1}
            hasNext={page !== 'loading' && !!page.nextCursor}
            onPrev={() => setCursors(cursors.slice(0, -1))}
            onNext={() => page !== 'loading' && page.nextCursor && setCursors([...cursors, page.nextCursor])}
          />
        )}
      </section>

      <ConfirmDialog
        wide
        open={open}
        onOpenChange={(o) => !saving && setOpen(o)}
        title={t('adjustTitle')}
        body={t('adjustBody', { balance: count.format(balance) })}
        confirmLabel={t(draft.type === 'credit' ? 'credit' : 'debit')}
        destructive={draft.type === 'debit'}
        loading={saving}
        onConfirm={() => void adjust()}
      >
        <Select aria-label={t('type')} value={draft.type} onChange={(e) => edit({ type: e.target.value as PointsAdjustment['type'] })}>
          <option value="credit">{t('types.credit')}</option>
          <option value="debit">{t('types.debit')}</option>
        </Select>
        <InputField label={t('amount')} inputMode="numeric" dir="ltr" className="rtl:text-end" value={draft.amount} error={err('points')} onChange={(e) => edit({ amount: e.target.value })} />
        <InputField label={t('reason')} hint={t('reasonHint')} maxLength={500} value={draft.reason} error={err('reason')} onChange={(e) => edit({ reason: e.target.value })} />
      </ConfirmDialog>
    </>
  );
}
