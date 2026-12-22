import { CategoriesNav } from "@/components/Header";
import { PartnerStores } from "@/components/PartnerStores";
import { home } from "@/content/home";
import { langOf, jsonLd, pageMetadata, type LangParams } from "@/seo";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

import { HeroSlider } from "@/components/home/HeroSlider";
import { Stories } from "@/components/home/Stories";
import { PromoTiles } from "@/components/home/PromoTiles";
import { QuickPick } from "@/components/home/QuickPick";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Faq } from "@/components/home/Faq";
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
  const t = home[lang];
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
        <HeroSlider lang={lang} />
        <Stories lang={lang} />
        <div data-reveal>
          <CategoriesNav lang={lang} mode="tiles" />
        </div>
        <FeaturedProducts lang={lang} />
        <PromoTiles lang={lang} />
        <QuickPick lang={lang} />
        <div data-reveal>
          <PartnerStores lang={lang} />
        </div>
        <HowItWorks lang={lang} />
        <AppDownload lang={lang} />
        <Faq lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
