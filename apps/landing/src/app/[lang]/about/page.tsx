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
import { about } from "@/content/about";
import { common } from "@/content/common";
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
    a = about[lang];
  const written = await fetchDashboardText("about", lang);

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
          <>
            <section className="wrap grid items-center gap-s32 pb-s40 pt-section lg:grid-cols-story lg:gap-s64">
              <div>
                <h2 className="section-title">{a.title}</h2>
                <p className="mt-s16 max-w-s52ch text-web-lg text-ink-2">{a.text}</p>
                <Link className="action-primary mt-s24" href={url(lang, "products/")}>
                  {a.start}
                  <Forward />
                </Link>
              </div>
              <ul className="about-animals">
                {a.animals.map((animal) => (
                  <li key={animal.image}>
                    <Image src={`/images/about/${animal.image}.webp`} alt="" width={800} height={800} className="w-full rounded-card" />
                    <p className="mt-s12 text-center font-bold md:text-web-lg">{animal.name}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section className="wrap py-s40" aria-labelledby="promise-title">
              <div className="about-promise inverse">
                <div className="relative min-h-s256">
                  <Image src="/images/prep.webp" alt={a.promiseAlt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
                </div>
                <div className="p-s24 md:p-s48">
                  <h2 id="promise-title" className="text-web-3xl leading-heading">
                    {a.promiseTitle}
                  </h2>
                  <dl className="mt-s20 divide-y divide-white/20">
                    {a.promises.map((promise) => (
                      <div key={promise.title} className="py-s16 last:pb-0">
                        <dt className="display text-web-xl text-gold-bright">{promise.title}</dt>
                        <dd className="mt-s4 text-white/90">{promise.text}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </section>
          </>
        )}
        <PartnerStores lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
