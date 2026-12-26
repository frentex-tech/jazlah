'use client';

import { tabBar, tabClass } from '@/components/ui/tab-styles';
import { useTranslations } from 'next-intl';
import { useFeatures } from '@/features/flags/context';
import { Link } from '@/i18n/navigation';

const PAGES = {
  coupons: '/admin/marketing/coupons',
  campaigns: '/admin/marketing/campaigns',
  banners: '/admin/marketing/banners',
  popups: '/admin/marketing/popups',
  pages: '/admin/content/pages',
} as const;
const FLAG = { coupons: null, campaigns: 'campaigns', banners: 'content', popups: 'content', pages: 'content' } as const;

/**
 * «التسويق»: coupons, push campaigns (`campaigns` flag), and banners, pop-ups and static pages (`content` flag); drawn as the
 * settings tabs (DS «Tabs» 16:471). With both flags off there is one page, so no tabs.
 */
export function MarketingTabs({ current }: { current: keyof typeof PAGES }) {
  const t = useTranslations('campaigns.tabs');
  const flags = useFeatures();
  const shown = (Object.keys(PAGES) as (keyof typeof PAGES)[]).filter((k) => !FLAG[k] || flags[FLAG[k]]);
  if (shown.length < 2) return null;
  return (
    <nav aria-label={t('label')} className={tabBar}>
      {shown.map((k) => (
        <Link key={k} href={PAGES[k]} aria-current={k === current ? 'page' : undefined} className={tabClass(k === current)}>
          {t(k)}
        </Link>
      ))}
    </nav>
  );
}
