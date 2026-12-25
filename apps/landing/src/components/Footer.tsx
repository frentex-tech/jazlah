import { Link } from "@jazlah/ui";
import { Dunes } from "@jazlah/ui/dunes";
import { EnvelopeSimpleIcon, Logo, MapPinIcon, Palm } from "@jazlah/icons";
import { store } from "@/content/store";
import { landing } from "@/content/landing";
import { common } from "@/content/common";
import { customer } from "@/content/customer";
import { ordersCopy } from "@/content/orders";
import { CONTACT_EMAIL, url, type Locale } from "@/site";
import { CitiesText } from "./Cities";
import { LanguageLink } from "./LanguageLink";
import { BackToTop } from "./BackToTop";
import { StoreBadges } from "./home/AppDownload";
import { SupportContacts } from "@/features/settings/SupportContacts";
import { FooterCharityLink } from "./FooterCharityLink";

export function Footer({ lang }: { lang: Locale }) {
  const t = common[lang],
    f = t.footer,
    l = landing[lang];
  const year = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    timeZone: "Asia/Riyadh",
  }).format(new Date());
  const columns = [
    {
      title: l.shop,
      shop: true,
      links: [
        { href: url(lang, "products/"), label: t.nav.products },
        { href: url(lang, "stores/"), label: t.nav.stores },
        { href: url(lang, "orders/"), label: store[lang].orders },
        { href: url(lang, "track/"), label: ordersCopy[lang].track.title },
        { href: url(lang, "account/"), label: customer[lang].account },
      ],
    },
    {
      title: l.help,
      links: [
        { href: url(lang, "faq/"), label: t.nav.faq },
        { href: url(lang, "contact/"), label: f.contact },
        { href: url(lang, "privacy/"), label: f.privacy },
        { href: url(lang, "terms/"), label: f.terms },
      ],
    },
    {
      title: f.company,
      links: [
        { href: url(lang, "about/"), label: t.nav.about },
        { href: url(lang, "partners/"), label: t.joinVendor },
        { href: url(lang, "delete-account/"), label: f.deleteAccount },
      ],
    },
  ];
  return (
    <footer className="site-footer inverse">
      <div className="wrap pb-s24 pt-s56">
        <div className="grid gap-s40 lg:grid-cols-footer lg:gap-s64">
          <div>
            <Logo aria-label={t.siteName} role="img" width={88} height={87} className="h-s88 w-auto" />
            <p className="mt-s20 max-w-sm text-web-lg text-white/90"><CitiesText lang={lang} text={l.footerSay} /></p>
            <ul className="mt-s16">
              <li>
                <Link className="footer-link gap-s10" href={`mailto:${CONTACT_EMAIL}`}>
                  <EnvelopeSimpleIcon aria-hidden size={22} className="text-gold-bright" />
                  <bdi dir="ltr">{CONTACT_EMAIL}</bdi>
                </Link>
              </li>
              <SupportContacts lang={lang} variant="footer" />
              <li className="flex min-h-touch items-center gap-s10 text-white/85">
                <MapPinIcon aria-hidden size={22} className="shrink-0 text-gold-bright" />
                <CitiesText lang={lang} text={f.coverage} />
              </li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-x-s16 gap-y-s32 sm:grid-cols-3">
            {columns.map((c) => (
              <nav key={c.title} aria-label={c.title} className="min-w-0 max-sm:last:col-span-2">
                <h2 className="text-web-lg text-gold-bright">{c.title}</h2>
                <ul className={`mt-s8 ${c.title === f.company ? "max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-s16" : ""}`}>
                  {c.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="footer-link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  {"shop" in c && c.shop && <FooterCharityLink lang={lang} />}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-s40 flex flex-wrap items-center gap-s20 border-t border-white/15 pt-s24">
          <StoreBadges lang={lang} compact />
          <div className="text-web-sm">
            <LanguageLink lang={lang} />
          </div>
        </div>
      </div>
      <div className="footer-ground">
        <Palm aria-hidden className="palm palm-tall" />
        <Palm aria-hidden className="palm palm-small" />
        <Dunes ridge="foot" />
        <p className="wrap relative pb-s8 text-web-sm max-md:pe-s72 md:text-center font-medium text-primary-night">
          © {year} {t.siteName}. {f.rights}.<span className="max-md:hidden"> {f.country}</span>
        </p>
      </div>
      <BackToTop label={l.top} />
    </footer>
  );
}
