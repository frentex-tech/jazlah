'use client';

import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { sar, text, type Card } from '@/catalog';
import { ProductImage } from './ProductImage';

// One product in a grid: the photo under the site's arch, the name, the lowest price. The whole card is the link.
export function ProductCard({ lang, product }: { lang: Locale; product: Card }) {
  const t = products[lang];
  const name = text(product.name, lang);
  return (
    <a href={`${url(lang, 'products/item/')}?id=${product.id}`} className="group block">
      <div className="arch-sm relative aspect-[4/5] bg-sand">
        <ProductImage src={product.coverUrl} alt={name} className={`transition-transform duration-500 group-hover:scale-[1.04] ${product.isAvailable ? '' : 'opacity-50 grayscale'}`} />
        {!product.isAvailable && (
          <span className="absolute bottom-3 start-3 rounded-pill bg-paper px-3 py-1 text-xs font-medium text-ink">{t.unavailable}</span>
        )}
      </div>
      <h3 className="mt-4 line-clamp-2 font-medium leading-snug text-ink group-hover:text-ember">{name}</h3>
      {product.minPriceHalalas !== null && (
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-sm text-muted">
          {t.from}
          <span className="display text-xl text-brand">{sar(product.minPriceHalalas, lang)}</span>
        </p>
      )}
    </a>
  );
}

/** The grid every list of cards uses, and its loading placeholders. */
export const GRID = 'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14';

export function CardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} aria-hidden="true" className="animate-pulse">
      <div className="arch-sm aspect-[4/5] bg-sand" />
      <div className="mt-4 h-4 w-4/5 rounded-sm bg-sand" />
      <div className="mt-3 h-4 w-2/5 rounded-sm bg-sand" />
    </li>
  ));
}
