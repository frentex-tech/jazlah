'use client';

import { tabBar, tabClass } from '@/components/ui/tab-styles';
import { ArrowDown, ArrowUp } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { Skeleton } from '@/components/ui/skeleton';
import { loadAll } from '@/features/catalog/client';
import { Link } from '@/i18n/navigation';
import { dayOf, riyadhToday } from '@/lib/date';
import { sar } from '@/lib/money';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { csvMoney, csvOf, entryBadge, entryRef, type Entry, type Range } from './types';

/** «-76.80 ر.س» / «+10.68 ر.س» read left to right inside the Arabic row, as the frames write them. */
export function Money({ halalas, plus }: { halalas: number; plus?: boolean }) {
  const locale = useLocale();
  return <bdi dir="ltr" className={cn('tabular-nums', halalas < 0 && 'font-bold text-danger')}>{`${plus && halalas > 0 ? '+' : ''}${sar(halalas, locale)}`}</bdi>;
}

/** The DS «KPI card» of 73 and 76: label, value, and the change against the period before («9% عن أكتوبر»). */
export function Kpi({ label, value, change, vs }: { label: string; value: string | null; change?: number | null; vs?: string }) {
  const t = useTranslations('finance');
  const Arrow = change && change < 0 ? ArrowDown : ArrowUp;
  return (
    <section className="flex min-w-0 flex-col gap-s4 tabular-nums" aria-label={label}>
      <h2 className="text-body-m text-ink-2">{label}</h2>
      {value ? <p className="break-words text-h3 text-ink md:text-h2"><bdi dir="ltr">{value.split(/(SAR|ر\.س)/).map((part, i) => i % 2 ? <small key={i} className="text-caption">{part}</small> : part)}</bdi></p> : <Skeleton className="h-9 w-24" />}
      {value && vs && (
        <p className={cn('flex items-center gap-s4 text-label-m', !change ? 'text-ink-2' : change > 0 ? 'text-success' : 'text-danger')}>
          {change == null ? t('noChange') : t('change', { value: Math.abs(change), vs })}
          {!!change && <Arrow size={16} aria-hidden />}
          <span className="sr-only">{change ? t(change > 0 ? 'up' : 'down') : ''}</span>
        </p>
      )}
    </section>
  );
}

export const kpiRow = 'grid grid-cols-2 gap-s16 border-b border-line pb-s20 tabular-nums md:gap-s24 xl:grid-cols-4';

const TABS = {
  admin: { balances: '/admin/finance', payouts: '/admin/finance/payouts', reports: '/admin/finance/reports' },
  vendor: { earnings: '/vendor/earnings', payouts: '/vendor/earnings/payouts' },
} as const;

/** The finance pages of a panel, drawn as the settings tabs (DS «Tabs» 16:471). */
export function FinanceTabs<P extends keyof typeof TABS>({ panel, current }: { panel: P; current: keyof (typeof TABS)[P] }) {
  const t = useTranslations('finance.tabs');
  const pages = TABS[panel] as Record<string, string>;
  return (
    <nav aria-label={t('label')} className={tabBar}>
      {Object.keys(pages).map((k) => (
        <Link key={k} href={pages[k]!} aria-current={k === current ? 'page' : undefined} className={tabClass(k === current)}>
          {t(k)}
        </Link>
      ))}
    </nav>
  );
}

