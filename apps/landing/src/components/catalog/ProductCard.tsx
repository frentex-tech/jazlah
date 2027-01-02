"use client";
import { StarIcon } from "@jazlah/icons";
import { formatNumber, weight } from "@jazlah/ui/format";
import { landing } from "@/content/landing";
import { Badge, Link, PriceTag } from "@jazlah/ui";
import { url, type Locale } from "@/site";
import { products } from "@/content/products";
import { cookingCopy } from "@/content/cooking";
import { formatDay } from "@/features/checkout/helpers";
import { text, type Card } from "@/catalog";
import { productPath } from "@/links";
import { ProductImage } from "./ProductImage";

// One product in a grid: the photo in a fixed frame, the name, vendor, real rating when there is one, and lowest price.
export function ProductCard({
  lang,
  product,
  heading: Heading = "h3",
  inStore = false,
}: {
  heading?: "h2" | "h3";
  lang: Locale;
  product: Card;
  /** On the store's own page its name is not repeated on every card. */
  inStore?: boolean;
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
      href={url(lang, productPath(product))}
      className="product-link lift group flex h-full min-w-0 flex-col overflow-hidden rounded-card border border-border bg-white"
    >
      <div className="zoom-media relative aspect-square w-full shrink-0 bg-surface-muted">
        <ProductImage
          src={product.coverUrl}
          alt=""
          className={product.isAvailable ? "" : "opacity-50 grayscale"}
        />
        {!product.isAvailable && (
          <div className="absolute start-s8 top-s8">
            <Badge>{t.unavailable}</Badge>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-s12 md:p-s16">
        {vendor && !inStore && <bdi className="truncate text-web-sm text-ink-2">{vendor}</bdi>}
        <Heading className="mt-s4 line-clamp-2 pb-s8 text-web-lg leading-heading md:text-web-xl">
          <bdi>{name}</bdi>
        </Heading>
        {product.orderType === "cooked" && (product.servesPeople != null || product.cookReadyDate != null) && (
          <div className="mb-s6 flex flex-wrap gap-x-s10 gap-y-s4 text-web-xs text-ink-2">
            {product.servesPeople != null && (
              <span>{cookingCopy[lang].serves(product.servesPeople)}</span>
            )}
            {product.cookReadyDate != null && (
              <span>{cookingCopy[lang].earliestDelivery(formatDay(lang, product.cookReadyDate))}</span>
            )}
          </div>
        )}
        {!!product.ratingAvg && (
          <p className="mt-s6 flex items-center gap-s4 text-web-sm">
            <StarIcon aria-hidden size={16} weight="fill" className="text-gold-bright" />
            <span className="sr-only">{landing[lang].rating}</span>
            <span className="font-semibold">{product.ratingAvg.toFixed(1)}</span>
            {!!product.ratingCount && <span className="text-ink-2">({formatNumber(product.ratingCount)})</span>}
          </p>
        )}
        {/* No count at all means ratings are switched off. */}
        {!product.ratingAvg && product.ratingCount === 0 && (
          <p className="mt-s6 flex items-center gap-s4 text-web-sm text-ink-2">
            <StarIcon aria-hidden size={16} />
            {landing[lang].noRating}
          </p>
        )}
        <div className="mt-auto pt-s12">
          {price !== null && (
            <p className="flex flex-wrap items-baseline gap-x-s6 text-web-sm text-ink-2">
              <span>{t.from}</span>
              <span className="text-web-lg font-bold text-primary md:text-web-xl">
                <PriceTag halalas={price} lang={lang} />
              </span>
              {/* What the price buys. A dish says how many it serves instead. */}
              {!!product.minPriceWeightGrams && product.orderType !== "cooked" && (
                <span className="w-full" data-testid="card-weight">{weight(product.minPriceWeightGrams, t)} {t.approx}</span>
              )}
            </p>
          )}
          <span
            aria-hidden
            className={"mt-s12 w-full px-s8 text-web-sm md:text-web-base " + (product.isAvailable ? "action-primary" : "action bg-surface-muted text-ink-2")}
          >
            {product.isAvailable ? landing[lang].orderNow : t.unavailable}
          </span>
        </div>
      </div>
    </Link>
  );
}
export const GRID = "collection";
export function CardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} aria-hidden="true" className="overflow-hidden rounded-card border border-border bg-white pb-s64 motion-safe:animate-pulse">
      <div className="aspect-square bg-surface-muted" />
      <div className="mx-s4 mt-s16 h-s16 w-4/5 rounded-control bg-surface-muted" />
      <div className="mx-s4 mt-s12 h-s16 w-2/5 rounded-control bg-surface-muted" />
    </li>
  ));
}
