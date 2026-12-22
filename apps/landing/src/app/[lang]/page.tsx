import Image from "next/image";
import { Link } from "@jazlah/ui";
import { url } from "@/site";
import { store } from "@/content/store";
import { CategoriesNav } from "@/components/Header";
import { StoreLink } from "@/components/PartnerStores";
import { PartnerStores } from "@/components/PartnerStores";
import { Forward } from "@/components/SectionHeader";
import { home } from "@/content/home";
import { langOf, jsonLd, pageMetadata, type LangParams } from "@/seo";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

import { landing } from "@/content/landing";
import { Faq, HowItWorks, TrustBar, WhyJazla } from "@/components/home/Sections";
import { AppDownload } from "@/components/home/AppDownload";
import { FeaturedProducts } from "@/components/catalog/FeaturedProducts";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "",
    home[lang].meta.title,
    home[lang].meta.description,
  );
}

export default async function HomePage({ params }: LangParams) {
  const lang = await langOf(params);
  const t = home[lang],
    copy = store[lang],
    extra = landing[lang];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd(lang, t.meta.description)),
        }}
      />
      <Header lang={lang} path="" />
      <main id="main">
        <section className="inverse relative overflow-hidden bg-primary text-white">
          <div className="hero-media relative aspect-video w-full overflow-hidden md:absolute md:inset-y-0 md:end-0 md:aspect-auto md:h-full md:w-1/2">
            <Image
              className="object-cover"
              src="/images/steaks-dark.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
            />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-primary/60 to-transparent md:bg-gradient-to-l md:from-transparent md:via-transparent md:to-primary rtl:md:bg-gradient-to-r" />
          </div>
          <div className="wrap relative">
            <div className="py-s32 md:w-1/2 md:py-s64 md:pe-s32 lg:py-s96 lg:pe-s64">
              <p className="rise eyebrow text-white/80">{extra.heroEyebrow}</p>
              <h1 style={{ "--i": 1 } as object} className="rise display text-hero">{copy.headline}</h1>
              <p style={{ "--i": 2 } as object} className="rise mb-s24 mt-s16 max-w-md text-white/90 md:text-web-lg">
                {copy.lead}
              </p>
              <div style={{ "--i": 3 } as object} className="rise flex flex-wrap items-center gap-x-s16 gap-y-s8 text-web-sm lg:text-web-base">
                <Link className="action-inverse px-s24" href={url(lang, "products/")}>
                  {copy.shop}
                  <Forward />
                </Link>
                <StoreLink lang={lang} hero />
              </div>
            </div>
          </div>
        </section>
        <TrustBar lang={lang} />
        <div data-reveal>
          <CategoriesNav lang={lang} mode="tiles" />
        </div>
        <FeaturedProducts lang={lang} />
        <HowItWorks lang={lang} />
        <div data-reveal>
          <PartnerStores lang={lang} />
        </div>
        <WhyJazla lang={lang} />
        <AppDownload lang={lang} />
        <Faq lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
