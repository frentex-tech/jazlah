import { Link } from "@jazlah/ui";
import { fetchPublicPage } from "@/catalog-server";
import { FaqList } from "@/components/home/Faq";
import { Markdown } from "@/components/Markdown";
import { PageBanner } from "@/components/PageBanner";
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
  const cms = await fetchPublicPage("faq");
  const cmsMarkdown =
    cms.status === "ok"
      ? (lang === "ar" ? cms.page.contentAr : cms.page.contentEn).trim()
      : "";

  const ldItems =
    cms.status === "ok" && cmsMarkdown
      ? extractFaqItemsFromMarkdown(cmsMarkdown)
      : t.groups.flatMap((g) => g.items);
  const ld = ldItems.length > 0 ? faqJsonLd(ldItems) : null;

  return (
    <>
      {ld && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      )}
      <Header lang={lang} path="faq/" />
      <main id="main">
        <PageBanner lang={lang} title={ct.nav.faq} lead={t.lead} />
        <div className="wrap grid gap-s48 py-section">
          {cms.status === "ok" && cmsMarkdown ? (
            <div>
              <p className="max-w-article text-web-sm text-ink-2 md:ms-s64">
                {ct.updated}: <time dateTime={cms.page.updatedAt}>{formatRiyadhDate(lang, cms.page.updatedAt)}</time>
              </p>
              <article className="prose-legal md:ms-s64">
                <Markdown>{cmsMarkdown}</Markdown>
              </article>
            </div>
          ) : (
            t.groups.map((group) => (
              <section key={group.title} aria-label={group.title} className="grid gap-s16 lg:grid-cols-story lg:gap-s64">
                <h2 className="display text-web-2xl text-ink md:text-web-3xl">{group.title}</h2>
                <FaqList items={group.items} />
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
