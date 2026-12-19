import { Link } from "@jazlah/ui";
import { BasketIcon, PackageIcon, TruckIcon } from "@jazlah/icons";
import { url } from "@/site";
import { store } from "@/content/store";
import { common } from "@/content/common";
import { CategoriesNav } from "@/components/Header";
import { DeliveryLocation } from "@/features/customer/DeliveryLocation";
import { PartnerStores } from "@/components/PartnerStores";
import { BUTTON } from "@/components/catalog/StatePanel";
import { home } from "@/content/home";
import { langOf, jsonLd, pageMetadata, type LangParams } from "@/seo";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StoreButtons } from "@/components/StoreButtons";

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
        <div className="wrap">
          <section className="grid items-center gap-s24 pt-s16 md:grid-cols-2 md:gap-s48 md:pt-s32">
            <img
              className="aspect-landscape w-full rounded-image object-cover md:order-last"
              src="/images/steaks-dark.jpg"
              alt=""
              fetchPriority="high"
            />
            <div>
              <h1 className="display text-hero text-ink">{copy.headline}</h1>
              <p className="my-s16 text-web-lg text-ink-2">{copy.lead}</p>
              <div className="flex flex-wrap items-center gap-s16">
                <Link className={BUTTON} href={url(lang, "products/")}>
                  {copy.shop}
                </Link>
                <DeliveryLocation lang={lang} />
              </div>
            </div>
          </section>
          <section className="mt-s48">
            <h2 className="display mb-s20 text-web-3xl">{copy.categories}</h2>
            <CategoriesNav lang={lang} tiles />
          </section>
        </div>
        <div className="wrap">
          <div className="home-lists mt-s32 grid grid-cols-2 gap-x-s16 gap-y-s32 lg:grid-cols-4">
            <FeaturedProducts lang={lang} />
            <PartnerStores lang={lang} />
          </div>
          <section className="my-s48">
            <h2 className="display mb-s20 text-web-3xl">{shared.nav.how}</h2>
            <ol className="grid gap-s16 md:grid-cols-3">
              {[BasketIcon, PackageIcon, TruckIcon].map((Icon, i) => (
                <li
                  key={i}
                  className="flex items-center gap-s12 border-t border-border py-s16 font-medium"
                >
                  <Icon size={28} aria-hidden className="text-primary" />
                  {copy.steps[i]}
                </li>
              ))}
            </ol>
          </section>
        </div>
        <section id="download" className="bg-surface-muted">
          <div className="wrap flex flex-wrap items-center justify-between gap-s16 py-s20">
            <h2 className="text-web-xl">{shared.download}</h2>
            <StoreButtons lang={lang} />
          </div>
        </section>
      </main>
      <Footer lang={lang} />
    </>
  );
}
