'use client';
import { formatNumber } from '@jazlah/ui/format';
import { Button, Select, TextField } from '@jazlah/ui';
import { Mark, MagnifyingGlassIcon } from '@jazlah/icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@/site';
import { products } from '@/content/products';
import {
  catalog,
  isAbort,
  keepQueryOnLangSwitch,
  text,
  type Card,
  type Category,
  type CardPage,
  type Categories,
  type Vendor,
  type Vendors,
} from '@/catalog';
import { CardSkeletons, GRID, ProductCard } from './ProductCard';
import { BUTTON, BUTTON_QUIET, StatePanel } from './StatePanel';

const PAGE_SIZE = 24;
const UUID = /^[0-9a-f-]{36}$/i;
const ALL = 'all';

type List = { items: Card[]; next: string | null };
type Filter = { category: string; vendor: string; q: string };

export type InitialCatalog = {
  categories?: Category[];
  vendors?: Vendor[];
  page?: CardPage | null;
};

export function ProductsBrowser({ lang, initial }: { lang: Locale; initial?: InitialCatalog }) {
  const t = products[lang];
  const [categories, setCategories] = useState<Category[]>(initial?.categories ?? []);
  const [vendors, setVendors] = useState<Vendor[]>(initial?.vendors ?? []);
  const [filter, setFilter] = useState<Filter | null>(null);
  const [search, setSearch] = useState('');
  const [list, setList] = useState<List | 'loading' | 'error'>(
    initial?.page ? { items: initial.page.items, next: initial.page.nextCursor } : 'loading',
  );
  const [more, setMore] = useState<'idle' | 'loading' | 'error'>('idle');
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category') ?? '';
    const vendor = params.get('vendor') ?? '';
    const q = (params.get('q') ?? '').trim().slice(0, 100);
    setSearch(q);
    const qText = q.length < 2 ? '' : q;
    const namedVendor = UUID.test(vendor) ? vendor : ALL;
    const namedCategory = UUID.test(category) || category === ALL ? category : qText || namedVendor !== ALL ? ALL : null;
    if (namedCategory !== null) setFilter({ category: namedCategory, vendor: namedVendor, q: qText });

    catalog<Categories>('/categories/').then(
      (c) => {
        setCategories(c.items);
        if (namedCategory === null) setFilter({ category: c.items[0]?.id ?? ALL, vendor: namedVendor, q: '' });
      },
      () => namedCategory === null && setFilter({ category: ALL, vendor: namedVendor, q: '' }),
    );
    catalog<Vendors>('/vendors/?limit=50').then(
      (v) => setVendors(v.items),
      () => {},
    );
  }, []);

  // The search waits for a pause in typing; the catalog takes 2 to 100 characters.
  useEffect(() => {
    const q = search.trim().slice(0, 100);
    const next = q.length < 2 ? '' : q;
    const id = setTimeout(
      () =>
        setFilter((f) =>
          f === null || f.q === next ? f : { ...f, category: next ? ALL : f.category, q: next },
        ),
      300,
    );
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(async (f: Filter, cursor: string | null, previous: Card[]) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const query = new URLSearchParams({
      limit: String(PAGE_SIZE),
      ...(f.category !== ALL && { categoryId: f.category }),
      ...(f.vendor !== ALL && { vendorId: f.vendor }),
      ...(f.q && { q: f.q }),
      ...(cursor && { cursor }),
    });
    if (cursor === null) setList('loading');
    else setMore('loading');
    try {
      const page = await catalog<CardPage>(`/products/?${query}`, controller.signal);
      setList({ items: [...previous, ...page.items], next: page.nextCursor });
      setMore('idle');
    } catch (e) {
      if (isAbort(e)) return;
      if (cursor === null) setList('error');
      else setMore('error');
    }
  }, []);

  useEffect(() => {
    if (filter === null) return;
    const params = new URLSearchParams({
      category: filter.category,
      ...(filter.vendor !== ALL && { vendor: filter.vendor }),
      ...(filter.q && { q: filter.q }),
    });
    window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
    keepQueryOnLangSwitch();
    void load(filter, null, []);
    return () => request.current?.abort();
  }, [filter, load]);

  const filtered = filter !== null && (filter.category !== ALL || filter.vendor !== ALL || filter.q !== '');
  const clear = () => {
    setSearch('');
    setFilter({ category: ALL, vendor: ALL, q: '' });
  };
  const chip = (id: string, label: string) => {
    const on = filter?.category === id;
    return (
      <li key={id} className="shrink-0">
        <Button
          type="button"
          aria-pressed={on}
          onClick={() => setFilter((f) => (f ? { ...f, category: id } : f))}
          className={`rounded-control border px-s20 py-s8 text-caption-web motion-safe:transition-colors ${on ? 'border-primary bg-primary font-medium text-white' : 'border-border bg-white text-ink-2 hover:border-primary hover:text-ink'}`}
        >
          {label}
        </Button>
      </li>
    );
  };
  const ready = typeof list === 'object';

  return (
    <>
      <div className="relative overflow-hidden bg-ink text-white">
        <Mark aria-hidden="true" width={746} height={345} className="pointer-events-none absolute -end-s80 -top-s24 h-auto w-masthead max-w-none opacity-watermark" />
        <div className="wrap relative py-s56 md:py-s80">
          <h1 className="display text-web-4xl md:text-web-5xl">{t.title}</h1>
          <p className="mt-s16 max-w-2xl text-web-lg text-white/80">{t.lead}</p>
          <div className="mt-s32 flex h-s56 max-w-xl items-center gap-s12 rounded-control bg-white px-s20 text-ink">
            <MagnifyingGlassIcon aria-hidden />
            <TextField
              label={t.search}
              labelHidden
              hiddenReason="Search icon and placeholder"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              maxLength={100}
              enterKeyHint="search"
              className="min-h-touch w-full min-w-0 bg-transparent text-web-base placeholder:text-ink-2"
            />
          </div>
        </div>
      </div>

      <div className="on-light">
        <div className="wrap pb-s96 pt-s32 md:pt-s40">
          <div className="flex flex-col gap-s16 lg:flex-row lg:items-end lg:justify-between">
            <nav aria-label={t.categories} className="min-w-0 flex-1">
              <ul className="-mx-s20 flex gap-s8 overflow-x-auto px-s20 py-s8 sm:-mx-s32 sm:px-s32 lg:mx-0 lg:flex-wrap lg:px-0">
                {categories.map((c) => chip(c.id, text(c.name, lang)))}
                {chip(ALL, t.all)}
              </ul>
            </nav>
            {vendors.length > 0 && (
              <div className="w-full shrink-0 sm:w-s256">
                <Select
                  label={t.vendorFilter}
                  value={filter?.vendor ?? ALL}
                  onChange={(e) =>
                    setFilter((f) => (f ? { ...f, vendor: e.target.value || ALL } : { category: ALL, vendor: e.target.value || ALL, q: '' }))
                  }
                >
                  <option value={ALL}>{t.allVendors}</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {text(v.name, lang)}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          <p className="sr-only" role="status">
            {list === 'loading' ? t.loading : ready ? t.shown(formatNumber(list.items.length)) : ''}
          </p>

          <div className="mt-s32 md:mt-s48">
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
                <ul className={GRID} aria-busy={!ready}>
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
                {ready && list.next !== null && more !== 'loading' && (
                  <div className="mt-s56 flex flex-col items-center gap-s12">
                    {more === 'error' && (
                      <p role="alert" className="text-danger">
                        {t.error.title}. {t.error.body}
                      </p>
                    )}
                    <Button type="button" className={BUTTON_QUIET} onClick={() => filter && void load(filter, list.next, list.items)}>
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
