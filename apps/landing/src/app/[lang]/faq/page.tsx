import { Link } from "@jazlah/ui";
import { FaqList } from "@/components/home/Faq";
import { PageBanner } from "@/components/PageBanner";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { common } from "@/content/common";
import { landing } from "@/content/landing";
import { faq } from "@/content/faq";
import { langOf, pageMetadata, type LangParams } from "@/seo";
import { CONTACT_EMAIL } from "@/site";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(lang, "faq/", common[lang].nav.faq, faq[lang].lead);
}
export default async function FaqPage({ params }: LangParams) {
  const lang = await langOf(params),
    t = faq[lang];
  return (
    <>
      <Header lang={lang} path="faq/" />
      <main id="main">
        <PageBanner lang={lang} title={common[lang].nav.faq} lead={t.lead} />
        <div className="wrap grid gap-s48 py-section">
          {t.groups.map((group) => (
            <section key={group.title} aria-label={group.title} className="grid gap-s16 lg:grid-cols-story lg:gap-s64">
              <h2 className="display text-web-2xl text-ink md:text-web-3xl">{group.title}</h2>
              <FaqList items={group.items} />
            </section>
          ))}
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
