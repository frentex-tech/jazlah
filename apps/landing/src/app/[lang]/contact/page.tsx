import { Link } from "@jazlah/ui";
import { ContactPanel } from "@/components/ContactPanel";
import { CitiesText } from "@/components/Cities";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PageBanner } from "@/components/PageBanner";
import { Forward } from "@/components/SectionHeader";
import { common } from "@/content/common";
import { contact } from "@/content/contact";
import { langOf, pageMetadata, type LangParams } from "@/seo";
import { CONTACT_EMAIL, VENDOR_APPLY_URL, url } from "@/site";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  const t = contact[lang];
  return pageMetadata(lang, "contact/", `${t.title} | ${common[lang].siteName}`, t.description);
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  const t = contact[lang];
  const topics = [
    { ...t.topics.order, href: url(lang, "orders/") },
    { ...t.topics.faq, href: url(lang, "faq/") },
    { ...t.topics.bulk, href: `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.topics.bulk.subject)}` },
    { ...t.topics.join, href: VENDOR_APPLY_URL },
  ];
  return (
    <>
      <Header lang={lang} path="contact/" />
      <main id="main">
        <PageBanner lang={lang} title={t.title} lead={t.intro} short />
        <div className="wrap grid items-start gap-s40 pb-section pt-s32 lg:grid-cols-2 lg:gap-s64">
          <ContactPanel lang={lang} />
          <section aria-labelledby="topics-title">
            <h2 id="topics-title" className="display text-web-3xl text-ink">
              {t.topics.title}
            </h2>
            <ul className="mt-s16 divide-y divide-border-strong border-y border-border-strong">
              {topics.map((topic) => (
                <li key={topic.title}>
                  <Link className="topic-row group" href={topic.href}>
                    <span className="min-w-0">
                      <span className="block text-web-lg font-bold">{topic.title}</span>
                      <span className="mt-s4 block text-ink-2">{topic.text}</span>
                    </span>
                    <span className="step-arrow text-primary">
                      <Forward />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-s20 text-ink-2">
              <CitiesText lang={lang} text={common[lang].footer.coverage} />
            </p>
          </section>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
