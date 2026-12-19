"use client";
import { usePublicList } from "./catalog/usePublicList";
import { ProductImage } from "./catalog/ProductImage";
import { Link } from "@jazlah/ui";
import { text, type Vendors } from "@/catalog";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
export function PartnerStores({ lang }: { lang: Locale }) {
  const data = usePublicList<Vendors>("/vendors/?limit=50");
  if (!data?.items.length) return null;
  return (
    <section className="col-span-full grid grid-cols-subgrid content-start">
      <h2 className="display col-span-full flex min-h-s56 items-center text-web-3xl">
        {store[lang].partners}
      </h2>
      <div className="mt-s16 col-span-full grid grid-cols-subgrid gap-y-s16">
        {data.items.map((v) => (
          <Link
            key={v.id}
            className="block min-w-0 overflow-hidden rounded-card border border-border bg-white font-medium hover:border-primary"
            href={url(lang, "products/") + "?vendor=" + v.id}
          >
            <span className="block aspect-landscape overflow-hidden rounded-image">
              <ProductImage
                src={v.coverUrl || v.logoUrl || "/images/butcher-block.jpg"}
                alt=""
              />
            </span>
            <span className="block break-words p-s12">
              {text(v.name, lang)}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
