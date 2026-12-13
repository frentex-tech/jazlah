import { CONTACT_EMAIL, VENDOR_APPLY_URL, url, type Locale } from '@/site';
import { common } from '@/content/common';
import { StoreButtons } from './StoreButtons';

export function Footer({ lang }: { lang: Locale }) {
  const t = common[lang];
  const f = t.footer;
  const year = new Date().getFullYear(); // the build year: the site is static
  const columns = [
    {
      title: f.legal,
      links: [
        { href: url(lang, 'privacy/'), label: f.privacy },
        { href: url(lang, 'terms/'), label: f.terms },
        { href: url(lang, 'delete-account/'), label: f.deleteAccount },
      ],
    },
    {
      title: f.company,
      links: [
        { href: `${url(lang)}#about`, label: t.nav.about },
        { href: url(lang, 'products/'), label: t.nav.products },
        { href: url(lang, 'contact/'), label: f.contact },
        { href: `mailto:${CONTACT_EMAIL}`, label: CONTACT_EMAIL, ltr: true },
      ],
    },
    {
      title: f.vendors,
      links: [{ href: VENDOR_APPLY_URL, label: f.vendorApply }],
    },
  ];
  return (
    <footer className="bg-brand-deep text-paper/80">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.4fr_2fr]">
        <div className="max-w-sm">
          <img src="/images/logo-jazla.svg" alt={t.siteName} width={88} height={87} className="h-[88px] w-auto" />
          <p className="mt-6 text-[0.95rem]">{f.about}</p>
          <p className="mt-3 text-[0.95rem] text-gold-light">{f.coverage}</p>
          <div className="mt-6">
            <StoreButtons lang={lang} />
          </div>
        </div>
        <div className="grid gap-10 sm:grid-cols-3">
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="font-medium text-gold-light">{c.title}</h2>
              <ul className="mt-4 space-y-3 text-[0.95rem]">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} dir={'ltr' in l ? 'ltr' : undefined} className="hover:text-paper hover:underline">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-gold/15">
        <p className="wrap flex flex-wrap justify-between gap-2 py-6 text-sm text-paper/65">
          <span>
            © {year} {t.siteName}. {f.rights}.
          </span>
          <span>{f.country}</span>
        </p>
      </div>
    </footer>
  );
}
