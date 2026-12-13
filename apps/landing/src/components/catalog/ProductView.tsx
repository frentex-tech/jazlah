'use client';

import { useCallback, useEffect, useState } from 'react';
import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { NotFoundError, catalog, keepQueryOnLangSwitch, sar, text, weight, type Product } from '@/catalog';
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
      setProduct(await catalog<Product>(`/products/${encodeURIComponent(id)}`));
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
    <a href={url(lang, 'products/')} className={BUTTON_QUIET}>
      {t.gone.back}
    </a>
  );
  if (product === 'gone') {
    return (
      <div className="wrap py-10">
        <h1 className="sr-only">{t.gone.title}</h1>
        <StatePanel title={t.gone.title} body={t.gone.body}>
          {all}
        </StatePanel>
      </div>
    );
  }
  if (product === 'error') {
    return (
      <div className="wrap py-10">
        <h1 className="sr-only">{t.itemError.title}</h1>
        <StatePanel alert title={t.itemError.title} body={t.error.body}>
          <button type="button" className={BUTTON} onClick={() => void load()}>
            {t.error.retry}
          </button>
        </StatePanel>
      </div>
    );
  }
  if (product === 'loading') {
    return (
      <div className="wrap grid animate-pulse gap-10 py-10 md:grid-cols-[1fr_1.15fr] md:gap-16 md:py-16" aria-busy="true">
        <p className="sr-only" role="status">
          {t.loading}
        </p>
        <div className="arch mx-auto aspect-[4/5] w-full max-w-md bg-sand" />
        <div aria-hidden="true">
          <div className="h-4 w-1/4 rounded-sm bg-sand" />
          <div className="mt-5 h-10 w-3/4 rounded-sm bg-sand" />
          <div className="mt-8 h-40 rounded-sm bg-sand" />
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
    <div className="wrap py-10 md:py-16">
      <nav aria-label={t.title} className="text-[0.95rem] text-muted">
        <a href={url(lang, 'products/')} className="hover:text-ember hover:underline">
          {t.title}
        </a>
        <span aria-hidden="true" className="mx-2">/</span>
        <a href={`${url(lang, 'products/')}?category=${product.category.id}`} className="hover:text-ember hover:underline">
          {text(product.category.name, lang)}
        </a>
      </nav>

      <div className="mt-8 grid items-start gap-10 md:grid-cols-[1fr_1.15fr] md:gap-16">
        <div className="mx-auto w-full max-w-md md:sticky md:top-28">
          <div className="arch aspect-[4/5] bg-sand">
            <ProductImage src={image} alt={name} eager className={product.isAvailable ? '' : 'opacity-60 grayscale'} />
          </div>
          {product.images.length > 1 && (
            <ul aria-label={t.gallery} className="mt-4 flex flex-wrap gap-3">
              {product.images.map((img, i) => (
                <li key={img.url}>
                  <button
                    type="button"
                    aria-label={t.image(String(i + 1))}
                    aria-current={i === shown}
                    onClick={() => setShown(i)}
                    className={`block h-20 w-16 overflow-hidden rounded-sm border-2 bg-sand ${i === shown ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  >
                    <ProductImage src={img.url} alt="" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h1 className="display text-4xl text-brand md:text-5xl">{name}</h1>
          <p className="mt-4 flex flex-wrap items-center gap-3 text-ink-2">
            {vendor && (
              <span>
                {t.soldBy} <span className="font-medium text-ink">{vendor}</span>
              </span>
            )}
            {!product.isAvailable && <span className="rounded-pill bg-sand px-3 py-1 text-sm font-medium text-ink">{t.unavailable}</span>}
          </p>
          {description && <p className="mt-6 max-w-[62ch] whitespace-pre-line text-lg text-ink-2">{description}</p>}

          {/* The sizes on the order slip of the home page: what you would read on the butcher's ticket. */}
          {product.sizes.length > 0 && (
            <section aria-labelledby="sizes-title" className="mt-10 max-w-xl drop-shadow-[0_12px_20px_rgba(42,18,21,0.12)]">
              <div className="perforated" />
              <div className="bg-paper px-6 pb-3 pt-4 sm:px-8">
                <h2 id="sizes-title" className="display border-b-2 border-dashed border-line pb-3 text-xl text-brand">
                  {t.sizes}
                </h2>
                <ul className="divide-y divide-dashed divide-line">
                  {product.sizes.map((s) => (
                    <li key={s.id} className="flex items-baseline justify-between gap-4 py-4">
                      <div className={s.isAvailable ? '' : 'text-muted'}>
                        <p className="font-medium text-ink">{text(s.tag, lang) || (s.approxWeightGrams ? weight(s.approxWeightGrams, t) : name)}</p>
                        {s.approxWeightGrams !== null && text(s.tag, lang) && (
                          <p className="text-sm text-muted">
                            {weight(s.approxWeightGrams, t)} {t.approx}
                          </p>
                        )}
                        {!s.isAvailable && <p className="text-sm text-muted">{t.unavailable}</p>}
                      </div>
                      <p className={`display shrink-0 text-2xl ${s.isAvailable ? 'text-brand' : 'text-muted line-through'}`}>{sar(s.priceHalalas, lang)}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="perforated rotate-180" />
            </section>
          )}

          <div className="mt-10">
            <a href={`${url(lang)}#download`} className={`${BUTTON} px-9 py-3.5 text-lg`}>
              {t.order}
            </a>
            <p className="mt-3 text-[0.95rem] text-muted">{t.orderNote}</p>
          </div>

          {options.length > 0 && (
            <div className="mt-12 grid gap-10 border-t border-line pt-10 sm:grid-cols-2">
              {options.map((o) => (
                <section key={o.title}>
                  <h2 className="text-lg font-bold text-ink">{o.title}</h2>
                  <ul className="mt-4 space-y-3">
                    {o.items.map((i) => (
                      <li key={i.key} className="flex gap-3 text-ink-2">
                        <Diamond />
                        <span>
                          {i.label}
                          {i.extra && (
                            <span dir="ltr" className="ms-2 text-sm text-gold-text">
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
