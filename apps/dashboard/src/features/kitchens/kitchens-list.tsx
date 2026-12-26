'use client';

import { CaretLeft, CookingPot } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { notFound } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { RowLink } from '@/components/ui/row-link';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Tabs } from '@/components/ui/tabs';
import { nameOf } from '@/features/orders/format';
import { Link, useRouter } from '@/i18n/navigation';
import { downloadCsv } from '@/lib/csv';
import { panelFetch } from '@/lib/panel-fetch';
import { failedOf } from './client';
import type { CookingSummary } from '@/features/cooking/types';
import { DishesTab } from './dishes-tab';
import { kitchenState, todayOf, type Kitchen, type KitchenPage } from './schema';

export const STATE_BADGE: Record<ReturnType<typeof kitchenState>, BadgeType> = { active: 'success', full: 'danger', paused: 'warning' };
type Tab = 'kitchens' | 'dishes';

/**
 * KIT-DSH-1: «المطابخ» (131:77292; states 131:77428 loading, 131:77499 empty, 131:77583 error, 131:77658 denied), on
 * GET /v1/admin/kitchens; «تصدير» is a CSV of the loaded rows (contract §5.2). The «الأطباق» tab has no Figma frame:
 * built from the DS (contract §5.1). The card's counts come from the cooking-jobs summary (§5.7).
 */
export function KitchensList() {
  const t = useTranslations('kitchens');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('kitchens');
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [data, setData] = useState<{ rows: Kitchen[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon' | 'off'>('loading');
  const [today, setToday] = useState<CookingSummary | 'loading' | 'failed' | 'soon'>('loading');

  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<KitchenPage>('admin', `/api/admin/kitchens${cursor ? `?${new URLSearchParams({ cursor })}` : ''}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedOf(e));
    }
  }, [cursor]);
  useEffect(() => void load(), [load]);
  const loadToday = useCallback(() => {
    setToday('loading');
    panelFetch<CookingSummary>('admin', '/api/admin/cooking-jobs/summary').then(setToday, (e) => setToday(failedOf(e) === 'soon' ? 'soon' : 'failed'));
  }, []);
  useEffect(loadToday, [loadToday]);

  const columns = useMemo<ColumnDef<Kitchen, unknown>[]>(
    () => [
      {
        id: 'kitchen',
        header: t('cols.kitchen'),
        meta: { width: 230, skeleton: 110 },
        cell: ({ row: { original: k } }) => <RowLink href={`/admin/kitchens/${k.id}`} className="inline-flex min-h-11 items-center text-label-m text-ember">{nameOf(k.name, locale)}</RowLink>,
      },
      { id: 'city', header: t('cols.city'), meta: { width: 140, skeleton: 60 }, cell: ({ row }) => row.original.city },
      { id: 'capacity', header: t('cols.capacity'), meta: { width: 140, skeleton: 60 }, cell: ({ row }) => t('dishes', { count: row.original.dailyCapacity }) },
      { id: 'load', header: t('cols.load'), meta: { width: 140, skeleton: 60 }, cell: ({ row }) => t('dishes', { count: row.original.todayLoad }) },
      { id: 'supervisor', header: t('cols.supervisor'), meta: { width: 180, skeleton: 90 }, cell: ({ row }) => row.original.supervisor?.name ?? '—' },
      {
        id: 'status',
        header: t('cols.status'),
        meta: { width: 140, skeleton: 70 },
        cell: ({ row }) => {
          const s = kitchenState(row.original);
          return <Badge type={STATE_BADGE[s]}>{t(`statuses.${s}`)}</Badge>;
        },
      },
    ],
    [t, locale],
  );

  if (data === 'off') notFound();
  const rows = typeof data === 'object' ? data.rows : [];
  const exportCsv = () =>
    downloadCsv('jazla-kitchens.csv', [
      [t('cols.kitchen'), t('cols.city'), t('cols.capacity'), t('cols.load'), t('cols.supervisor'), t('cols.status')],
      ...rows.map((k) => [nameOf(k.name, locale), k.city, k.dailyCapacity, k.todayLoad, k.supervisor?.name ?? null, t(`statuses.${kitchenState(k)}`)]),
    ]);
  const blocked = data === 'denied' || data === 'soon';
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;
  const counts = typeof today === 'object' ? todayOf(today) : null;

  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb')}
        title={t('title')}
        actions={
          tab === 'kitchens' &&
          !blocked && (
            <>
              <Link href="/admin/kitchens/new" className={buttonVariants()}>{t('new')}</Link>
              <Button variant="secondary" disabled={!rows.length} onClick={exportCsv}>{t('export')}</Button>
            </>
          )
        }
      />
      {data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : (
        <>
          <Tabs tabs={(['kitchens', 'dishes'] as const).map((key) => ({ key, label: t(`tabs.${key}`) }))} value={tab} onChange={setTab} label={t('tabsLabel')} idPrefix="kitchens-tab" controls="kitchens-panel" />
          <div id="kitchens-panel" role="tabpanel" aria-labelledby={`kitchens-tab-${tab}`} className="flex w-full flex-col gap-s16">
            {tab === 'dishes' ? (
              <DishesTab />
            ) : (
              <>
                <section aria-label={t('today.title')} className="flex w-full items-center gap-s12 rounded-md border border-line bg-paper px-s16 py-s12">
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-pill bg-sand text-ink-2">
                    <CookingPot size={20} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-s4">
                    <h2 className="text-label-m text-ink">{t('today.title')}</h2>
                    {today === 'loading' ? (
                      <Skeleton className="h-4 w-40" />
                    ) : (
                      <p className="text-caption text-ink-2">
                        {counts ? `${t('today.tasks', { count: counts.tasks })} · ${t('today.unassigned', { count: counts.unassigned })}` : today === 'soon' ? ts('soon.title') : '—'}
                      </p>
                    )}
                  </div>
                  <Link href="/admin/cooking" className="flex min-h-11 gap-s4 items-center text-label-m text-ember">
                    {t('today.open')}
                    <CaretLeft size={16} aria-hidden className="ltr:rotate-180" />
                  </Link>
                </section>
                {data === 'error' ? (
                  <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => { void load(); loadToday(); }}>{ts('error.action')}</Button>} />
                ) : empty ? (
                  <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} action={<Link href="/admin/kitchens/new" className={buttonVariants()}>{t('empty.action')}</Link>} />
                ) : (
                  <DataTable
                    mobileLabels={['capacity', 'load', 'supervisor']}
                    mobileCells={{
                      kitchen: 'max-lg:order-1 max-lg:col-span-2',
                      status: 'max-lg:order-2',
                      city: 'max-lg:order-3 max-lg:justify-end',
                      load: 'max-lg:order-4 max-lg:col-span-2',
                      capacity: 'max-lg:order-5 max-lg:col-span-2',
                      supervisor: 'max-lg:order-6 max-lg:col-span-2',
                    }}
                    inset
                    label={t('title')}
                    columns={columns}
                    data={rows}
                    status={data === 'loading' ? 'loading' : 'ready'}
                    loadingRows={4}
                    hasPrev={cursors.length > 1}
                    hasNext={typeof data === 'object' && !!data.next}
                    onPrev={() => setCursors(cursors.slice(0, -1))}
                    onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
                    onRowClick={(k) => router.push(`/admin/kitchens/${k.id}`)}
                  />
                )}
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
