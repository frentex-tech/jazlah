import { url, type Locale, type PagePath } from '@/site';
import { common } from '@/content/common';

const SECTIONS = ['about', 'livestock', 'how', 'cutting', 'occasions'] as const;

// Server-rendered, no client JS: the mobile menu is a <details> element.
export function Header({ lang, path }: { lang: Locale; path: PagePath }) {
  const t = common[lang];
  const other: Locale = lang === 'ar' ? 'en' : 'ar';
  const links = [
    { href: url(lang, 'products/'), label: t.nav.products },
    ...SECTIONS.map((s) => ({ href: `${url(lang)}#${s}`, label: t.nav[s] })),
    { href: url(lang, 'contact/'), label: t.nav.contact },
  ];
  const switcher = (
    <a href={url(other, path)} data-lang-switch hrefLang={other} lang={other} aria-label={t.switchLang} className="rounded-pill border border-gold/50 px-4 py-1.5 text-sm text-gold-light hover:border-gold-light hover:text-paper">
      {t.switchLabel}
    </a>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-gold/15 bg-brand-deep/95 text-paper backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-40 focus:rounded-sm focus:bg-paper focus:px-4 focus:py-2 focus:text-ink">
        {t.skip}
      </a>
      <div className="wrap flex h-[4.5rem] items-center gap-6">
        <a href={url(lang)} className="shrink-0" aria-label={`${t.siteName}, ${t.home}`}>
          <img src="/images/logo-jazla.svg" alt="" width={52} height={51} className="h-[52px] w-auto" />
        </a>
        <nav aria-label={t.menu} className="hidden flex-1 lg:block">
          <ul className="flex items-center gap-6 text-[0.95rem] text-paper/85">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="hover:text-gold-light">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ms-auto flex items-center gap-3">
          {switcher}
          <a href={`${url(lang)}#download`} className="hidden rounded-pill bg-gold px-5 py-2 text-sm font-medium text-brand-deep hover:bg-gold-light sm:inline-block">
            {t.download}
          </a>
          <details className="group relative lg:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-sm border border-gold/40 [&::-webkit-details-marker]:hidden">
              <span className="sr-only">{t.menu}</span>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" className="group-open:hidden" />
                <path d="M6 6l12 12M18 6 6 18" className="hidden group-open:block" />
              </svg>
            </summary>
            <nav aria-label={t.menu} className="absolute end-0 top-12 w-64 rounded-md border border-gold/20 bg-brand-deep p-3 shadow-card">
              <ul className="flex flex-col">
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="block rounded-sm px-3 py-2.5 hover:bg-brand">
                      {l.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a href={`${url(lang)}#download`} className="mt-2 block rounded-sm bg-gold px-3 py-2.5 text-center font-medium text-brand-deep">
                    {t.download}
                  </a>
                </li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
