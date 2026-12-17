import { Link } from '@/shared/ui';
import { Logo, ListIcon, XIcon } from '@/shared/icons';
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
    <Link href={url(other, path)} data-lang-switch hrefLang={other} lang={other} aria-label={t.switchLang} className="inline-flex items-center rounded-pill border border-gold/50 px-s16 py-s6 text-web-sm text-gold-light hover:border-gold-light hover:text-paper">
      {t.switchLabel}
    </Link>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-gold/15 bg-brand-deep/95 text-paper backdrop-blur">
      <Link href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-s16 focus:top-s12 focus:z-40 focus:rounded-sm focus:bg-paper focus:px-s16 focus:py-s8 focus:text-ink">
        {t.skip}
      </Link>
      <div className="wrap flex h-header items-center gap-s24">
        <Link href={url(lang)} className="shrink-0" aria-label={`${t.siteName}, ${t.home}`}>
          <Logo aria-hidden width={52} height={51} className="h-s52 w-auto" />
        </Link>
        <nav aria-label={t.menu} className="hidden flex-1 lg:block">
          <ul className="flex items-center gap-s24 text-caption-web text-paper/85">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex items-center hover:text-gold-light">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ms-auto flex items-center gap-s12">
          {switcher}
          <Link href={`${url(lang)}#download`} className="hidden rounded-pill bg-gold px-s20 py-s8 text-web-sm font-medium text-brand-deep hover:bg-gold-light sm:inline-block">
            {t.download}
          </Link>
          <details className="group relative lg:hidden">
            <summary className="flex h-touch w-touch cursor-pointer list-none items-center justify-center rounded-sm border border-gold/40">
              <span className="sr-only">{t.menu}</span>
              <ListIcon aria-hidden className="group-open:hidden"/><XIcon aria-hidden className="hidden group-open:block"/>
            </summary>
            <nav aria-label={t.menu} className="absolute end-0 top-s48 w-s256 rounded-md border border-gold/20 bg-brand-deep p-s12 shadow-card">
              <ul className="flex flex-col">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="block rounded-sm px-s12 py-s10 hover:bg-brand">
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={`${url(lang)}#download`} className="mt-s8 block rounded-sm bg-gold px-s12 py-s10 text-center font-medium text-brand-deep">
                    {t.download}
                  </Link>
                </li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
