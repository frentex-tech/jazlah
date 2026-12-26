'use client';

import { useTranslations } from 'next-intl';
import { tabBar, tabClass } from '@/components/ui/tab-styles';
import { useFeatures } from '@/features/flags/context';
import { Link } from '@/i18n/navigation';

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
    <nav aria-label={t('label')} className={tabBar}>
      {shown.map((k) => (
        <Link key={k} href={FEED_PAGES[k]} aria-current={k === current ? 'page' : undefined} className={tabClass(k === current)}>
          {t(k)}
        </Link>
      ))}
    </nav>
  );
}
