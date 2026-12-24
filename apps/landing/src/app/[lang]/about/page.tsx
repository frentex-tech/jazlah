import Image from "next/image";
import { Link } from "@jazlah/ui";
import { fetchDashboardText } from "@/catalog-server";
import { CitiesText } from "@/components/Cities";
import { Markdown } from "@/components/Markdown";
import { PageBanner } from "@/components/PageBanner";
import { PartnerStores } from "@/components/PartnerStores";
import { Forward } from "@/components/SectionHeader";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { common } from "@/content/common";
import { home } from "@/content/home";
import { store } from "@/content/store";
import { formatRiyadhDate } from "@/features/shared/display";
import { langOf, pageMetadata, type LangParams } from "@/seo";
import { url } from "@/site";

export const revalidate = 300;

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params),
    t = common[lang];
  return pageMetadata(lang, "about/", t.nav.about, t.footer.about);
}
export default async function About({ params }: LangParams) {
  const lang = await langOf(params),
    t = common[lang],
    a = home[lang].about;
  const written = await fetchDashboardText("about", lang);
  const [first, ...rest] = a.body;

  return (
    <>
      <Header lang={lang} path="about/" />
      <main id="main">
        <PageBanner lang={lang} title={t.nav.about} lead={<CitiesText lang={lang} text={t.footer.coverage} />} image="/images/herd.webp" />
        {written ? (
          <div className="wrap pb-s48 pt-s24">
            <p className="max-w-article text-web-sm text-ink-2 md:ms-s64">
              {t.updated}: <time dateTime={written.updatedAt}>{formatRiyadhDate(lang, written.updatedAt, "long")}</time>
            </p>
            <Markdown className="md:ms-s64">{written.markdown}</Markdown>
          </div>
        ) : (
          <section className="wrap grid items-center gap-s32 py-section lg:grid-cols-2 lg:gap-s80">
            <div data-reveal="scale" className="relative aspect-landscape overflow-hidden rounded-banner lg:aspect-portrait">
              <Image src="/images/butcher-block.jpg" alt={a.imageAlt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
            <div data-reveal>
              <p className="display text-web-2xl leading-heading text-primary-deep md:text-web-4xl">{a.lead}</p>
              <p className="mt-s24 max-w-s62ch text-web-lg text-ink-2">{first}</p>
              {rest.map((p) => (
                <p key={p} className="mt-s16 max-w-s62ch text-web-lg text-ink-2">
                  {p}
                </p>
              ))}
              <Link className="action-primary mt-s28" href={url(lang, "products/") + "?category=all"}>
                {store[lang].start}
                <Forward />
              </Link>
            </div>
          </section>
        )}
        <PartnerStores lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
