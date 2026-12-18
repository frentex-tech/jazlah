'use client';
import { Link } from '@jazlah/ui';

import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { sar } from "@jazlah/ui/format";
import { text, type Card } from '@/catalog';
import { ProductImage } from './ProductImage';

// One product in a grid: the photo under the site's arch, the name, the lowest price. The whole card is the link.
export function ProductCard({ lang, product, heading: Heading = "h3" }: { heading?: "h2"|"h3"; lang: Locale; product: Card }) {
  const t = products[lang];
  const name = text(product.name, lang);
  return (
    <Link href={`${url(lang, 'products/item/')}?id=${product.id}`} className="group block">
      <div className="arch-sm relative aspect-portrait bg-sand">
        <ProductImage src={product.coverUrl} alt={name} className={`motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-zoom ${product.isAvailable ? '' : 'opacity-50 grayscale'}`} />
        {!product.isAvailable && (
          <span className="absolute bottom-s12 start-s12 rounded-pill bg-paper px-s12 py-s4 text-web-xs font-medium text-ink">{t.unavailable}</span>
        )}
      </div>
      <Heading className="mt-s16 line-clamp-2 font-medium leading-snug text-ink group-hover:text-ember">{name}</Heading>
      {product.minPriceHalalas !== null && (
        <p className="mt-s6 flex flex-wrap items-baseline gap-x-s8 text-web-sm text-ink-2">
          {t.from}
          <span className="display text-web-xl text-brand">{sar(product.minPriceHalalas, lang)}</span>
        </p>
      )}
    </Link>
  );
}

/** The grid every list of cards uses, and its loading placeholders. */
export const GRID = 'grid grid-cols-2 gap-x-s16 gap-y-s40 sm:gap-x-s24 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-s32 lg:gap-y-s56';

export function CardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="arch-sm aspect-portrait bg-sand" />
      <div className="mt-s16 h-s16 w-4/5 rounded-sm bg-sand" />
      <div className="mt-s12 h-s16 w-2/5 rounded-sm bg-sand" />
    </li>
  ));
}
