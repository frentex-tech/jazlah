'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useFeatures } from '@/features/flags/context';
import { Link } from '@/i18n/navigation';
import { panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import type { ReportCounts, SellerApplicationCounts } from './types';

export const FEED_PAGES = {
  listings: '/admin/feed/listings',
  requests: '/admin/feed/buy-requests',
  reports: '/admin/feed/reports',
  sellers: '/admin/feed/sellers',
  banned: '/admin/feed/banned',
  types: '/admin/feed/types',
} as const;
export type FeedPage = keyof typeof FEED_PAGES;

/**
 * P4U-8: the pages whose tab shows the work waiting there, read from a counts route on each mount.
 */
const TAB_COUNTS: Partial<Record<FeedPage, { url: string; of: (body: never) => number }>> = {
  sellers: { url: '/api/admin/feed/seller-applications/counts', of: (c: SellerApplicationCounts) => c.pending },
  reports: { url: '/api/admin/feed/reports/counts', of: (c: ReportCounts) => c.conversation.open },
};

/** Wraps a page's status `Tabs`: on a phone they scroll like the bar above, each label on one line (D4-4). */
export const STATUS_TABS = 'w-full overflow-x-auto [&_[role=tab]]:shrink-0 [&_[role=tab]]:whitespace-nowrap';

/**
 * «سوق الأعلاف»'s pages, drawn as the settings tabs (DS «Tabs» 16:471): the frames have no moderation menu. Every page
 * but the types is behind `feed` (moderation.md §2); with it off only the types are left, so no tabs.
 */
export function FeedTabs({ current }: { current: FeedPage }) {
  const t = useTranslations('feed.tabs');
  const { feed } = useFeatures();
  const shown = (Object.keys(FEED_PAGES) as FeedPage[]).filter((k) => feed || k === 'types');
  const [counts, setCounts] = useState<Partial<Record<FeedPage, number>>>({});
  useEffect(() => {
    if (!feed) return;
    for (const [k, c] of Object.entries(TAB_COUNTS)) {
      // A refused or failed count only leaves the tab without its number.
      panelFetch<never>('admin', c.url).then((body) => {
        const n = c.of(body);
        setCounts((was) => ({ ...was, [k]: n }));
      }).catch(() => {});
    }
  }, [feed]);
  if (shown.length < 2) return null;
  return (
    <nav aria-label={t('label')} className="flex h-12 w-full gap-s4 overflow-x-auto">
      {shown.map((k) => (
        <Link key={k} href={FEED_PAGES[k]} aria-current={k === current ? 'page' : undefined} className={cn('flex shrink-0 flex-col justify-between whitespace-nowrap px-s16 text-label-m', k === current ? 'text-ember' : 'text-ink-2')}>
          {counts[k] === undefined ? t(k) : t('count', { label: t(k), count: String(counts[k]) })}
          <span aria-hidden className={cn('w-full', k === current ? 'h-[3px] bg-ember' : 'h-px bg-line')} />
        </Link>
      ))}
    </nav>
  );
}