/** Saves rows as a CSV file. */
export function download(name: string, rows: (string | number | null)[][]) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csvOf(rows)], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** One page of entries and its cursors; a new `url` starts again from the first page. */
export function usePaged<T>(panel: 'admin' | 'vendor', url: string) {
  const [paging, setPaging] = useState<{ url: string; cursors: (string | undefined)[] }>({ url, cursors: [undefined] });
  const cursors = paging.url === url ? paging.cursors : [undefined];
  const cursor = cursors[cursors.length - 1];
  const [data, setData] = useState<{ items: T[]; nextCursor: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<{ items: T[]; nextCursor: string | null }>(panel, `${url}${url.includes('?') ? '&' : '?'}${cursor ? `cursor=${encodeURIComponent(cursor)}` : ''}`);
      if (req === latest.current) setData(p);
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [panel, url, cursor]);
  useEffect(() => void load(), [load]);
  return {
    data,
    load,
    first: cursors.length === 1,
    table: {
      status: data === 'loading' ? ('loading' as const) : data === 'error' ? ('error' as const) : ('ready' as const),
      data: typeof data === 'object' ? data.items : [],
      hasPrev: cursors.length > 1,
      hasNext: typeof data === 'object' && !!data.nextCursor,
      onPrev: () => setPaging({ url, cursors: cursors.slice(0, -1) }),
      onNext: () => typeof data === 'object' && data.nextCursor && setPaging({ url, cursors: [...cursors, data.nextCursor] }),
      onRetry: () => void load(),
    },
  };
}

/** The ledger table of 73 («رقم الطلب، التاريخ، النوع، المبيعات، العمولة، الصافي للمتجر»), the store's or the admin's drill-down. */
export function EntriesTable({ panel, url, rate, empty }: { panel: 'admin' | 'vendor'; url: string; rate: number | null; empty: React.ReactNode }) {
  const t = useTranslations('finance.entries');
  const locale = useLocale();
  const { table } = usePaged<Entry>(panel, url);
  const columns = useMemo<ColumnDef<Entry, unknown>[]>(
    () => [
      { id: 'ref', header: t('cols.ref'), meta: { width: 140, skeleton: 70 }, cell: ({ row }) => <span className="text-brand"><bdi>{entryRef(row.original)}</bdi></span> },
      { id: 'date', header: t('cols.date'), meta: { width: 170, skeleton: 100 }, cell: ({ row }) => dayOf(row.original.createdAt, locale) },
      {
        id: 'kind',
        header: t('cols.kind'),
        meta: { width: 160, skeleton: 80 },
        cell: ({ row }) => {
          const b = entryBadge(row.original);
          return <Badge type={b.type}>{t(`kinds.${b.key}`)}</Badge>;
        },
      },
      { id: 'sales', header: t('cols.sales'), meta: { width: 170, skeleton: 90 }, cell: ({ row }) => <Money halalas={row.original.salesHalalas} /> },
      { id: 'commission', header: rate === null ? t('cols.commissionPlain') : t('cols.commission', { rate }), meta: { width: 170, skeleton: 80 }, cell: ({ row }) => <Money halalas={row.original.commissionHalalas} plus /> },
      { id: 'net', header: t('cols.net'), meta: { width: 258, skeleton: 90 }, cell: ({ row }) => <Money halalas={row.original.netHalalas} /> },
    ],
    [t, locale, rate],
  );
  return <DataTable
    mobileLabels={['sales', 'commission', 'net']}
    mobileCells={{
      ref: 'max-lg:order-1',
      kind: 'max-lg:order-2 max-lg:justify-end',
      net: 'max-lg:order-3 max-lg:col-span-2 max-lg:font-bold max-lg:text-ink',
      sales: 'max-lg:order-4 max-lg:col-span-2',
      commission: 'max-lg:order-5 max-lg:col-span-2',
      date: 'max-lg:order-6 max-lg:col-span-2',
    }}
    label={t('label')} columns={columns} loadingRows={6} empty={empty} {...table} />;
}

/** The current page of entries as a CSV, as the table shows them. */
export async function exportEntries(panel: 'admin' | 'vendor', url: string, name: string, t: (k: string) => string) {
  const items = await loadAll<Entry>(panel, url);
  download(name, [
    [t('cols.ref'), t('cols.date'), t('cols.kind'), t('cols.sales'), t('cols.commissionPlain'), t('cols.net')],
    ...items.map((e) => [entryRef(e), riyadhToday(new Date(e.createdAt)), t(`kinds.${entryBadge(e).key}`), csvMoney(e.salesHalalas), csvMoney(e.commissionHalalas), csvMoney(e.netHalalas)]),
  ]);
}


export const rangeQuery = (r: Range) => `from=${r.from}&to=${r.to}`;
