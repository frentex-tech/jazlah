"use client";
import { Forward } from "../SectionHeader";
import { store } from "@/content/store";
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
      href={url(lang, `products/${product.id}/`)}
      className="product-link group flex h-full min-w-0 flex-col"
    >
      <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-card bg-surface-muted">
        <ProductImage
          src={product.coverUrl}
          alt=""
          className={`motion-safe:transition-transform motion-safe:duration-reveal motion-safe:group-hover:scale-zoom ${product.isAvailable ? "" : "opacity-50 grayscale"}`}
        />
        {!product.isAvailable && (
          <div className="absolute bottom-s12 start-s12">
            <Badge>{t.unavailable}</Badge>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col pt-s12">
        <Heading className="text-web-base leading-snug group-hover:text-primary md:text-web-xl">
          <bdi>{name}</bdi>
        </Heading>
        {vendor && <bdi className="mt-s4 text-web-sm text-ink-2">{vendor}</bdi>}
        {price !== null && (
          <p className="mt-s8 flex flex-wrap items-baseline gap-x-s6 text-web-sm text-ink-2">
            <span>{t.from}</span>
            <span className="text-web-base font-bold text-ink md:text-web-lg">
              <PriceTag halalas={price} lang={lang} />
            </span>
          </p>
        )}
        <span className="mt-auto pt-s12">
          <span className="flex min-h-touch items-center justify-between gap-s8 border-t border-border-strong text-web-sm font-bold text-primary">
            {product.isAvailable ? store[lang].options : store[lang].details}
            <Forward />
          </span>
        </span>
      </div>
    </Link>
  );
}
export const GRID = "collection";
export function CardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="overflow-hidden rounded-card aspect-square bg-surface-muted" />
      <div className="mt-s16 h-s16 w-4/5 rounded-control bg-surface-muted" />
      <div className="mt-s12 h-s16 w-2/5 rounded-control bg-surface-muted" />
    </li>
  ));
}
