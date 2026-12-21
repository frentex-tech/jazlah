import { User } from '@phosphor-icons/react/dist/ssr';
import { getTranslations } from 'next-intl/server';
import type { Panel } from '@/lib/session';
import { LocaleSwitch } from './locale-switch';
import { OrderSearch } from './order-search';

// Figma DS «Top bar» (16:1239): search on the start side, the user on the end side. The bell is left out: there are no
// dashboard notifications yet (QA U-24).
export async function TopBar({ panel, userName, extra, menu }: { panel: Panel; userName: string; extra?: React.ReactNode; menu?: React.ReactNode }) {
  const t = await getTranslations('topBar');
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-s8 bg-paper px-s16 md:gap-s16 md:px-s24">
      {menu}
      {/* Below 768px the search goes: it has no results page of its own. The kitchen has no orders list to search. */}
      {panel === 'kitchen' ? <span className="flex-1" /> : <OrderSearch panel={panel} label={t('search')} />}
      <div className="flex min-w-0 items-center gap-s8 md:gap-s12">
        {extra}
        <LocaleSwitch />
        {/* Figma shows the name's first letter; the API has no staff name yet (see README, API gaps). */}
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-brand text-gold-light">
          <User size={18} weight="fill" />
        </span>
        <bdi dir="ltr" className="text-label-m text-ink max-sm:hidden">{userName}</bdi>
      </div>
    </header>
  );
}
