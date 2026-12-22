import Image from "next/image";
import { Link } from "@jazlah/ui";
import { BasketIcon, PackageIcon, TruckIcon } from "@jazlah/icons";
import { url } from "@/site";
import { store } from "@/content/store";
import { common } from "@/content/common";
import { CategoriesNav } from "@/components/Header";
import { StoreLink } from "@/components/PartnerStores";
import { PartnerStores } from "@/components/PartnerStores";
import { Forward, SectionHeader } from "@/components/SectionHeader";
import { home } from "@/content/home";
import { langOf, jsonLd, pageMetadata, type LangParams } from "@/seo";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StoreLogo } from "@jazlah/icons";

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
    shared = common[lang];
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
        <section className="inverse relative bg-primary text-white">
          <Image
            className="aspect-video w-full object-cover md:absolute md:end-0 md:inset-y-0 md:h-full md:w-1/2"
            src="/images/steaks-dark.jpg"
            alt=""
            width={1200}
            height={675}
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
          />
          <div className="wrap">
            <div className="py-s24 md:w-1/2 md:py-s48 md:pe-s32 lg:py-s64 lg:pe-s64">
              <h1 className="display text-hero">{copy.headline}</h1>
              <p className="mb-s20 mt-s12 max-w-md md:text-web-lg">
                {copy.lead}
              </p>
              <div className="flex flex-wrap items-center gap-x-s16 gap-y-s8 text-web-sm lg:text-web-base">
                <Link className="action-inverse" href={url(lang, "products/")}>
                  {copy.shop}
                  <Forward />
                </Link>
                <StoreLink lang={lang} hero />
              </div>
            </div>
          </div>
        </section>
        <CategoriesNav lang={lang} mode="tiles" />
        <FeaturedProducts lang={lang} />
        <PartnerStores lang={lang} />
        <section className="wrap py-section">
          <SectionHeader title={shared.nav.how} />
          <ol className="grid gap-s24 md:grid-cols-3">
            {[PackageIcon, TruckIcon, BasketIcon].map((Icon, i) => (
              <li
                className="flex gap-s16 border-border md:block md:border-s md:ps-s24 md:first:border-0 md:first:ps-0"
                key={i}
              >
                <span className="mb-s12 flex flex-col items-center gap-s8 font-bold text-primary md:flex-row">
                  <Icon size={26} aria-hidden />0{i + 1}
                </span>
                <div>
                  <h3 className="mb-s6 text-web-xl">{copy.steps[i]}</h3>
                  <p className="text-ink-2">{copy.instructions[i]}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section
          id="download"
          className="inverse overflow-hidden bg-primary text-white"
        >
          <div className="wrap flex flex-col items-center justify-evenly gap-s24 pt-s32 text-center md:flex-row md:pt-s40 md:text-start">
            <div className="max-w-md md:pb-s40">
              <h2 className="section-title">{copy.phone}</h2>
              <p className="mb-s20 mt-s12">{copy.mobile}</p>
              <Link className="action-inverse" href={url(lang, "products/")}>
                {copy.shop}
                <Forward />
              </Link>
            </div>
            <div
              aria-hidden="true"
              className="-mb-s64 w-device shrink-0 rotate-6 overflow-hidden rounded-device border-8 border-ink bg-white text-start shadow-device"
            >
              <div className="mx-auto mt-s8 h-s10 w-s64 rounded-full bg-ink" />
              <StoreLogo className="mx-auto my-s8 h-s36 w-auto" />
              <Image
                src="/images/steaks-dark.jpg"
                className="aspect-video w-full object-cover"
                alt=""
                width={600}
                height={338}
                sizes="320px"
              />
              <div className="bg-primary p-s16">
                <p className="text-web-xl font-bold leading-heading">
                  {copy.headline}
                </p>
                <p className="mt-s8 text-web-sm">{copy.lead}</p>
              </div>
              <div className="h-s80 bg-white p-s12 font-bold text-ink">
                {copy.categories}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer lang={lang} />
    </>
  );
}
