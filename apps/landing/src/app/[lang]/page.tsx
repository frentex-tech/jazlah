import { fetchCities } from "@/catalog-server";
import { withCities } from "@/cities";
import { CategoriesNav } from "@/components/Header";
import { PartnerStores } from "@/components/PartnerStores";
import { home } from "@/content/home";
import { langOf, jsonLd, pageMetadata, type LangParams } from "@/seo";
import { JsonLd } from "@/components/JsonLd";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

import { HeroSlider } from "@/components/home/HeroSlider";
import { Stories } from "@/components/home/Stories";
import { CuttingSection } from "@/components/home/CuttingSection";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Faq } from "@/components/home/Faq";
import { AppDownload } from "@/components/home/AppDownload";
import { CharityBanner } from "@/features/charity";
import { PopupHost } from "@/features/popups";
import { FeaturedProducts } from "@/components/catalog/FeaturedProducts";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  const cities = await fetchCities();
  const { title, description } = home[lang].meta;
  return pageMetadata(lang, "", withCities(title, cities, lang), withCities(description, cities, lang));
}

export default async function HomePage({ params }: LangParams) {
  const lang = await langOf(params);
  const cities = await fetchCities();
  return (
    <>
      <JsonLd data={jsonLd(lang, withCities(home[lang].meta.description, cities, lang), cities)} />
      <Header lang={lang} path="" />
      <main id="main">
        <HeroSlider lang={lang} />
        <Stories lang={lang} />
        <CategoriesNav lang={lang} mode="tiles" />
        <FeaturedProducts lang={lang} />
        <CuttingSection lang={lang} />
        <PartnerStores lang={lang} />
        <CharityBanner lang={lang} />
        <HowItWorks lang={lang} />
        <Faq lang={lang} />
        <AppDownload lang={lang} />
      </main>
      <Footer lang={lang} />
      <PopupHost lang={lang} />
    </>
  );
}
