'use client';

import { useTranslations } from 'next-intl';
import { useFeatures } from '@/features/flags/context';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

export const FEED_PAGES = {
  listings: '/admin/feed/listings',
  requests: '/admin/feed/buy-requests',
  reports: '/admin/feed/reports',
  sellers: '/admin/feed/sellers',
  banned: '/admin/feed/banned',
  types: '/admin/feed/types',
} as const;
export type FeedPage = keyof typeof FEED_PAGES;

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
  if (shown.length < 2) return null;
  return (
    <nav aria-label={t('label')} className="flex h-12 w-full gap-s4 overflow-x-auto">
      {shown.map((k) => (
        <Link key={k} href={FEED_PAGES[k]} aria-current={k === current ? 'page' : undefined} className={cn('flex shrink-0 flex-col justify-between whitespace-nowrap px-s16 text-label-m', k === current ? 'text-ember' : 'text-ink-2')}>
          {t(k)}
          <span aria-hidden className={cn('w-full', k === current ? 'h-[3px] bg-ember' : 'h-px bg-line')} />
        </Link>
      ))}
    </nav>
  );
}
