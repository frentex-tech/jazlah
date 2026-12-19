'use client';
import { Badge, Link, PriceTag } from '@jazlah/ui';
import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { text, type Card } from '@/catalog';
import { ProductImage } from './ProductImage';

// One product in a grid: the photo in a fixed frame, the name, vendor, and lowest price.
export function ProductCard({ lang, product, heading: Heading = 'h3' }: { heading?: 'h2' | 'h3'; lang: Locale; product: Card }) {
  const t = products[lang];
  const name = text(product.name, lang);
  const vendor = text(product.vendor?.name, lang);
  const price = product.minPriceHalalas !== null && product.minPriceHalalas > 0 ? product.minPriceHalalas : null;

  return (
    <Link href={`${url(lang, 'products/item/')}?id=${product.id}`} className="group block">
      <div className="overflow-hidden rounded-image relative aspect-landscape bg-surface-muted">
        <ProductImage
          src={product.coverUrl}
          alt={name}
          className={`motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-zoom ${product.isAvailable ? '' : 'opacity-50 grayscale'}`}
        />
        {!product.isAvailable && (
          <div className="absolute bottom-s12 start-s12">
            <Badge>{t.unavailable}</Badge>
          </div>
        )}
      </div>
      <Heading className="mt-s16 line-clamp-2 font-medium leading-snug text-ink group-hover:text-primary">{name}</Heading>
      {vendor && <p className="mt-s4 line-clamp-1 text-web-xs text-ink-2">{vendor}</p>}
      {price !== null && (
        <p className="mt-s6 flex flex-wrap items-baseline gap-x-s8 text-web-sm text-ink-2">
          <span>{t.from}</span>
          <span className="display text-web-xl text-ink">
            <PriceTag halalas={price} lang={lang} />
          </span>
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
      <div className="overflow-hidden rounded-image aspect-landscape bg-surface-muted" />
      <div className="mt-s16 h-s16 w-4/5 rounded-control bg-surface-muted" />
      <div className="mt-s12 h-s16 w-2/5 rounded-control bg-surface-muted" />
    </li>
  ));
}
