'use client';
import { useMemo, useState } from 'react';
import { Button, Link, LoadMore, TextField } from '@jazlah/ui';
import { CatalogError } from '@/catalog';
import { useVendors } from '@/components/catalog/usePublicList';
import { BUTTON, BUTTON_QUIET, StatePanel } from '@/components/catalog/StatePanel';
import { storesCopy } from '@/content/stores';
import { loadErrorText } from '@/features/shared/display';
import { url, type Locale } from '@/site';
import { StoreCard } from './StoreCard';

function errorMessage(
  copy: { description: string; rateLimited: (seconds: string) => string },
  error: unknown,
): string {
  if (error instanceof CatalogError && (error.status === 429 || error.code === 'RATE_LIMITED')) {
    return copy.rateLimited(error.retryAfter || '60');
  }
  return loadErrorText(copy, error);
}

export function StoresDirectory({ lang }: { lang: Locale }) {
  const t = storesCopy[lang];
  const { query, items } = useVendors();
  const [search, setSearch] = useState('');

  const trimmed = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!items) return [];
    if (!trimmed) return items;
    return items.filter(
      (v) =>
        v.name.ar.toLowerCase().includes(trimmed) ||
        v.name.en.toLowerCase().includes(trimmed),
    );
  }, [items, trimmed]);

  return (
    <div className="wrap py-s32 md:py-s48">
      <div className="flex flex-wrap items-end justify-between gap-s20">
        <div>
          <h1 className="display text-web-3xl text-ink md:text-web-4xl">{t.title}</h1>
          <p className="mt-s8 max-w-s62ch text-web-base text-ink-2">{t.lead}</p>
        </div>
        <form
          role="search"
          aria-label={t.searchRegion}
          className="w-full sm:w-1/3"
          onSubmit={(e) => e.preventDefault()}
        >
          <TextField
            label={t.searchLabel}
            labelHidden
            hiddenReason="Search input inside labeled search landmark"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      </div>

      <div className="mt-s32">
        {query.isPending && !query.data ? (
          <div
            aria-busy="true"
            className="grid gap-s16 motion-safe:animate-pulse md:grid-cols-2 md:gap-s20 lg:grid-cols-3"
          >
            <p className="sr-only" role="status">
              {t.loading}
            </p>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} aria-hidden="true" className="overflow-hidden rounded-card border border-border bg-surface">
                <div className="aspect-cover bg-surface-muted" />
                <div className="p-s16">
                  <div className="h-s20 w-2/3 rounded-control bg-surface-muted" />
                  <div className="mt-s8 h-s16 w-1/3 rounded-control bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError && !query.data ? (
          <StatePanel
            alert
            title={t.error.title}
            body={errorMessage(t.error, query.error)}
          >
            <Button type="button" className={BUTTON} onClick={() => void query.refetch()}>
              {t.retry}
            </Button>
          </StatePanel>
        ) : !items || items.length === 0 ? (
          <StatePanel title={t.empty.title} body={t.empty.description}>
            <Link href={url(lang, 'products/')} className={BUTTON_QUIET}>
              {t.empty.cta}
            </Link>
          </StatePanel>
        ) : filtered.length === 0 ? (
          <StatePanel title={t.noMatch.title} body={t.noMatch.description}>
            <Button type="button" className={BUTTON_QUIET} onClick={() => setSearch('')}>
              {t.noMatch.clear}
            </Button>
          </StatePanel>
        ) : (
          <>
            <div className="grid gap-s16 md:grid-cols-2 md:gap-s20 lg:grid-cols-3">
              {filtered.map((vendor) => (
                <StoreCard key={vendor.id} vendor={vendor} lang={lang} />
              ))}
            </div>
            <div className="mt-s24">
              <LoadMore
                hasMore={Boolean(query.hasNextPage)}
                loading={query.isFetchingNextPage}
                error={query.isFetchNextPageError ? errorMessage(t.error, query.error) : undefined}
                label={t.loadMore}
                loadingLabel={t.loadingMore}
                retryLabel={t.retry}
                onLoadMore={() => void query.fetchNextPage()}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
