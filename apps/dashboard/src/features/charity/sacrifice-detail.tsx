'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { loadAll } from '@/features/catalog/client';
import { useRouter } from '@/i18n/navigation';
import { dayOf, timeOf } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { STATUS_BADGE, SharesMeter } from './charity-list';
import type { Contribution, Sacrifice } from './types';

export type Loaded<T> = T | 'loading' | 'error' | 'denied' | 'soon' | 'notFound';

/** One batch and all its contributions (at most 100 shares, so a few pages), for the detail and proof pages. */
export function useBatch(id: string) {
  const [batch, setBatch] = useState<Loaded<Sacrifice>>('loading');
  const [rows, setRows] = useState<Loaded<Contribution[]>>('loading');
  const load = useCallback(async () => {
    setBatch('loading');
    setRows('loading');
    try {
      setBatch(await panelFetch<Sacrifice>('admin', `/api/admin/charity/sacrifices/${id}`));
    } catch (e) {
      setBatch(e instanceof ApiError && e.code === 'NOT_FOUND' ? 'notFound' : failedState(e));
      return;
    }
    loadAll<Contribution>('admin', `/api/admin/charity/sacrifices/${id}/contributions`).then(setRows, (e) => setRows(failedState(e)));
  }, [id]);
  useEffect(() => void load(), [load]);
  return { batch, rows, load };
}

/** The batch card at the side of the detail and proof frames (352:35085): number, animal · shares · contributors, dates. */
export function BatchCard({ batch, rows }: { batch: Sacrifice; rows: Loaded<Contribution[]> }) {
  const t = useTranslations('charity');
  const locale = useLocale();
  const at = (iso: string) => `${dayOf(iso, locale)} · ${timeOf(iso, locale)}`;
  const contributors = Array.isArray(rows) ? new Set(rows.filter((c) => c.status === 'paid').map((c) => c.customerId)).size : null;
  return (
    <aside aria-label={t('batch', { number: batch.number })} className="flex w-full flex-col gap-s12 rounded-md border border-line bg-paper p-s20 lg:w-[342px] lg:shrink-0">
      <div className="flex items-center justify-between gap-s8">
        <h2 className="text-h3 text-ink">{t('batch', { number: batch.number })}</h2>
        <Badge type={STATUS_BADGE[batch.status]}>{t(`statuses.${batch.status}`)}</Badge>
      </div>
      {contributors === null ? (
        <Skeleton className="h-4 w-40" />
      ) : (
        <p className="text-body-m text-ink-2">{t('detail.summary', { animal: t(`animals.${batch.animal}`), shares: batch.totalShares, contributors })}</p>
      )}
      <hr className="border-line" />
      <SharesMeter s={batch} />
      <p className="text-body-m text-ink">{t('detail.price', { price: sar(batch.priceHalalasPerShare, locale) })}</p>
      <p className="text-body-m text-ink">{t('detail.remaining', { count: batch.remainingShares })}</p>
      <hr className="border-line" />
      <p className="text-body-m text-ink-2">{t('detail.opened', { date: at(batch.createdAt) })}</p>
      {batch.executedAt && <p className="text-body-m text-ink-2">{t('detail.executedAt', { date: at(batch.executedAt) })}</p>}
      {batch.slaughteredAt && <p className="text-body-m text-ink-2">{t('detail.slaughteredAt', { date: dayOf(`${batch.slaughteredAt}T12:00:00Z`, locale) })}</p>}
      {batch.distributionArea && <p className="text-body-m text-ink-2">{t('detail.distributionArea', { area: locale === 'en' ? batch.distributionArea.en : batch.distributionArea.ar })}</p>}
      {batch.familiesServed != null && <p className="text-body-m text-ink-2">{t('detail.familiesServed', { count: batch.familiesServed })}</p>}
    </aside>
  );
}

