'use client';
import { Button, Link } from '@jazlah/ui';

import { useCallback, useEffect, useState } from 'react';
import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { sar, weight, formatNumber } from "@jazlah/ui/format";
import { NotFoundError, catalog, keepQueryOnLangSwitch, text, type Product } from '@/catalog';
import { Diamond } from '@/components/Diamond';
import { ProductImage } from './ProductImage';
import { BUTTON, BUTTON_QUIET, StatePanel } from './StatePanel';

// One product, named by ?id= (the site is a static export: one file serves every product). Ordering is in the
// app, so the only action leads to the download section.
export function ProductView({ lang }: { lang: Locale }) {
  const t = products[lang];
  const [product, setProduct] = useState<Product | 'loading' | 'gone' | 'error'>('loading');
  const [shown, setShown] = useState(0);

  const load = useCallback(async () => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) return setProduct('gone');
    setProduct('loading');
    try {
      setProduct(await catalog<Product>(`/products/${encodeURIComponent(id)}/`));
    } catch (e) {
      setProduct(e instanceof NotFoundError ? 'gone' : 'error');
    }
  }, []);
  useEffect(() => {
    keepQueryOnLangSwitch();
    void load();
  }, [load]);

  const name = typeof product === 'object' ? text(product.name, lang) : '';
  useEffect(() => {
    if (name) document.title = `${name} | ${lang === 'ar' ? 'جزلة' : 'Jazla'}`;
  }, [name, lang]);

  const all = (
    <Link href={url(lang, 'products/')} className={BUTTON_QUIET}>
      {t.gone.back}
    </Link>
  );
  if (product === 'gone') {
    return (
      <div className="wrap py-s40">
        <StatePanel page title={t.gone.title} body={t.gone.body}>
          {all}
        </StatePanel>
      </div>
    );
  }
  if (product === 'error') {
    return (
      <div className="wrap py-s40">
        <StatePanel page alert title={t.itemError.title} body={t.error.body}>
          <Button type="button" className={BUTTON} onClick={() => void load()}>
            {t.error.retry}
          </Button>
        </StatePanel>
      </div>
    );
  }
  if (product === 'loading') {
    return (
      <div className="wrap grid motion-safe:animate-pulse gap-s40 py-s40 md:grid-cols-detail md:gap-s64 md:py-s64" aria-busy="true">
        <p className="sr-only" role="status">
          {t.loading}
        </p>
        <div className="arch mx-auto aspect-portrait w-full max-w-md bg-sand" />
        <div aria-hidden="true">
          <div className="h-s16 w-1/4 rounded-sm bg-sand" />
          <div className="mt-s20 h-s40 w-3/4 rounded-sm bg-sand" />
          <div className="mt-s32 h-s160 rounded-sm bg-sand" />
        </div>
      </div>
    );
  }

  const description = text(product.description, lang);
  const vendor = text(product.vendor.name, lang);
  const image = product.images[Math.min(shown, product.images.length - 1)]?.url ?? null;
  const extra = (halalas: number) => (halalas > 0 ? `+ ${sar(halalas, lang)}` : null);
  const options = [
    { title: t.cuttings, items: product.cuttings.map((c) => ({ key: c.cuttingStyleId, label: text(c.name, lang), extra: extra(c.extraPriceHalalas) })) },
    { title: t.packagings, items: product.packagings.map((p) => ({ key: p.packaging, label: t.packaging[p.packaging] ?? p.packaging, extra: extra(p.extraPriceHalalas) })) },
    { title: t.exclusions, items: product.exclusions.map((x) => ({ key: x.id, label: text(x.name, lang), extra: null })) },
  ].filter((o) => o.items.length > 0);

  return (
    <div className="wrap py-s40 md:py-s64">
      <nav aria-label={t.title} className="text-caption-web text-ink-2">
        <Link href={url(lang, 'products/')} className="inline-flex items-center hover:text-ember hover:underline">
          {t.title}
        </Link>
        <span aria-hidden="true" className="mx-s8">/</span>
        <Link href={`${url(lang, 'products/')}?category=${product.category.id}`} className="inline-flex items-center hover:text-ember hover:underline">
          {text(product.category.name, lang)}
        </Link>
      </nav>

      <div className="mt-s32 grid items-start gap-s40 md:grid-cols-detail md:gap-s64">
        <div className="mx-auto w-full max-w-md md:sticky md:top-s112">
          <div className="arch aspect-portrait bg-sand">
            <ProductImage src={image} alt={name} eager className={product.isAvailable ? '' : 'opacity-60 grayscale'} />
          </div>
          {product.images.length > 1 && (
            <ul aria-label={t.gallery} className="mt-s16 flex flex-wrap gap-s12">
              {product.images.map((img, i) => (
                <li key={img.url}>
                  <Button
                    type="button"
                    aria-label={t.image(formatNumber(i + 1))}
                    aria-current={i === shown}
                    onClick={() => setShown(i)}
                    className={`block h-s80 w-s64 overflow-hidden rounded-sm border-2 bg-sand ${i === shown ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  >
                    <ProductImage src={img.url} alt="" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h1 className="display text-web-4xl text-brand md:text-web-5xl">{name}</h1>
          <p className="mt-s16 flex flex-wrap items-center gap-s12 text-ink-2">
            {vendor && (
              <span>
                {t.soldBy} <span className="font-medium text-ink">{vendor}</span>
              </span>
            )}
            {!product.isAvailable && <span className="rounded-pill bg-sand px-s12 py-s4 text-web-sm font-medium text-ink">{t.unavailable}</span>}
          </p>
          {description && <p className="mt-s24 max-w-s62ch whitespace-pre-line text-web-lg text-ink-2">{description}</p>}

          {/* The sizes on the order slip of the home page: what you would read on the butcher's ticket. */}
          {product.sizes.length > 0 && (
            <section aria-labelledby="sizes-title" className="mt-s40 max-w-xl drop-shadow-sizes">
              <div className="perforated" />
              <div className="bg-paper px-s24 pb-s12 pt-s16 sm:px-s32">
                <h2 id="sizes-title" className="display border-b-2 border-dashed border-line pb-s12 text-web-xl text-brand">
                  {t.sizes}
                </h2>
                <ul className="divide-y divide-dashed divide-line">
                  {product.sizes.map((s) => (
                    <li key={s.id} className="flex items-baseline justify-between gap-s16 py-s16">
                      <div className={s.isAvailable ? '' : 'text-ink-2'}>
                        <p className="font-medium text-ink">{text(s.tag, lang) || (s.approxWeightGrams ? weight(s.approxWeightGrams, t) : name)}</p>
                        {s.approxWeightGrams !== null && text(s.tag, lang) && (
                          <p className="text-web-sm text-ink-2">
                            {weight(s.approxWeightGrams, t)} {t.approx}
                          </p>
                        )}
                        {!s.isAvailable && <p className="text-web-sm text-ink-2">{t.unavailable}</p>}
                      </div>
                      <p className={`display shrink-0 text-web-2xl ${s.isAvailable ? 'text-brand' : 'text-ink-2 line-through'}`}>{sar(s.priceHalalas, lang)}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="perforated rotate-180" />
            </section>
          )}

          <div className="mt-s40">
            <Link href={`${url(lang)}#download`} className={`${BUTTON} px-s36 py-s14 text-web-lg`}>
              {t.order}
            </Link>
            <p className="mt-s12 text-caption-web text-ink-2">{t.orderNote}</p>
          </div>

          {options.length > 0 && (
            <div className="mt-s48 grid gap-s40 border-t border-line pt-s40 sm:grid-cols-2">
              {options.map((o) => (
                <section key={o.title}>
                  <h2 className="text-web-lg font-bold text-ink">{o.title}</h2>
                  <ul className="mt-s16 space-y-s12">
                    {o.items.map((i) => (
                      <li key={i.key} className="flex gap-s12 text-ink-2">
                        <Diamond />
                        <span>
                          {i.label}
                          {i.extra && (
                            <span dir="ltr" className="ms-s8 text-web-sm text-gold-text">
                              {i.extra}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
