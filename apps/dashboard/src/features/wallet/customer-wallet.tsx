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
import { halalasOf, sar } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { adjustErrors, type Adjustment, type Wallet, type WalletPage, type WalletTransaction } from './types';

type Draft = { type: Adjustment['type']; amount: string; reason: string };
const EMPTY: Draft = { type: 'credit', amount: '', reason: '' };

/**
 * CAN-DSH-1: a customer's wallet: balance, history, and a manual credit or debit with a reason (FR-WAL-02). No Figma
 * frame: the customer detail identity (135:51930), a stat card, the DS «Data table» and «Dialog». The customer sees the
 * new balance in the app at once (the app reads it on every wallet open).
 */
export function CustomerWallet({ customerId }: { customerId: string }) {
  const t = useTranslations('wallet');
  const ts = useTranslations('state');
  const locale = useLocale();
  const base = `/api/admin/customers/${customerId}/wallet`;
  const [wallet, setWallet] = useState<Wallet | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [page, setPage] = useState<WalletPage | 'loading' | 'error' | 'soon'>('loading');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [shown, setShown] = useState(false); // errors show after the first send
  const [saving, setSaving] = useState(false);
  const key = useRef<string>(crypto.randomUUID()); // one per attempt: a retry of the same attempt moves nothing twice

  const loadWallet = useCallback(async () => {
    setWallet('loading');
    try {
      setWallet(await panelFetch<Wallet>('admin', base));
    } catch (e) {
      setWallet(failedState(e));
    }
  }, [base]);
  const cursor = cursors[cursors.length - 1];
  const loadPage = useCallback(async () => {
    setPage('loading');
    try {
      setPage(await panelFetch<WalletPage>('admin', `${base}/transactions${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`));
    } catch (e) {
      setPage(failedState(e) === 'soon' ? 'soon' : 'error');
    }
  }, [base, cursor]);
  useEffect(() => void loadWallet(), [loadWallet]);
  useEffect(() => void loadPage(), [loadPage]);

  const columns = useMemo<ColumnDef<WalletTransaction, unknown>[]>(
    () => [
      {
        id: 'date',
        header: t('cols.date'),
        meta: { width: 200, skeleton: 120 },
        cell: ({ row: { original: r } }) => `${dayOf(r.createdAt, locale)} · ${timeOf(r.createdAt, locale)}`,
      },
      { id: 'kind', header: t('cols.kind'), meta: { width: 180, skeleton: 100 }, cell: ({ row }) => <Badge type={row.original.amountHalalas >= 0 ? 'success' : 'warning'}>{t(`kinds.${row.original.kind}`)}</Badge> },
      {
        id: 'amount',
        header: t('cols.amount'),
        meta: { width: 160, skeleton: 80 },
        cell: ({ row: { original: r } }) => (
          <bdi className={cn('text-label-m', r.amountHalalas >= 0 ? 'text-success' : 'text-danger')}>
            {r.amountHalalas >= 0 ? '+' : '−'}
            {sar(Math.abs(r.amountHalalas), locale)}
          </bdi>
        ),
      },
      { id: 'balance', header: t('cols.balance'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => sar(row.original.balanceAfterHalalas, locale) },
      {
        id: 'note',
        header: t('cols.note'),
        meta: { width: 320, skeleton: 160 },
        cell: ({ row: { original: r } }) =>
          r.orderId ? (
            <RowLink href={`/admin/orders/${r.orderId}`} className="text-label-m text-ember">{t('order')}</RowLink>
          ) : (
            <span className="text-body-m text-ink-2">{r.note ?? '—'}</span>
          ),
      },
    ],
    [t, locale],
  );

  const balance = typeof wallet === 'object' ? wallet.balanceHalalas : 0;
  const amountHalalas = halalasOf(draft.amount);
  const errors = adjustErrors({ type: draft.type, amountHalalas, reason: draft.reason, typed: draft.amount.trim() !== '' }, balance);
  const edit = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    key.current = crypto.randomUUID(); // a changed form is a new attempt
  };

  async function adjust() {
    setShown(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const w = await panelFetch<Wallet>('admin', `${base}/adjustments`, {
        method: 'POST',
        headers: { 'Idempotency-Key': key.current },
        body: JSON.stringify({ type: draft.type, amountHalalas, reason: draft.reason.trim() }),
      });
      setWallet(w);
      toast('success', t(draft.type === 'credit' ? 'credited' : 'debited', { amount: sar(amountHalalas!, locale) }));
      setOpen(false);
      setDraft(EMPTY);
      setShown(false);
      key.current = crypto.randomUUID();
      if (cursors.length > 1) setCursors([undefined]);
      else void loadPage();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === 'WALLET_INSUFFICIENT') {
        const now = (e as ApiError).details as { balanceHalalas?: number } | undefined;
        if (typeof now?.balanceHalalas === 'number') setWallet({ balanceHalalas: now.balanceHalalas });
        toast('error', t('insufficient'));
      } else toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? t('denied') : t('failed'));
    } finally {
      setSaving(false);
    }
  }

  const header = (
    <PageHeader
      breadcrumb={t('breadcrumb')}
      title={t('title')}
      actions={typeof wallet === 'object' && <Button onClick={() => setOpen(true)}>{t('adjust')}</Button>}
    />
  );
  if (typeof wallet !== 'object') {
    return (
      <>
        {header}
        {wallet === 'loading' && <Skeleton className="h-[120px] w-full" />}
        {wallet === 'error' && <StateCard kind="error" className="h-[360px]" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void loadWallet()}>{ts('error.action')}</Button>} />}
        {wallet === 'denied' && <StateCard kind="denied" className="h-[360px]" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
        {wallet === 'soon' && <StateCard kind="soon" className="h-[360px]" title={ts('soon.title')} body={ts('soon.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      </>
    );
  }

  const err = (f: 'amount' | 'reason') => (shown && errors[f] ? t(`errors.${f}.${errors[f]}`, { balance: sar(balance, locale) }) : undefined);
  return (
    <>
      {header}
      <section aria-label={t('balance')} className="flex min-w-0 flex-col gap-s4 tabular-nums">
        <h2 className="text-body-m text-ink-2">{t('balance')}</h2>
        <p className="break-words text-display-l text-ink max-md:text-h1">{sar(wallet.balanceHalalas, locale)}</p>
      </section>

      <section aria-labelledby="wallet-history" className="flex w-full flex-col gap-s12">
        <h2 id="wallet-history" className="text-h2 text-ink">{t('history')}</h2>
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
        body={t('adjustBody', { balance: sar(balance, locale) })}
        confirmLabel={t(draft.type === 'credit' ? 'credit' : 'debit')}
        destructive={draft.type === 'debit'}
        loading={saving}
        onConfirm={() => void adjust()}
      >
        <Select aria-label={t('type')} value={draft.type} onChange={(e) => edit({ type: e.target.value as Adjustment['type'] })}>
          <option value="credit">{t('types.credit')}</option>
          <option value="debit">{t('types.debit')}</option>
        </Select>
        <InputField label={t('amount')} inputMode="decimal" dir="ltr" className="rtl:text-end" value={draft.amount} error={err('amount')} onChange={(e) => edit({ amount: e.target.value })} />
        <InputField label={t('reason')} hint={t('reasonHint')} maxLength={500} value={draft.reason} error={err('reason')} onChange={(e) => edit({ reason: e.target.value })} />
      </ConfirmDialog>
    </>
  );
}
