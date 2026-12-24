'use client';
import { formatNumber } from '@jazlah/ui/format';
import { StorefrontIcon } from '@jazlah/icons';
import { Button, Select } from '@jazlah/ui';
import {usePublicList,useVendors} from './usePublicList';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { url, type Locale } from '@/site';
import { PageBanner } from '../PageBanner';
import { store } from '@/content/store';
import { products } from '@/content/products';
import {
  catalog,
  isAbort,
  text,
  type Card,
  type Category,
  type CardPage,
  type Categories,
  type Vendor,
} from '@/catalog';
import { canBeSlug, categoryPath, findBySlug, findCategory, slugOf } from '@/links';
import { CategoryChips } from './CategoryChips';
import { CardSkeletons, GRID, ProductCard } from './ProductCard';
import { BUTTON, BUTTON_QUIET, StatePanel } from './StatePanel';

const PAGE_SIZE = 24;
/** The most the API gives in one page. */
const FULL_PAGE = 50;
const UUID = /^[0-9a-f-]{36}$/i;
const ALL = 'all';

/** `rest` is what a sorted list still has to show: sorting needs every product, so they are all here already. */
type List = { items: Card[]; next: string | null; rest: Card[] };
const SORTS = ['default', 'newest', 'price-asc', 'price-desc'] as const;
type Sort = (typeof SORTS)[number];
/** Price ranges in whole riyals; an empty end is open. */
const PRICES = ['0-100', '100-500', '500-1500', '1500-'] as const;
type Filter = { category: string; vendor: string; q: string; sort: Sort; price: string };
const NO_FILTER: Filter = { category: ALL, vendor: ALL, q: '', sort: 'default', price: ALL };

const byPrice = (a: Card, b: Card) => (a.minPriceHalalas ?? Infinity) - (b.minPriceHalalas ?? Infinity);
function sorted(items: Card[], sort: Sort) {
  if (sort === 'newest') return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const priced = items.filter((p) => p.minPriceHalalas !== null).sort(byPrice);
  if (sort === 'price-desc') priced.reverse();
  return [...priced, ...items.filter((p) => p.minPriceHalalas === null)];
}

export type InitialCatalog = {
  categories?: Category[];
  vendors?: Vendor[];
  page?: CardPage | null;
};

