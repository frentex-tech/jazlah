'use client';
import { useEffect, useMemo, useState } from 'react';
import { Button, Link, LoadMore, TextField } from '@jazlah/ui';
import { useVendors } from '@/components/catalog/usePublicList';
import { BUTTON, BUTTON_QUIET, StatePanel } from '@/components/catalog/StatePanel';
import { storesCopy } from '@/content/stores';
import { loadErrorText } from '@/features/shared/display';
import { cityName } from '@/cities';
import { PageBanner } from '@/components/PageBanner';
import { JoinCard } from '@/components/PartnerStores';
import { CategoryChips } from '@/components/catalog/CategoryChips';
import { url, type Locale } from '@/site';
import { StoreCard } from './StoreCard';

/** Names compare the way people type them: without case, vowel marks, or the different forms of alef, ya and ta marbuta. */
function searchable(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

export function StoresDirectory({ lang }: { lang: Locale }) {
  const t = storesCopy[lang];
  const { query, items } = useVendors();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');

  const wanted = searchable(search);
  const filtered = useMemo(
    () => (items ?? []).filter((v) => (!city || v.city === city) && searchable(`${v.name.ar} ${v.name.en}`).includes(wanted)),
    [items, wanted, city],
  );
  const cities = [...new Set((items ?? []).flatMap((v) => v.city ?? []))].map((id) => ({
    id,
    name: { ar: cityName(id, 'ar'), en: cityName(id, 'en') },
  }));

  // The API cannot search stores by name or city, so a search first reads the pages that are not loaded yet.
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
  const readingRest = (wanted !== '' || city !== '') && hasNextPage && !isFetchNextPageError;
  useEffect(() => {
    if (readingRest && !isFetchingNextPage) void fetchNextPage();
  }, [readingRest, isFetchingNextPage, fetchNextPage]);

  return (
    <>
      <PageBanner lang={lang} title={t.title} lead={t.lead} image="/images/herd.webp" short />
      <div className="wrap pb-s64 pt-s24 md:pt-s32">
        <div className="flex flex-wrap-reverse items-center justify-between gap-s16">
          {cities.length > 1 && (
            <nav aria-label={t.cityFilter} className="min-w-0 max-w-full">
              <CategoryChips lang={lang} categories={cities} value={city} all="" allLabel={t.allCities} onChange={setCity} />
            </nav>
          )}
          <form
            role="search"
            aria-label={t.searchRegion}
            className="w-full md:w-1/3"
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

        <div className="mt-s24">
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
              body={loadErrorText(t.error, query.error)}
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
          ) : filtered.length === 0 && readingRest ? (
            <p role="status" className="text-ink-2">{t.searchingMore}</p>
          ) : filtered.length === 0 && !isFetchNextPageError ? (
            <StatePanel title={t.noMatch.title} body={t.noMatch.description}>
              <Button type="button" className={BUTTON_QUIET} onClick={() => {
                  setSearch('');
                  setCity('');
                }}>
                {t.noMatch.clear}
              </Button>
            </StatePanel>
          ) : (
            <>
              <div className="grid gap-s16 md:grid-cols-2 md:gap-s20 lg:grid-cols-3">
                {filtered.map((vendor) => (
                  <StoreCard key={vendor.id} vendor={vendor} lang={lang} />
                ))}
                {!hasNextPage && !wanted && !city && <JoinCard lang={lang} after={filtered.length} heading="h2" />}
              </div>
              <div className="mt-s24">
                <LoadMore
                  hasMore={Boolean(query.hasNextPage)}
                  loading={query.isFetchingNextPage}
                  error={query.isFetchNextPageError ? loadErrorText(t.error, query.error) : undefined}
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
    </>
  );
}
