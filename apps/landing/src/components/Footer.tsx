import { Link } from '@/shared/ui';
import { Logo } from '@/shared/icons';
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
      <div className="wrap grid gap-s48 py-s64 md:grid-cols-footer">
        <div className="max-w-sm">
          <Logo aria-label={t.siteName} role="img" width={88} height={87} className="h-s88 w-auto" />
          <p className="mt-s24 text-caption-web">{f.about}</p>
          <p className="mt-s12 text-caption-web text-gold-light">{f.coverage}</p>
          <div className="mt-s24">
            <StoreButtons lang={lang} />
          </div>
        </div>
        <div className="grid gap-s40 sm:grid-cols-3">
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="font-medium text-gold-light">{c.title}</h2>
              <ul className="mt-s16 space-y-s12 text-caption-web">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} dir={'ltr' in l ? 'ltr' : undefined} className="inline-flex items-center hover:text-paper hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-gold/15">
        <p className="wrap flex flex-wrap justify-between gap-s8 py-s24 text-web-sm text-paper/65">
          <span>
            © {year} {t.siteName}. {f.rights}.
          </span>
          <span>{f.country}</span>
        </p>
      </div>
    </footer>
  );
}
