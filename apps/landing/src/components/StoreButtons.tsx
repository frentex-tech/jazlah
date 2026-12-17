import { Link } from '@/shared/ui';
import { PlayIcon, AppleIcon } from '@/shared/icons';
import { STORE_LINKS, type Locale } from '@/site';
import { common } from '@/content/common';

// Both store badges; the links come from STORE_LINKS (src/site.ts). A null link shows as "coming soon", not a link.
export function StoreButtons({ lang, tone = 'dark' }: { lang: Locale; tone?: 'dark' | 'light' }) {
  const t = common[lang];
  const cls =
    tone === 'dark'
      ? 'border-gold/50 bg-brand-deep text-paper hover:border-gold-light hover:bg-brand'
      : 'border-ink bg-ink text-paper hover:bg-brand';
  const buttons = [
    { href: STORE_LINKS.googlePlay, icon: <PlayIcon />, ...t.googlePlay },
    { href: STORE_LINKS.appStore, icon: <AppleIcon />, ...t.appStore },
  ];
  return (
    <ul className="flex flex-wrap gap-s12">
      {buttons.map((b) => {
        const inner = (
          <>
            {b.icon}
            <span className="flex flex-col leading-tight">
              <span className="text-web-xs opacity-80">{b.href ? b.small : t.soon}</span>
              <span lang="en" dir="ltr" className="text-web-base font-medium">
                {b.big}
              </span>
            </span>
          </>
        );
        const base = 'flex min-h-store items-center gap-s12 rounded-sm border px-s16 py-s8';
        return (
          <li key={b.big}>
            {b.href ? (
              <Link href={b.href} className={`${base} motion-safe:transition-colors ${cls}`}>
                {inner}
              </Link>
            ) : (
              <span className={`${base} cursor-default ${cls}`}>{inner}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
