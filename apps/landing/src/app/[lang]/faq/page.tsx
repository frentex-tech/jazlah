import { Link } from "@jazlah/ui";
import { withCities } from "@/cities";
import { fetchCities, fetchDashboardText } from "@/catalog-server";
import { FaqList } from "@/components/home/Faq";
import { Markdown } from "@/components/Markdown";
import { PageBanner } from "@/components/PageBanner";
import { JsonLd } from "@/components/JsonLd";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { common } from "@/content/common";
import { landing } from "@/content/landing";
import { faq } from "@/content/faq";
import { formatRiyadhDate } from "@/features/shared/display";
import { extractFaqItemsFromMarkdown, faqJsonLd, langOf, pageMetadata, type LangParams } from "@/seo";
import { CONTACT_EMAIL } from "@/site";

export const revalidate = 300;

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(lang, "faq/", common[lang].nav.faq, faq[lang].lead);
}
export default async function FaqPage({ params }: LangParams) {
  const lang = await langOf(params),
    t = faq[lang],
    ct = common[lang];
  const [written, cities] = await Promise.all([fetchDashboardText("faq", lang), fetchCities()]);

  const ldItems =
    written
      ? extractFaqItemsFromMarkdown(written.markdown)
      : t.groups.flatMap((g) => g.items.map(({ q, a }) => ({ q, a: withCities(a, cities, lang) })));
  const ld = ldItems.length > 0 ? faqJsonLd(ldItems) : null;

  return (
    <>
      {ld && (
        <JsonLd data={ld} />
      )}
      <Header lang={lang} path="faq/" />
      <main id="main">
        <PageBanner lang={lang} title={ct.nav.faq} lead={t.lead} />
        <div className="wrap grid gap-s48 py-section">
          {written ? (
            <div>
              <p className="max-w-article text-web-sm text-ink-2 md:ms-s64">
                {ct.updated}: <time dateTime={written.updatedAt}>{formatRiyadhDate(lang, written.updatedAt, "long")}</time>
              </p>
              <Markdown className="md:ms-s64">{written.markdown}</Markdown>
            </div>
          ) : (
            t.groups.map((group) => (
              <section key={group.title} aria-label={group.title} className="grid gap-s16 lg:grid-cols-story lg:gap-s64">
                <h2 className="display text-web-2xl text-ink md:text-web-3xl">{group.title}</h2>
                <FaqList lang={lang} items={group.items} />
              </section>
            ))
          )}
          <p className="flex flex-wrap items-center justify-between gap-s16 rounded-card bg-gold-soft p-s24 text-web-lg font-bold">
            {landing[lang].faqMore}
            <Link className="action-primary" href={`mailto:${CONTACT_EMAIL}`}>
              <bdi dir="ltr">{CONTACT_EMAIL}</bdi>
            </Link>
          </p>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
