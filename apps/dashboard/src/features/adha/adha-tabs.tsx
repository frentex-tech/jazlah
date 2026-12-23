'use client';

import { useTranslations } from 'next-intl';
import { useCan } from '@/features/staff/me-context';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

const PAGES = { season: '/admin/adha', board: '/admin/adha/board' } as const;

/** The two Adha pages, as the settings pages join theirs (SettingsTabs): links drawn as the DS «Tabs» (16:471). A page
 * the role can't open (the season is under settings, the board under orders) has no tab. */
export function AdhaTabs({ current }: { current: keyof typeof PAGES }) {
  const t = useTranslations('adha.tabs');
  const can = { season: useCan('settings'), board: useCan('orders') };
  return (
    <nav aria-label={t('label')} className="flex h-12 w-full gap-s4">
      {(Object.keys(PAGES) as (keyof typeof PAGES)[]).filter((k) => can[k]).map((k) => {
        const active = k === current;
        return (
          <Link key={k} href={PAGES[k]} aria-current={active ? 'page' : undefined} className={cn('flex flex-col justify-between px-s16 text-label-m', active ? 'text-ember' : 'text-ink-2')}>
            {t(k)}
            <span aria-hidden className={cn('w-full', active ? 'h-[3px] bg-ember' : 'h-px bg-line')} />
          </Link>
        );
      })}
    </nav>
  );
}
