'use client';

import { Info } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Notice } from '@/components/ui/notice';
import { StateCard } from '@/components/ui/state-card';
import { RowLink } from '@/components/ui/row-link';
import { Link, useRouter } from '@/i18n/navigation';
import { dayOf, timeOf } from '@/lib/date';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { MarketingTabs } from './marketing-tabs';
import type { Campaign, CampaignStatus, Page } from './types';

export const STATUS_BADGE: Record<CampaignStatus, BadgeType> = { draft: 'neutral', scheduled: 'info', sending: 'warning', sent: 'success', cancelled: 'danger' };

/** «عملاء الرياض» / «طلبوا آخر 90 يومًا»: a segment in words. */
export function useSegmentText() {
  const t = useTranslations('campaigns.segments');
  return (s: Campaign['segment']) => t(s.kind, { days: s.days ?? 0, tier: s.tier ? t(`tiers.${s.tier}`) : '', city: s.city ?? '' });
}

/** NOT-DSH-1: the campaigns list (no Figma frame; the coupons list pattern): status, audience, when, and the counts. */
export function CampaignsList() {
  const t = useTranslations('campaigns');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const segmentText = useSegmentText();
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [data, setData] = useState<{ rows: Campaign[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<Page<Campaign>>('admin', `/api/admin/campaigns?${new URLSearchParams(cursor ? { cursor } : {})}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [cursor]);
  useEffect(() => void load(), [load]);

  const when = (iso: string) => `${dayOf(iso, locale)} · ${timeOf(iso, locale)}`;
  const columns = useMemo<ColumnDef<Campaign, unknown>[]>(
    () => [
      {
        id: 'title',
        header: t('cols.title'),
        meta: { width: 260, skeleton: 140 },
        cell: ({ row: { original: c } }) => <RowLink href={`/admin/marketing/campaigns/${c.id}`} className="text-label-m text-ink">{locale === 'en' ? c.titleEn : c.titleAr}</RowLink>,
      },
      { id: 'segment', header: t('cols.segment'), meta: { width: 220, skeleton: 110 }, cell: ({ row }) => segmentText(row.original.segment) },
      { id: 'status', header: t('cols.status'), meta: { width: 130, skeleton: 80 }, cell: ({ row }) => <Badge type={STATUS_BADGE[row.original.status]}>{t(`statuses.${row.original.status}`)}</Badge> },
      { id: 'when', header: t('cols.when'), meta: { width: 200, skeleton: 110 }, cell: ({ row: { original: c } }) => (c.sentAt ? when(c.sentAt) : c.scheduledAt ? when(c.scheduledAt) : '—') },
      {
        id: 'stats',
        header: t('cols.stats'),
        meta: { width: 200, skeleton: 100 },
        cell: ({ row: { original: c } }) => (c.status === 'sent' || c.status === 'sending' ? t('statsText', { sent: c.stats.sent, targeted: c.stats.targeted, read: c.stats.readCount }) : '—'),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `when` and `segmentText` follow `locale` and `t`
    [t, locale],
  );

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={data !== 'denied' && data !== 'soon' && <Link href="/admin/marketing/campaigns/new" className={buttonVariants()}>{t('new')}</Link>} />
      <MarketingTabs current="campaigns" />
      <Notice tone="info" icon={Info} text={t('flagNote')} />
      {data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<Link href="/admin" className={buttonVariants({ variant: 'secondary' })}>{ts('denied.action')}</Link>} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 ? (
        <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} action={<Link href="/admin/marketing/campaigns/new" className={buttonVariants()}>{t('new')}</Link>} />
      ) : (
        <DataTable
          mobileCells={{
            title: 'max-lg:order-1 max-lg:col-span-2',
            status: 'max-lg:order-2',
            segment: 'max-lg:order-3 max-lg:justify-end',
            when: 'max-lg:order-4 max-lg:col-span-2',
            stats: 'max-lg:order-5 max-lg:col-span-2',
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
          onRowClick={(c) => router.push(`/admin/marketing/campaigns/${c.id}`)}
        />
      )}
    </>
  );
}
