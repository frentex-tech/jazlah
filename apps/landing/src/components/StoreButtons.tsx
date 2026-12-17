import { STORE_LINKS, type Locale } from '@/site';
import { common } from '@/content/common';

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
      <path d="M4.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l9.3-9.7-9.3-9.7Zm10.5 8.5 2.8-2.9L6.6 1.5c-.5-.3-1-.4-1.3-.2l9.8 9.5Zm0 2.4-9.8 9.5c.4.2.8.1 1.3-.2l11.3-6.4-2.8-2.9Zm4.2-4.5-3.1 3.3 3.1 3.3 2.7-1.6c.9-.5.9-2.9 0-3.4l-2.7-1.6Z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.6 1.3-.1 1.7-.8 3.3-.8 1.5 0 1.9.8 3.3.8 1.4 0 2.2-1.2 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.6-1-2.5-4.1ZM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5Z" />
    </svg>
  );
}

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
    <ul className="flex flex-wrap gap-3">
      {buttons.map((b) => {
        const inner = (
          <>
            {b.icon}
            <span className="flex flex-col leading-tight">
              <span className="text-xs opacity-80">{b.href ? b.small : t.soon}</span>
              <span lang="en" dir="ltr" className="text-base font-medium">
                {b.big}
              </span>
            </span>
          </>
        );
        const base = 'flex min-h-[3.25rem] items-center gap-3 rounded-sm border px-4 py-2';
        return (
          <li key={b.big}>
            {b.href ? (
              <a href={b.href} className={`${base} transition-colors ${cls}`}>
                {inner}
              </a>
            ) : (
              <span className={`${base} cursor-default opacity-70 ${cls}`}>{inner}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
