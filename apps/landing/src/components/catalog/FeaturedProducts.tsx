'use client';
import { Link } from '@/shared/ui';

import { useEffect, useState } from 'react';
import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { catalog, type Card, type Category, type Page } from '@/catalog';
import { CardSkeletons, GRID, ProductCard } from './ProductCard';
import { BUTTON_QUIET } from './StatePanel';

// The home page's taste of the catalog, from the first category in display order (the carcasses). If the catalog
// does not answer, the section leaves the page: the home never shows an error.
// shortcut: "the 8 dearest of its newest 20" stands in for a choice (whole animals, not offal), replace with the
// catalog's "featured" mark when it has one.
export function FeaturedProducts({ lang }: { lang: Locale }) {
  const t = products[lang].featured;
  const [items, setItems] = useState<Card[] | 'loading' | 'none'>('loading');
  useEffect(() => {
    catalog<{ items: Category[] }>('/categories')
      .then((c) => catalog<Page<Card>>(`/products?limit=20${c.items[0] ? `&categoryId=${c.items[0].id}` : ''}`))
      .then(
        (p) => {
          const dearest = [...p.items].sort((a, b) => (b.minPriceHalalas ?? 0) - (a.minPriceHalalas ?? 0)).slice(0, 8);
          setItems(dearest.length ? dearest : 'none');
        },
        () => setItems('none'),
      );
  }, []);
  if (items === 'none') return null;
  return (
    <section aria-labelledby="featured-title" className="py-s80 md:py-s112">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-s24">
          <div>
            <h2 id="featured-title" className="display text-web-4xl text-brand md:text-web-5xl">{t.title}</h2>
            <p className="mt-s20 max-w-s60ch text-web-lg text-ink-2">{t.lead}</p>
          </div>
          <Link href={url(lang, 'products/')} className={BUTTON_QUIET}>
            {t.all}
          </Link>
        </div>
        <ul className={`mt-s56 ${GRID}`} aria-busy={items === 'loading'}>
          {items === 'loading' ? (
            <CardSkeletons count={8} />
          ) : (
            items.map((p) => (
              <li key={p.id}>
                <ProductCard lang={lang} product={p} />
              </li>
            ))
          )}
        </ul>
      </div>
    </section>
  );
}
