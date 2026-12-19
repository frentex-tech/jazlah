'use client';

import { useTranslations } from 'next-intl';
import { useFeatures } from '@/features/flags/context';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

const PAGES = { coupons: '/admin/marketing/coupons', campaigns: '/admin/marketing/campaigns' } as const;

/**
 * «التسويق»: coupons and, while the `campaigns` flag is on, push campaigns; drawn as the settings tabs (DS «Tabs» 16:471).
 * With the flag off there is one page, so no tabs.
 */
export function MarketingTabs({ current }: { current: keyof typeof PAGES }) {
  const t = useTranslations('campaigns.tabs');
  if (!useFeatures().campaigns) return null;
  return (
    <nav aria-label={t('label')} className="flex h-12 w-full gap-s4">
      {(Object.keys(PAGES) as (keyof typeof PAGES)[]).map((k) => (
        <Link key={k} href={PAGES[k]} aria-current={k === current ? 'page' : undefined} className={cn('flex flex-col justify-between px-s16 text-label-m', k === current ? 'text-ember' : 'text-ink-2')}>
          {t(k)}
          <span aria-hidden className={cn('w-full', k === current ? 'h-[3px] bg-ember' : 'h-px bg-line')} />
        </Link>
      ))}
    </nav>
  );
}
