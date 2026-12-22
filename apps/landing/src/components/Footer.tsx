import { LanguageLink } from "./LanguageLink";
import { store } from "@/content/store";
import { Link } from "@jazlah/ui";
import { Logo } from "@jazlah/icons";
import { CONTACT_EMAIL, VENDOR_APPLY_URL, url, type Locale } from "@/site";
import { common } from "@/content/common";
import { StoreBadges } from "./home/AppDownload";

export function Footer({ lang }: { lang: Locale }) {
  const t = common[lang];
  const f = t.footer;
  const year = new Date().getFullYear(); // the build year: the site is static
  const columns = [
    {
      title: f.legal,
      links: [
        { href: url(lang, "privacy/"), label: f.privacy },
        { href: url(lang, "terms/"), label: f.terms },
        { href: url(lang, "delete-account/"), label: f.deleteAccount },
      ],
    },
    {
      title: f.company,
      links: [
        { href: url(lang, "orders/"), label: store[lang].orders },
        { href: url(lang, "about/"), label: t.nav.about },
        { href: url(lang, "products/"), label: t.nav.products },
        { href: url(lang, "contact/"), label: f.contact },
        { href: `mailto:${CONTACT_EMAIL}`, label: CONTACT_EMAIL, ltr: true },
      ],
    },
    {
      title: f.vendors,
      links: [{ href: VENDOR_APPLY_URL, label: f.vendorApply }],
    },
  ];
  return (
    <footer className="inverse bg-primary-deep text-white">
      <div className="wrap grid gap-s24 py-s32 lg:grid-cols-footer">
        <div className="flex items-center gap-s16 md:block">
          <Logo
            aria-label={t.siteName}
            role="img"
            width={88}
            height={87}
            className="h-s64 w-auto md:h-s80"
          />

          <div>
            <p className="text-web-sm text-white md:mt-s12">{f.coverage}</p>
            <div className="mt-s16 hidden md:block">
              <StoreBadges lang={lang} compact />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-s16 sm:grid-cols-3">
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title} className="min-w-0">
              <h2 className="text-web-lg text-primary-soft">{c.title}</h2>
              <ul className="mt-s8 break-words text-web-sm md:text-web-base">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      dir={"ltr" in l ? "ltr" : undefined}
                      className="flex min-w-0 max-w-full items-center break-words hover:underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-border/15">
        <p className="wrap flex flex-wrap items-center justify-between gap-s8 py-s16 text-web-sm text-white">
          <span>
            © {year} {t.siteName}. {f.rights}.
          </span>
          <span>{f.country}</span>
          <LanguageLink lang={lang} />
        </p>
      </div>
    </footer>
  );
}
