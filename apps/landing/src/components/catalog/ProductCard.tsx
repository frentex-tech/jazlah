"use client";
import { BasketIcon, StarIcon } from "@jazlah/icons";
import { formatNumber } from "@jazlah/ui/format";
import { landing } from "@/content/landing";
import { Badge, Link, PriceTag } from "@jazlah/ui";
import { url, type Locale } from "@/site";
import { products } from "@/content/products";
import { text, type Card } from "@/catalog";
import { ProductImage } from "./ProductImage";

// One product in a grid: the photo in a fixed frame, the name, vendor, real rating when there is one, and lowest price.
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
      className="product-link group flex h-full min-w-0 flex-col rounded-banner border border-border bg-white p-s8 motion-safe:transition-shadow motion-safe:duration-base hover:shadow-pop"
    >
      <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-card bg-surface-muted">
        <ProductImage
          src={product.coverUrl}
          alt=""
          className={`motion-safe:transition-transform motion-safe:duration-reveal motion-safe:group-hover:scale-zoom ${product.isAvailable ? "" : "opacity-50 grayscale"}`}
        />
        {!product.isAvailable && (
          <div className="absolute start-s8 top-s8">
            <Badge>{t.unavailable}</Badge>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-s4 pt-s12">
        <Heading className="line-clamp-2 text-web-base font-bold leading-snug group-hover:text-primary">
          <bdi>{name}</bdi>
        </Heading>
        {vendor && <bdi className="mt-s4 truncate text-web-sm text-ink-2">{vendor}</bdi>}
        {!!product.ratingAvg && (
          <p className="mt-s6 flex items-center gap-s4 text-web-sm">
            <StarIcon aria-hidden size={16} weight="fill" className="text-gold-bright" />
            <span className="sr-only">{landing[lang].rating}</span>
            <span className="font-semibold">{product.ratingAvg.toFixed(1)}</span>
            {!!product.ratingCount && <span className="text-ink-2">({formatNumber(product.ratingCount)})</span>}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-s8 pt-s12">
          {price !== null && (
            <p className="grid min-w-0 text-web-xs text-ink-2">
              <span>{t.from}</span>
              <span className="text-web-sm font-bold text-primary md:text-web-base">
                <PriceTag halalas={price} lang={lang} />
              </span>
            </p>
          )}
          <span
            aria-hidden
            className="ms-auto grid size-s36 shrink-0 place-items-center rounded-full bg-primary text-white motion-safe:transition-colors motion-safe:duration-base group-hover:bg-primary-deep"
          >
            <BasketIcon size={18} />
          </span>
        </div>
      </div>
    </Link>
  );
}
export const GRID = "collection";
export function CardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} aria-hidden="true" className="overflow-hidden rounded-banner border border-border bg-white p-s8 pb-s20 motion-safe:animate-pulse">
      <div className="aspect-square rounded-card bg-surface-muted" />
      <div className="mx-s4 mt-s16 h-s16 w-4/5 rounded-control bg-surface-muted" />
      <div className="mx-s4 mt-s12 h-s16 w-2/5 rounded-control bg-surface-muted" />
    </li>
  ));
}
