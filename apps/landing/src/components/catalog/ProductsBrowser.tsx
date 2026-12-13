'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@/site';
import { products } from '@/content/products';
import { catalog, isAbort, keepQueryOnLangSwitch, text, type Card, type Category, type Page } from '@/catalog';
import { CardSkeletons, GRID, ProductCard } from './ProductCard';
import { BUTTON, BUTTON_QUIET, StatePanel } from './StatePanel';

const PAGE_SIZE = 24;
const UUID = /^[0-9a-f-]{36}$/i;
const ALL = 'all';

type List = { items: Card[]; next: string | null };

// The products page: the title band with the search, the categories in their display order, the grid and
// "show more". The category and the search live in the address (?category=&q=), so a link opens the same view.
// With neither, the page opens on the first category (the admins put what they want seen first), not on the
// newest product of any kind; a search looks in every category.
export function ProductsBrowser({ lang }: { lang: Locale }) {
  const t = products[lang];
  const [categories, setCategories] = useState<Category[]>([]);
  // null until the address has been read: nothing loads before it.
  const [filter, setFilter] = useState<{ category: string; q: string } | null>(null);
  const [search, setSearch] = useState('');
  const [list, setList] = useState<List | 'loading' | 'error'>('loading');
  const [more, setMore] = useState<'idle' | 'loading' | 'error'>('idle');
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category') ?? '';
    const q = (params.get('q') ?? '').trim().slice(0, 100);
    setSearch(q);
    const text = q.length < 2 ? '' : q;
    const named = UUID.test(category) || category === ALL ? category : text ? ALL : null;
    if (named !== null) setFilter({ category: named, q: text });
    // A category list that fails leaves the page usable: every product, and the search.
    catalog<{ items: Category[] }>('/categories').then(
      (c) => {
        setCategories(c.items);
        if (named === null) setFilter({ category: c.items[0]?.id ?? ALL, q: '' });
      },
      () => named === null && setFilter({ category: ALL, q: '' }),
    );
  }, []);

  // The search waits for a pause in typing; the catalog takes 2 to 100 characters.
  useEffect(() => {
    const q = search.trim().slice(0, 100);
    const next = q.length < 2 ? '' : q;
    const id = setTimeout(() => setFilter((f) => (f === null || f.q === next ? f : { category: next ? ALL : f.category, q: next })), 300);
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(async (f: { category: string; q: string }, cursor: string | null, previous: Card[]) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const query = new URLSearchParams({ limit: String(PAGE_SIZE), ...(f.category !== ALL && { categoryId: f.category }), ...(f.q && { q: f.q }), ...(cursor && { cursor }) });
    if (cursor === null) setList('loading');
    else setMore('loading');
    try {
      const page = await catalog<Page<Card>>(`/products?${query}`, controller.signal);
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
    const params = new URLSearchParams({ category: filter.category, ...(filter.q && { q: filter.q }) });
    window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
    keepQueryOnLangSwitch();
    void load(filter, null, []);
    return () => request.current?.abort();
  }, [filter, load]);

  const filtered = filter !== null && (filter.category !== ALL || filter.q !== '');
  const clear = () => {
    setSearch('');
    setFilter({ category: ALL, q: '' });
  };
  const chip = (id: string, label: string) => {
    const on = filter?.category === id;
    return (
      <li key={id} className="shrink-0">
        <button
          type="button"
          aria-pressed={on}
          onClick={() => setFilter((f) => (f ? { ...f, category: id } : f))}
          className={`rounded-pill border px-5 py-2 text-[0.95rem] transition-colors ${on ? 'border-brand bg-brand font-medium text-paper' : 'border-line bg-paper text-ink-2 hover:border-brand hover:text-brand'}`}
        >
          {label}
        </button>
      </li>
    );
  };
  const ready = typeof list === 'object';

  return (
    <>
      <div className="relative overflow-hidden bg-brand-deep text-paper">
        <img src="/images/mark-jazla.svg" alt="" aria-hidden="true" width={746} height={345} className="pointer-events-none absolute -end-20 -top-6 w-[30rem] max-w-none opacity-[0.07]" />
        <div className="wrap relative py-14 md:py-20">
          <h1 className="display text-4xl md:text-5xl">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-paper/80">{t.lead}</p>
          <label className="mt-8 flex h-14 max-w-xl items-center gap-3 rounded-pill bg-paper px-5 text-ink focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-[3px] focus-within:outline-gold-light">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="shrink-0 text-muted">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="sr-only">{t.search}</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.search}
              maxLength={100}
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none"
            />
          </label>
        </div>
      </div>

      <div className="on-light">
        <div className="wrap pb-24 pt-8 md:pt-10">
          <nav aria-label={t.categories}>
            {/* One row that scrolls sideways on a phone, to the edge of the screen. */}
            <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 py-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
              {categories.map((c) => chip(c.id, text(c.name, lang)))}
              {chip(ALL, t.all)}
            </ul>
          </nav>

          <p className="sr-only" role="status">
            {list === 'loading' ? t.loading : ready ? t.shown(String(list.items.length)) : ''}
          </p>

          <div className="mt-8 md:mt-12">
            {list === 'error' ? (
              <StatePanel alert title={t.error.title} body={t.error.body}>
                <button type="button" className={BUTTON} onClick={() => filter && void load(filter, null, [])}>
                  {t.error.retry}
                </button>
              </StatePanel>
            ) : ready && list.items.length === 0 ? (
              <StatePanel title={filtered ? t.empty.title : t.none.title} body={filtered ? t.empty.body : t.none.body}>
                {filtered && (
                  <button type="button" className={BUTTON_QUIET} onClick={clear}>
                    {t.empty.clear}
                  </button>
                )}
              </StatePanel>
            ) : (
              <>
                <ul className={GRID} aria-busy={!ready}>
                  {ready ? (
                    list.items.map((p) => (
                      <li key={p.id}>
                        <ProductCard lang={lang} product={p} />
                      </li>
                    ))
                  ) : (
                    <CardSkeletons count={8} />
                  )}
                  {more === 'loading' && <CardSkeletons count={4} />}
                </ul>
                {ready && list.next !== null && more !== 'loading' && (
                  <div className="mt-14 flex flex-col items-center gap-3">
                    {more === 'error' && (
                      <p role="alert" className="text-danger">
                        {t.error.title}. {t.error.body}
                      </p>
                    )}
                    <button type="button" className={BUTTON_QUIET} onClick={() => filter && void load(filter, list.next, list.items)}>
                      {more === 'error' ? t.error.retry : t.more}
                    </button>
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