/** The failed states of a batch page; null when the batch is loaded. */
export function BatchState({ batch, onRetry }: { batch: Loaded<Sacrifice>; onRetry: () => void }) {
  const ts = useTranslations('state');
  const t = useTranslations('charity');
  if (batch === 'loading') return <Skeleton className="h-[360px] w-full" />;
  if (batch === 'denied') return <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />;
  if (batch === 'soon') return <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />;
  if (batch === 'notFound') return <StateCard kind="search" title={ts('notFound.title')} body={ts('notFound.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />;
  if (batch === 'error') return <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={onRetry}>{ts('error.action')}</Button>} />;
  return null;
}

/** A batch: its card, its contributions and, once executed, its proof. No frame of its own: the proof frame's layout. */
export function SacrificeDetail({ id }: { id: string }) {
  const t = useTranslations('charity');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const { batch, rows, load } = useBatch(id);

  const columns = useMemo<ColumnDef<Contribution, unknown>[]>(
    () => [
      { id: 'customer', header: t('detail.cols.customer'), meta: { width: 160, skeleton: 110 }, cell: ({ row }) => row.original.customerName ?? t('detail.unnamed') },
      { id: 'shares', header: t('detail.cols.shares'), meta: { width: 70, skeleton: 30 }, cell: ({ row }) => row.original.shares },
      { id: 'amount', header: t('detail.cols.amount'), meta: { width: 120, skeleton: 70 }, cell: ({ row }) => sar(row.original.amountHalalas, locale) },
      {
        id: 'intention',
        header: t('detail.cols.intention'),
        meta: { width: 170, skeleton: 100 },
        cell: ({ row: { original: c } }) => (c.intention === 'on_behalf' && c.onBehalfOf ? t('detail.onBehalf', { name: c.onBehalfOf }) : t('detail.self')),
      },
      {
        id: 'status',
        header: t('detail.cols.status'),
        meta: { width: 120, skeleton: 70 },
        cell: ({ row: { original: c } }) => <Badge type={c.status === 'paid' ? 'success' : c.status === 'failed' ? 'danger' : 'warning'}>{t(`detail.payment.${c.status}`)}</Badge>,
      },
      { id: 'paidAt', header: t('detail.cols.paidAt'), meta: { width: 120, skeleton: 80 }, cell: ({ row }) => dayOf(row.original.paidAt ?? row.original.createdAt, locale) },
    ],
    [t, locale],
  );

  const number = typeof batch === 'object' ? batch.number : '';
  return (
    <>
      <PageHeader
        breadcrumb={t('detail.breadcrumb', { number })}
        title={typeof batch === 'object' ? t('batch', { number }) : t('title')}
        actions={typeof batch === 'object' && batch.status === 'full' && <Button onClick={() => router.push(`/admin/charity/${id}/proof`)}>{t('upload')}</Button>}
      />
      {typeof batch !== 'object' ? (
        <BatchState batch={batch} onRetry={() => void load()} />
      ) : (
        <div className="flex w-full flex-col-reverse items-start gap-s20 lg:flex-row">
          <div className="flex w-full min-w-0 flex-col gap-s20">
            {batch.proof.length > 0 && (
              <section aria-labelledby="proof" className="flex w-full flex-col gap-s12 rounded-md border border-line bg-paper p-s20">
                <h2 id="proof" className="text-h3 text-ink">{t('detail.proof')}</h2>
                <ul className="grid grid-cols-2 gap-s12 md:grid-cols-3">
                  {batch.proof.map((p, i) => (
                    <li key={p.url} className="overflow-hidden rounded-sm border border-line bg-sand">
                      {p.kind === 'video' ? (
                        <video controls preload="metadata" src={p.url} aria-label={t('detail.video', { n: i + 1 })} className="aspect-video w-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element -- proof files are on the storage origin, shown as they are
                        <img src={p.url} alt={t('detail.photo', { n: i + 1 })} className="aspect-video w-full object-cover" />
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section aria-labelledby="contributions" className="flex w-full flex-col gap-s12">
              <h2 id="contributions" className="text-h2 text-ink">{t('detail.contributions')}</h2>
              {rows === 'error' || rows === 'denied' || rows === 'notFound' ? (
                <StateCard kind="error" className="h-[280px]" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
              ) : rows === 'soon' ? (
                <StateCard kind="soon" className="h-[280px]" title={ts('soon.title')} body={ts('soon.body')} />
              ) : Array.isArray(rows) && rows.length === 0 ? (
                <StateCard kind="search" className="h-[280px]" title={t('detail.noContributions')} body="" />
              ) : (
                <DataTable
                  mobileLabels={['shares']}
                  mobileCells={{
                    customer: 'max-lg:order-1', status: 'max-lg:order-2 max-lg:justify-end',
                    amount: 'max-lg:order-3 max-lg:font-bold', shares: 'max-lg:order-4',
                    intention: 'max-lg:order-5', paidAt: 'max-lg:order-6 max-lg:justify-end',
                  }}
                  label={t('detail.contributions')} columns={columns} data={Array.isArray(rows) ? rows : []} status={rows === 'loading' ? 'loading' : 'ready'} loadingRows={5}
                  hasPrev={false} hasNext={false} onPrev={() => {}} onNext={() => {}} />
              )}
            </section>
          </div>
          <BatchCard batch={batch} rows={rows} />
        </div>
      )}
    </>
  );
}
