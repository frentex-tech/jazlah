'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { StateCard } from '@/components/ui/state-card';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { useJobLines, useWhen } from './job-sheet';
import { lateOf, type KitchenJob, type KitchenJobPage } from './types';

/** «المنتهية» (410:39150): picked-up and cancelled jobs of the last 30 days, newest first, view only. */
export function FinishedJobs({ onDisabled }: { onDisabled: () => void }) {
  const t = useTranslations('kitchen');
  const ts = useTranslations('state');
  const when = useWhen();
  const lines = useJobLines();
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [data, setData] = useState<{ rows: KitchenJob[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<KitchenJobPage>('kitchen', `/api/kitchen/jobs/finished${cursor ? `?${new URLSearchParams({ cursor })}` : ''}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req !== latest.current) return;
      if (e instanceof ApiError && e.code === 'FEATURE_DISABLED') onDisabled();
      else setData(failedState(e));
    }
  }, [cursor, onDisabled]);
  useEffect(() => void load(), [load]);

  const columns = useMemo<ColumnDef<KitchenJob, unknown>[]>(
    () => [
      { id: 'order', header: t('finished.cols.order'), meta: { width: 170, skeleton: 90 }, cell: ({ row }) => <bdi dir="ltr" className="text-label-m text-ink">#{row.original.orderNumber}</bdi> },
      { id: 'dish', header: t('finished.cols.dish'), meta: { skeleton: 100 }, cell: ({ row }) => lines(row.original).title },
      { id: 'people', header: t('finished.cols.people'), meta: { width: 100, skeleton: 40 }, cell: ({ row }) => row.original.servings },
      { id: 'due', header: t('finished.cols.due'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => when(row.original.dueAt, { long: false }) },
      { id: 'at', header: t('finished.cols.deliveredAt'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => (row.original.timestamps.pickedUpAt ? when(row.original.timestamps.pickedUpAt, { long: false }) : '—') },
      {
        id: 'status',
        header: t('finished.cols.status'),
        meta: { width: 150, skeleton: 80 },
        cell: ({ row }) => {
          const s = lateOf(row.original);
          return s.key === 'onTime' ? <Badge type="success">{t('finished.onTime')}</Badge>
            : s.key === 'late' ? <Badge type="warning">{t('finished.late', { count: s.count })}</Badge>
            : s.key === 'cancelled' ? <Badge type="neutral">{t('finished.cancelled')}</Badge>
            : '—';
        },
      },
    ],
    [t, when, lines],
  );

  if (data === 'denied') return <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="kitchen" />} />;
  if (data === 'soon') return <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />;
  if (data === 'error') return <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />;
  if (typeof data === 'object' && data.rows.length === 0 && cursors.length === 1) return <StateCard kind="orders" title={t('finished.empty.title')} body={t('finished.empty.body')} />;
  return (
    <>
      <DataTable
        inset
        label={t('tabs.finished')}
        columns={columns}
        data={typeof data === 'object' ? data.rows : []}
        status={data === 'loading' ? 'loading' : 'ready'}
        loadingRows={6}
        hasPrev={cursors.length > 1}
        hasNext={typeof data === 'object' && !!data.next}
        onPrev={() => setCursors(cursors.slice(0, -1))}
        onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
      />
      <p className="text-caption text-ink-2">{t('finished.note')}</p>
    </>
  );
}
