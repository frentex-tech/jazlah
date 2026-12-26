'use client';

import { Chip } from '@/components/ui/chip';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { InputField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { RowLink } from '@/components/ui/row-link';
import { useRouter } from '@/i18n/navigation';
import { dayOf, riyadhToday } from '@/lib/date';
import { halalasOf, sar } from '@/lib/money';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { fieldErrors } from '@/features/catalog/client';
import { ANIMALS, type Animal, monthOf, newBatchErrors, PRICE, type Report, type Sacrifice, type SacrificePage, SACRIFICE_STATUSES, type SacrificeStatus, SHARES, sold } from './types';

export const STATUS_BADGE: Record<SacrificeStatus, BadgeType> = { open: 'info', full: 'warning', executed: 'success' };

/** The shares as in the frame: a dot per share (gold sold, sand left) over «5 من 7»; a bar past 12 shares. */
export function SharesMeter({ s }: { s: Pick<Sacrifice, 'totalShares' | 'remainingShares'> }) {
  const t = useTranslations('charity');
  const n = sold(s);
  return (
    <div className="flex flex-col items-start gap-s4">
      {s.totalShares <= 12 ? (
        <span aria-hidden className="flex gap-[3px]">
          {Array.from({ length: s.totalShares }, (_, i) => (
            <span key={i} className={cn('h-1.5 w-3 rounded-pill', i < n ? 'bg-gold' : 'bg-sand')} />
          ))}
        </span>
      ) : (
        <span aria-hidden className="h-1.5 w-[84px] rounded-pill bg-sand">
          <span className="block h-full rounded-pill bg-gold" style={{ width: `${Math.round((n / s.totalShares) * 100)}%` }} />
        </span>
      )}
      <span className="text-caption text-ink-2">{t('sharesOf', { sold: n, total: s.totalShares })}</span>
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string | null; tone?: 'success' }) {
  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-s4 tabular-nums">
      <h2 className="text-body-m text-ink-2">{label}</h2>
      {value === null ? <Skeleton className="h-8 w-20" /> : <p className={cn('break-words text-h3 md:text-h2', tone === 'success' ? 'text-success-text' : 'text-ink')}>{value}</p>}
    </section>
  );
}

/**
 * «دفعات سهم الخير» (352:34760 and its states 352:41399 loading, 352:41666 empty, 352:41916 error), on CHR-API-1.
 * Agreed differences (no contract field): no «بانتظار التوثيق» tab (execute records the slaughter and its proof at once),
 * no distribution or beneficiary families, no export; the figures are this month's report (FR-CHR-03).
 */
