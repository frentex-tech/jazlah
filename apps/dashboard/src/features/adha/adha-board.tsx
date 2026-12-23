'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cardClass } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { StatePanel } from '@/components/ui/state-panel';
import { toast } from '@/components/ui/toast';
import { hm, nameOf } from '@/features/orders/format';
import { useCan } from '@/features/staff/me-context';
import { Link } from '@/i18n/navigation';
import { longDay } from '@/lib/calendar';
import { saveCsv } from '@/lib/csv';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { AdhaTabs } from './adha-tabs';
import { type Board, type BoardDay, type DayExport, FEATURE_DISABLED } from './types';

const BASE = '/api/admin/adha-season';
const POLL_MS = 30_000;
const BADGE = { available: 'success', almost_full: 'warning', full: 'danger' } as const;
const noPaging = { hasPrev: false, hasNext: false, onPrev: () => {}, onNext: () => {} };
type View = 'loading' | 'error' | 'denied' | 'soon' | 'disabled' | 'missing' | 'ready';
type Slot = BoardDay['slots'][number];
type Vendor = BoardDay['vendors'][number];
type Figures = { booked: number; capacity: number; percent: number; status: string };

/** «لوحة الأيام» (ADH-DSH-1, Figma d5 «Adha/DayBoard»): each day's fill, then the chosen day per slot and per vendor (§5). Every figure is the API's. */
export function AdhaBoard() {
  const t = useTranslations('adha');
  const ts = useTranslations('state');
  const locale = useLocale();
  const canSettings = useCan('settings');
  const [view, setView] = useState<View>('loading');
  const [board, setBoard] = useState<Board | null>(null);
  const [vendorId, setVendorId] = useState('');
  // The filter's stores: the participating ones of the last board read without a filter (no `vendors` area needed).
  const [vendors, setVendors] = useState<{ vendorId: string; name: string }[]>([]);
  const [selected, setSelected] = useState<string>();
  const [exporting, setExporting] = useState(false);

  // Only the latest read may land (a poll for the old store must not overwrite the new one); a poll skips while one runs.
  const seq = useRef(0);
  const inFlight = useRef(false);
  const read = useCallback(async (quiet: boolean) => {
    if (quiet && inFlight.current) return;
    const n = ++seq.current;
    inFlight.current = true;
    if (!quiet) setView('loading');
    try {
      const b = await panelFetch<Board>('admin', `${BASE}/board${vendorId ? `?${new URLSearchParams({ vendorId })}` : ''}`);
      if (n !== seq.current) return;
      setBoard(b);
      setView('ready');
      if (!vendorId) setVendors([...new Map(b.days.flatMap((d) => d.vendors).map((v) => [v.vendorId, { vendorId: v.vendorId, name: v.name }])).values()]);
    } catch (e) {
      if (n !== seq.current) return;
      const code = e instanceof ApiError ? e.code : '';
      if (quiet && code !== PERMISSION_DENIED && code !== FEATURE_DISABLED && code !== 'NOT_FOUND') return; // a missed poll keeps the last board
      setView(code === FEATURE_DISABLED ? 'disabled' : code === 'NOT_FOUND' ? 'missing' : failedState(e));
    } finally {
      if (n === seq.current) inFlight.current = false;
    }
  }, [vendorId]);
  useEffect(() => void read(false), [read]);
  // Every 30 s while the tab is shown, and at once when it shows again.
  useEffect(() => {
    if (view !== 'ready') return;
    const shown = () => document.visibilityState === 'visible';
    const id = setInterval(() => shown() && void read(true), POLL_MS);
    const back = () => shown() && void read(true);
    document.addEventListener('visibilitychange', back);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', back);
    };
  }, [view, read]);

  const day = board?.days.find((d) => d.date === selected) ?? board?.days[0];
  const dayName = (d: BoardDay) => `${nameOf(d.label, locale)} · ${longDay(d.date, locale)}`;
  const status = (s: string) => <Badge type={BADGE[s as keyof typeof BADGE] ?? 'neutral'} size="M">{t(`board.status.${s}`)}</Badge>;

  const figures = <R extends Figures>(): ColumnDef<R, unknown>[] => [
    { id: 'booked', header: t('board.cols.booked'), cell: ({ row }) => row.original.booked, meta: { width: 110 } },
    { id: 'capacity', header: t('board.cols.capacity'), cell: ({ row }) => row.original.capacity, meta: { width: 110 } },
    { id: 'percent', header: t('board.cols.percent'), cell: ({ row }) => <bdi dir="ltr">{t('board.percent', { value: row.original.percent })}</bdi>, meta: { width: 100 } },
  ];
  const statusCol = <R extends Figures>(): ColumnDef<R, unknown> => ({ id: 'status', header: t('board.cols.status'), cell: ({ row }) => status(row.original.status), meta: { width: 170 } });
  // One column per meat type the day's slots count (§5.1 byMeatType), in the order they first appear.
  const meatTypes = [...new Map((day?.slots ?? []).flatMap((s) => s.byMeatType).map((m) => [m.meatTypeId, m.name])).entries()];
  const slotColumns: ColumnDef<Slot, unknown>[] = [
    { id: 'period', header: t('board.cols.period'), cell: ({ row }) => t('board.period', { start: hm(row.original.start, locale), end: hm(row.original.end, locale) }), meta: { width: 200 } },
    ...figures<Slot>(),
    ...meatTypes.map(([id, n]): ColumnDef<Slot, unknown> => ({ id: `meat-${id}`, header: nameOf(n, locale), cell: ({ row }) => row.original.byMeatType.find((m) => m.meatTypeId === id)?.count ?? 0, meta: { width: 110 } })),
    statusCol<Slot>(),
  ];
  const vendorColumns: ColumnDef<Vendor, unknown>[] = [
    { id: 'vendor', header: t('board.cols.vendor'), cell: ({ row }) => row.original.name, meta: { width: 220 } },
    ...figures<Vendor>(),
    statusCol<Vendor>(),
  ];

  async function exportDay(date: string) {
    if (exporting) return;
    setExporting(true);
    try {
      const q = new URLSearchParams({ lang: locale === 'en' ? 'en' : 'ar', ...(vendorId && { vendorId }) });
      const r = await panelFetch<DayExport>('admin', `${BASE}/days/${date}/export?${q}`);
      saveCsv(r.fileName, r.content);
      toast('success', t('board.exported'));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === FEATURE_DISABLED) setView('disabled');
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? ts('denied.title') : code === FEATURE_DISABLED ? t('disabled.title') : t('board.exportFailed'));
    } finally {
      setExporting(false);
    }
  }

  const toSettings = canSettings ? (k: 'empty' | 'missing') => <Link href="/admin/adha" className={buttonVariants()}>{t(`board.${k}.action`)}</Link> : () => undefined;
  return (
    <>
      <PageHeader
        breadcrumb={t('board.breadcrumb')}
        title={t('board.title')}
        actions={view === 'ready' && day ? <Button loading={exporting} onClick={() => void exportDay(day.date)}>{t('board.export')}</Button> : undefined}
      />
      <AdhaTabs current="board" />
      {view === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {view === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {view === 'disabled' && <StateCard kind="soon" title={t('disabled.title')} body={t('disabled.body')} />}
      {view === 'missing' && <StateCard kind="orders" title={t('board.missing.title')} body={t('board.missing.body')} action={toSettings('missing')} />}
      {view === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void read(false)}>{ts('error.action')}</Button>} />}
      {view === 'loading' && <Skeleton className="h-[320px] w-full" />}
      {view === 'ready' && board && (
        <div className="flex flex-col gap-s24">
          {(vendors.length > 1 || vendorId) && (
            <Select aria-label={t('board.vendor')} value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="w-[280px] max-md:w-full">
              <option value="">{t('board.allVendors')}</option>
              {vendors.map((v) => <option key={v.vendorId} value={v.vendorId}>{v.name}</option>)}
            </Select>
          )}
          {!day ? (
            <StateCard kind="orders" title={t('board.empty.title')} body={t('board.empty.body')} action={toSettings('empty')} />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-s16 sm:grid-cols-2 md:gap-s24 xl:grid-cols-4">
                {board.days.map((d) => (
                  <button key={d.date} type="button" aria-pressed={d.date === day.date} onClick={() => setSelected(d.date)} className={cn(cardClass(true), 'min-w-0 text-start', d.date === day.date && 'border-2 border-ember p-[15px]')}>
                    <span className="text-body-m text-ink-2">{dayName(d)}</span>
                    <span className="text-display-l text-ink max-md:text-h1"><bdi dir="ltr">{`${d.booked} / ${d.capacity}`}</bdi></span>
                    <span className="flex flex-wrap items-center gap-s8">
                      {status(d.status)}
                      <span className="text-label-m text-ink-2"><bdi dir="ltr">{t('board.percent', { value: d.percent })}</bdi></span>
                    </span>
                  </button>
                ))}
              </div>
              <section className="flex min-w-0 flex-col gap-s12" aria-labelledby="adha-slots">
                <h2 id="adha-slots" className="text-h3 text-ink">{t('board.slotsTitle', { day: dayName(day) })}</h2>
                <DataTable inset label={t('board.slotsTitle', { day: dayName(day) })} columns={slotColumns} data={day.slots} status="ready" {...noPaging} />
              </section>
              <section className="flex min-w-0 flex-col gap-s12" aria-labelledby="adha-vendors">
                <h2 id="adha-vendors" className="text-h3 text-ink">{t('board.vendorsTitle', { count: day.vendors.length })}</h2>
                <DataTable
                  inset label={t('board.vendorsTitle', { count: day.vendors.length })} columns={vendorColumns} data={day.vendors} status="ready" {...noPaging}
                  empty={<StatePanel kind="orders" title={t('board.noVendors.title')} body={t('board.noVendors.body')} />}
                />
              </section>
            </>
          )}
        </div>
      )}
    </>
  );
}
