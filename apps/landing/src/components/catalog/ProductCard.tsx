"use client";
import { Forward } from "../SectionHeader";
import { store } from "@/content/store";
import { StorefrontIcon } from "@jazlah/icons";
import { Badge, Link, PriceTag } from "@jazlah/ui";
import { url, type Locale } from "@/site";
import { products } from "@/content/products";
import { text, type Card } from "@/catalog";
import { ProductImage } from "./ProductImage";

// One product in a grid: the photo in a fixed frame, the name, vendor, and lowest price.
export function ProductCard({
  lang,
  product,
  heading: Heading = "h3",
}: {
  heading?: "h2" | "h3";
  lang: Locale;
  product: Card;
}) {
  const t = products[lang];
  const name = text(product.name, lang);
  const vendor = text(product.vendor?.name, lang);
  const price =
    product.minPriceHalalas !== null && product.minPriceHalalas > 0
      ? product.minPriceHalalas
      : null;

  return (
    <Link
      href={`${url(lang, "products/item/")}?id=${product.id}`}
      className="product-link group flex h-full min-w-0 flex-col overflow-hidden rounded-card border border-border bg-white hover:border-primary"
    >
      <div className="overflow-hidden relative aspect-tile w-full shrink-0 bg-surface-muted">
        <ProductImage
          src={product.coverUrl}
          alt=""
          className={`motion-safe:transition-transform motion-safe:duration-control motion-safe:group-hover:scale-zoom ${product.isAvailable ? "" : "opacity-50 grayscale"}`}
        />
        {!product.isAvailable && (
          <div className="absolute bottom-s12 start-s12">
            <Badge>{t.unavailable}</Badge>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-s6 p-s10 md:p-s16">
        {vendor && (
          <p className="flex items-center gap-s4 text-web-sm text-ink-2">
            <StorefrontIcon aria-hidden size={18} className="shrink-0" />
            <bdi>{vendor}</bdi>
          </p>
        )}
        <Heading className="text-web-base leading-snug group-hover:text-primary md:text-web-xl">
          <bdi>{name}</bdi>
        </Heading>
        <div className="mt-auto pt-s8">
          {price !== null && (
            <p className="mb-s12 flex flex-wrap items-baseline gap-x-s6 text-web-sm text-ink-2">
              <span>{t.from}</span>
              <span className="text-web-base font-bold text-primary md:text-web-lg">
                <PriceTag halalas={price} lang={lang} />
              </span>
            </p>
          )}
          <span className="action-primary w-full gap-s4 px-s4 text-web-sm md:gap-s8 md:px-s12">
            {product.isAvailable ? store[lang].options : store[lang].details}
            <Forward />
          </span>
        </div>
      </div>
    </Link>
  );
}
export const GRID = "collection";
export function CardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="overflow-hidden rounded-image aspect-tile bg-surface-muted" />
      <div className="mt-s16 h-s16 w-4/5 rounded-control bg-surface-muted" />
      <div className="mt-s12 h-s16 w-2/5 rounded-control bg-surface-muted" />
    </li>
  ));
}
