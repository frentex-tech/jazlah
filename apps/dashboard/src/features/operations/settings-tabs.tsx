'use client';

import { tabBar, tabClass } from '@/components/ui/tab-styles';
import { useTranslations } from 'next-intl';
import { useFeatures } from '@/features/flags/context';
import { Link } from '@/i18n/navigation';

const PAGES = { operations: '/admin/settings/operations', coverage: '/admin/settings/coverage', charity: '/admin/settings/charity', occasions: '/admin/settings/occasions', feed: '/admin/settings/feed', visits: '/admin/settings/visits', features: '/admin/settings/features' } as const;
/** Tabs shown only while their flag is on. Occasions, feed and visits are not: their settings stay open before launch (occasions §2, feed.md §1, visits.md §1). */
const FLAGGED = { charity: 'charity' } as const;

/**
 * The admin settings pages (operations, coverage zones): the frames have no settings menu, so links drawn as the DS
 * «Tabs» (16:471) join them. Links, not ARIA tabs: each opens its own page.
 */
export function SettingsTabs({ current }: { current: keyof typeof PAGES }) {
  const t = useTranslations('operations.tabs');
  const flags = useFeatures();
  return (
    <nav aria-label={t('label')} className={tabBar} /* more tabs than a 360 phone fits: the bar scrolls, the page does not */>
      {(Object.keys(PAGES) as (keyof typeof PAGES)[]).filter((k) => !(k in FLAGGED) || flags[FLAGGED[k as keyof typeof FLAGGED]]).map((k) => {
        const active = k === current;
        return (
          <Link key={k} href={PAGES[k]} aria-current={active ? 'page' : undefined} className={tabClass(active)}>
            {t(k)}
          </Link>
        );
      })}
    </nav>
  );
}