export function CharityList() {
  const t = useTranslations('charity');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [status, setStatus] = useState<SacrificeStatus>('open');
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<{ rows: Sacrifice[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [report, setReport] = useState<Report | 'loading' | 'failed'>('loading');
  const [creating, setCreating] = useState(false);

  const cursors = paging.key === status ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key: status, cursors: next });
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<SacrificePage>('admin', `/api/admin/charity/sacrifices?${new URLSearchParams({ status, ...(cursor && { cursor }) })}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [status, cursor]);
  useEffect(() => void load(), [load]);
  const loadReport = useCallback(() => {
    panelFetch<Report>('admin', `/api/admin/charity/report?${new URLSearchParams(monthOf(riyadhToday()))}`).then(setReport, () => setReport('failed'));
  }, []);
  useEffect(loadReport, [loadReport]);

  const columns = useMemo<ColumnDef<Sacrifice, unknown>[]>(
    () => [
      {
        id: 'batch',
        header: t('cols.batch'),
        meta: { width: 140, skeleton: 70 },
        cell: ({ row: { original: s } }) => <RowLink href={`/admin/charity/${s.id}`} className="text-label-m text-ink">{t('batch', { number: s.number })}</RowLink>,
      },
      { id: 'animal', header: t('cols.animal'), meta: { width: 120, skeleton: 50 }, cell: ({ row }) => t(`animals.${row.original.animal}`) },
      { id: 'shares', header: t('cols.shares'), meta: { width: 170, skeleton: 90 }, cell: ({ row }) => <SharesMeter s={row.original} /> },
      { id: 'price', header: t('cols.price'), meta: { width: 150, skeleton: 70 }, cell: ({ row }) => sar(row.original.priceHalalasPerShare, locale) },
      { id: 'executedAt', header: t('cols.executedAt'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => (row.original.executedAt ? dayOf(row.original.executedAt, locale) : '—') },
      { id: 'status', header: t('cols.status'), meta: { width: 150, skeleton: 80 }, cell: ({ row }) => <Badge type={STATUS_BADGE[row.original.status]}>{t(`statuses.${row.original.status}`)}</Badge> },
      {
        id: 'actions',
        header: () => <span className="sr-only">{t('cols.actions')}</span>,
        meta: { width: 130, skeleton: 60 },
        cell: ({ row: { original: s } }) =>
          s.status === 'full' ? (
            <Button size="S" onClick={(e) => { e.stopPropagation(); router.push(`/admin/charity/${s.id}/proof`); }}>{t('upload')}</Button>
          ) : (
            <RowLink href={`/admin/charity/${s.id}`} onClick={(e) => e.stopPropagation()} className="text-label-m text-ember">{t('view')}</RowLink>
          ),
      },
    ],
    [t, locale, router],
  );

  const count = (s: SacrificeStatus) => (typeof report === 'object' ? (s === 'open' ? report.sacrificesOpen : s === 'full' ? report.sacrificesFull : null) : null);
  const kpi = (pick: (r: Report) => string) => (typeof report === 'object' ? pick(report) : report === 'failed' ? '—' : null);
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={data !== 'denied' && data !== 'soon' && <Button onClick={() => setCreating(true)}>{t('new')}</Button>} />
      {data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : (
        <>
          <div role="tablist" aria-label={t('tabsLabel')} className="flex flex-wrap gap-s8">
            {SACRIFICE_STATUSES.map((s) => {
              const n = count(s);
              return (
                <Chip key={s} type="button" role="tab" aria-selected={s === status} onClick={() => setStatus(s)}
                  selected={s === status} className="h-11 gap-s8">
                  {t(`tabs.${s}`)}
                  {n !== null && <span className={cn('min-w-5 rounded-sm px-s4 text-caption tabular-nums', s === status ? 'bg-gold text-ink' : 'bg-sand text-ink-2')}>{n}</span>}
                </Chip>
              );
            })}
          </div>
          <div role="group" aria-label={t('kpi.label')} className="grid w-full grid-cols-2 gap-s16 border-b border-line pb-s16 xl:grid-cols-4">
            <Kpi label={t('kpi.shares')} value={kpi((r) => r.sharesSold.toLocaleString('en'))} />
            <Kpi label={t('kpi.executed')} value={kpi((r) => r.sacrificesExecuted.toLocaleString('en'))} />
            <Kpi label={t('kpi.contributors')} value={kpi((r) => r.contributorsCount.toLocaleString('en'))} tone="success" />
            <Kpi label={t('kpi.amount')} value={kpi((r) => sar(r.amountHalalas, locale))} />
          </div>
          {data === 'error' ? (
            <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => { void load(); loadReport(); }}>{ts('error.action')}</Button>} />
          ) : empty ? (
            <StateCard kind="orders" title={t(`empty.${status}.title`)} body={t(`empty.${status}.body`)}
              action={status === 'open' ? <Button onClick={() => setCreating(true)}>{t('new')}</Button> : undefined} />
          ) : (
            <DataTable
              mobileLabels={['executedAt']}
              mobileCells={{
                batch: 'max-lg:order-1',
                status: 'max-lg:order-2 max-lg:justify-end',
                animal: 'max-lg:order-3',
                price: 'max-lg:order-4 max-lg:justify-end',
                shares: 'max-lg:order-5 max-lg:col-span-2',
                executedAt: 'max-lg:order-6 max-lg:col-span-2',
                actions: 'max-lg:order-7 max-lg:col-span-2',
              }}
              inset
              label={t('title')}
              columns={columns}
              data={typeof data === 'object' ? data.rows : []}
              status={data === 'loading' ? 'loading' : 'ready'}
              loadingRows={5}
              hasPrev={cursors.length > 1}
              hasNext={typeof data === 'object' && !!data.next}
              onPrev={() => setCursors(cursors.slice(0, -1))}
              onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
              onRowClick={(s) => router.push(`/admin/charity/${s.id}`)}
            />
          )}
        </>
      )}
      <NewBatchDialog
        open={creating}
        onOpenChange={setCreating}
        onOpened={(s) => {
          toast('success', t('form.opened', { number: s.number }));
          if (status === 'open') void load();
          else setStatus('open');
          loadReport();
        }}
      />
    </>
  );
}

function NewBatchDialog({ open, onOpenChange, onOpened }: { open: boolean; onOpenChange: (o: boolean) => void; onOpened: (s: Sacrifice) => void }) {
  const t = useTranslations('charity.form');
  const ta = useTranslations('charity.animals');
  const ts = useTranslations('state');
  const [animal, setAnimal] = useState<Animal>('camel');
  const [shares, setShares] = useState('7');
  const [price, setPrice] = useState('');
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [api, setApi] = useState<Record<string, string>>({});
  const input = { shares: /^\d+$/.test(shares.trim()) ? Number(shares) : shares.trim() ? NaN : null, price: halalasOf(price) };
  const errors = newBatchErrors(input);
  const message = (f: 'shares' | 'price') => {
    const e = errors[f] ?? (api[f === 'shares' ? 'totalShares' : 'priceHalalasPerShare'] ? 'range' : undefined);
    if (!(shown || api[f === 'shares' ? 'totalShares' : 'priceHalalasPerShare']) || !e) return undefined;
    return e === 'required' ? t('errors.required') : f === 'shares' ? t('errors.sharesRange', SHARES) : t('errors.priceRange', { min: PRICE.min / 100, max: (PRICE.max / 100).toLocaleString('en') });
  };

  async function submit() {
    setShown(true);
    if (Object.keys(errors).length || saving) return;
    setSaving(true);
    setApi({});
    try {
      const s = await panelFetch<Sacrifice>('admin', '/api/admin/charity/sacrifices', {
        method: 'POST',
        body: JSON.stringify({ animal, totalShares: input.shares, priceHalalasPerShare: input.price }),
      });
      onOpenChange(false);
      setShown(false);
      setPrice('');
      onOpened(s);
    } catch (e) {
      const fields = fieldErrors(e);
      if (fields) setApi(fields);
      else toast('error', e instanceof ApiError && e.code === 'NOT_IMPLEMENTED' ? ts('soon.toast') : t('failed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ConfirmDialog wide open={open} onOpenChange={(o) => !saving && onOpenChange(o)} title={t('title')} confirmLabel={t('submit')} cancelLabel={t('cancel')} loading={saving} onConfirm={() => void submit()}>
      <Select aria-label={t('animal')} value={animal} onChange={(e) => setAnimal(e.target.value as Animal)}>
        {ANIMALS.map((a) => <option key={a} value={a}>{ta(a)}</option>)}
      </Select>
      <InputField label={t('shares')} hint={t('sharesHint', SHARES)} inputMode="numeric" dir="ltr" className="rtl:text-end" value={shares} error={message('shares')} onChange={(e) => setShares(e.target.value)} />
      <InputField label={t('price')} hint={t('priceHint')} inputMode="decimal" dir="ltr" className="rtl:text-end" value={price} error={message('price')} onChange={(e) => setPrice(e.target.value)} />
    </ConfirmDialog>
  );
}