export function ProductsBrowser({ lang, initial, slug }: { lang: Locale; initial?: InitialCatalog; slug?: string }) {
  const t = products[lang];
  const categoriesQuery = usePublicList<Categories>('/categories/');
  const categories = categoriesQuery.data?.items ?? initial?.categories ?? [];
  const storeList = useVendors();
  const storeItems = storeList.items ?? initial?.vendors;
  const vendors = useMemo(() => storeItems ?? [], [storeItems]);
  const [filter, setFilter] = useState<Filter | null>(null);
  const [list, setList] = useState<List | 'loading' | 'error'>(
    initial?.page ? { items: initial.page.items, next: initial.page.nextCursor, rest: [] } : 'loading',
  );
  const [more, setMore] = useState<'idle' | 'loading' | 'error'>('idle');
  const request = useRef<AbortController | null>(null);

  // The category in the address, once the list that names it is here.
  const named = slug ? findCategory(categories, slug)?.id : undefined;
  const waiting = !!slug && !named && categoriesQuery.isPending;
  const started = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const vendor = params.get('vendor') ?? '';
    const namedStore = canBeSlug(vendor) && !UUID.test(vendor);
    if (waiting || started.current || (namedStore && storeList.query.isPending)) return;
    started.current = true;
    const category = params.get('category') ?? named ?? '';
    const q = (params.get('q') ?? '').trim().slice(0, 100);
    const qText = q.length < 2 ? '' : q;
    const namedVendor = UUID.test(vendor) ? vendor : (findBySlug(vendors, vendor)?.id ?? ALL);
    const namedCategory = UUID.test(category) || category === ALL ? category : ALL;
    const sort = SORTS.find((s) => s === params.get('sort')) ?? 'default';
    const price = PRICES.find((p) => p === params.get('price')) ?? ALL;
    setFilter({ category: namedCategory, vendor: namedVendor, q: qText, sort, price });
  }, [named, waiting, vendors, storeList.query.isPending]);

  const load = useCallback(async (f: Filter, cursor: string | null, previous: Card[]) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const [from, to] = f.price === ALL ? [] : f.price.split('-').map((riyals) => Number(riyals) * 100);
    const whole = f.sort !== 'default';
    const query = new URLSearchParams({
      limit: String(whole ? FULL_PAGE : PAGE_SIZE),
      ...(f.category !== ALL && { categoryId: f.category }),
      ...(f.vendor !== ALL && { vendorId: f.vendor }),
      ...(f.q && { q: f.q }),
      ...(from && { minPriceHalalas: String(from) }),
      ...(to && { maxPriceHalalas: String(to) }),
      ...(cursor && { cursor }),
    });
    if (cursor === null) setList('loading');
    else setMore('loading');
    try {
      const page = await catalog<CardPage>(`/products/?${query}`, controller.signal);
      if (whole) {
        const every = [...page.items];
        for (let next = page.nextCursor; next; ) {
          query.set('cursor', next);
          const more = await catalog<CardPage>(`/products/?${query}`, controller.signal);
          every.push(...more.items);
          next = more.nextCursor;
        }
        const all = sorted(every, f.sort);
        setList({ items: all.slice(0, PAGE_SIZE), next: null, rest: all.slice(PAGE_SIZE) });
      } else setList({ items: [...previous, ...page.items], next: page.nextCursor, rest: [] });
      setMore('idle');
    } catch (e) {
      if (isAbort(e)) return;
      if (cursor === null) setList('error');
      else setMore('error');
    }
  }, []);

  useEffect(() => {
    if (filter === null) return;
    void load(filter, null, []);
    return () => request.current?.abort();
  }, [filter, load]);

  const chosen = categories.find((c) => c.id === (filter ? filter.category : named));
  const path = chosen ? categoryPath(chosen, categories) : 'products/';
  const known = !!chosen;
  const chosenStore = vendors.find((v) => v.id === filter?.vendor);
  const storeName = chosenStore ? slugOf(chosenStore) : filter?.vendor;
  useEffect(() => {
    if (filter === null) return;
    const params = new URLSearchParams({
      ...(filter.category !== ALL && !known && { category: filter.category }),
      ...(filter.vendor !== ALL && storeName && { vendor: storeName }),
      ...(filter.q && { q: filter.q }),
      ...(filter.price !== ALL && { price: filter.price }),
      ...(filter.sort !== 'default' && { sort: filter.sort }),
    });
    window.history.replaceState(null, '', url(lang, path) + (params.size ? `?${params}` : ''));
  }, [filter, known, lang, path, storeName]);

  const filtered = filter !== null && (filter.category !== ALL || filter.vendor !== ALL || filter.q !== '' || filter.price !== ALL);
  const clear = () => {
    setFilter((f) => ({ ...NO_FILTER, sort: f?.sort ?? 'default' }));
  };
  const change = (part: Partial<Filter>) => setFilter((f) => ({ ...(f ?? NO_FILTER), ...part }));
  const showMore = () => {
    if (!filter || typeof list !== 'object') return;
    if (list.rest.length)
      setList({ ...list, items: [...list.items, ...list.rest.slice(0, PAGE_SIZE)], rest: list.rest.slice(PAGE_SIZE) });
    else void load(filter, list.next, list.items);
  };
  const ready = typeof list === 'object';

  return (
    <>
      <PageBanner lang={lang} title={chosen ? text(chosen.name, lang) : t.title} lead={t.lead} image="/images/prep.webp" short />

      <div>
        <div className="wrap pb-s40 pt-s24 md:pt-s32">
          <div>
            <nav aria-label={t.categories} className="min-w-0">
              {filter?.q && (
                <p className="mb-s8 flex flex-wrap items-center gap-s12 text-web-lg">
                  <strong><bdi>«{filter.q}»</bdi></strong>
                  <Button type="button" className="px-s8 text-web-sm text-primary underline underline-offset-4" onClick={clear}>
                    {t.empty.clear}
                  </Button>
                </p>
              )}
              <CategoryChips
                lang={lang}
                categories={categories}
                value={filter?.category ?? named ?? ALL}
                all={ALL}
                allLabel={t.all}
                onChange={(category) => setFilter((f) => (f ? { ...f, category } : f))}
              />
            </nav>
            <div className="filter-bar">
              {vendors.length > 0 && (
                <div className="max-md:col-span-2">
                  <Select
                    label={t.vendorFilter}
                    labelHidden
                    hiddenReason="The chosen value already says which butcher"
                    className="min-h-touch"
                    icon={<StorefrontIcon aria-hidden size={18} className="shrink-0 text-ink-2" />}
                    value={filter?.vendor ?? ALL}
                    onChange={(e) => change({ vendor: e.target.value || ALL })}
                  >
                    <option value={ALL}>{t.allVendors}</option>
                    {filter && filter.vendor !== ALL && !vendors.some((v) => v.id === filter.vendor) && (
                      <option value={filter.vendor}>{t.vendorFilter}</option>
                    )}
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {text(v.name, lang)}
                      </option>
                    ))}
                  </Select>
                  {storeList.query.hasNextPage && (
                    <Button variant="ghost" loading={storeList.query.isFetchingNextPage} onClick={() => void storeList.query.fetchNextPage()}>
                      {store[lang].moreStores}
                    </Button>
                  )}
                  {storeList.query.isFetchNextPageError && <p role="alert">{store[lang].failed}</p>}
                </div>
              )}
              <Select
                label={t.price}
                labelHidden
                hiddenReason="The chosen value already says which prices"
                className="min-h-touch"
                value={filter?.price ?? ALL}
                onChange={(e) => change({ price: e.target.value || ALL })}
              >
                <option value={ALL}>{t.allPrices}</option>
                {PRICES.map((price) => (
                  <option key={price} value={price}>
                    {t.priceRange(price)}
                  </option>
                ))}
              </Select>
              <Select
                label={t.sort}
                labelHidden
                hiddenReason="The chosen value already says the order"
                className="min-h-touch"
                value={filter?.sort ?? 'default'}
                onChange={(e) => change({ sort: SORTS.find((s) => s === e.target.value) ?? 'default' })}
              >
                {SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {t.sorts[sort]}
                  </option>
                ))}
              </Select>
              {filtered && (
                <Button type="button" className="px-s8 text-web-sm font-semibold text-primary underline underline-offset-4 max-md:col-span-2" onClick={clear}>
                  {t.empty.clear}
                </Button>
              )}
            </div>
          </div>

          <p className="sr-only" role="status">
            {list === 'loading' ? t.loading : ready ? t.shown(formatNumber(list.items.length)) : ''}
          </p>

          <div className="catalog-frame mt-s20 md:mt-s32">
            {list === 'error' ? (
              <StatePanel alert title={t.error.title} body={t.error.body}>
                <Button type="button" className={BUTTON} onClick={() => filter && void load(filter, null, [])}>
                  {t.error.retry}
                </Button>
              </StatePanel>
            ) : ready && list.items.length === 0 ? (
              <StatePanel title={filtered ? t.empty.title : t.none.title} body={filtered ? t.empty.body : t.none.body}>
                {filtered && (
                  <Button type="button" className={BUTTON_QUIET} onClick={clear}>
                    {t.empty.clear}
                  </Button>
                )}
              </StatePanel>
            ) : (
              <>
                <ul data-count={ready?list.items.length:undefined} dir={lang === "ar" ? "rtl" : "ltr"} className={GRID} aria-busy={!ready}>
                  {ready ? (
                    list.items.map((p) => (
                      <li key={p.id}>
                        <ProductCard heading="h2" lang={lang} product={p} />
                      </li>
                    ))
                  ) : (
                    <CardSkeletons count={8} />
                  )}
                  {more === 'loading' && <CardSkeletons count={4} />}
                </ul>
                {ready && (list.next !== null || list.rest.length > 0) && more !== 'loading' && (
                  <div className="mt-s56 flex flex-col items-center gap-s12">
                    {more === 'error' && (
                      <p role="alert" className="text-danger">
                        {t.error.title}. {t.error.body}
                      </p>
                    )}
                    <Button type="button" className={BUTTON_QUIET} onClick={showMore}>
                      {more === 'error' ? t.error.retry : t.more}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
