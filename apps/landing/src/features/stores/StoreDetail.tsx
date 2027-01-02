'use client';
import { useEffect, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Button, Link, LoadMore, Select } from '@jazlah/ui';
import { Dunes } from '@jazlah/ui/dunes';
import { formatNumber } from '@jazlah/ui/format';
import { MapPinIcon, PackageIcon, StarIcon } from '@jazlah/icons';
import {
  NotFoundError,
  catalog,
  text,
  type CardPage,
  type Category,
  type Vendor,
} from '@/catalog';
import { CategoryChips } from '@/components/catalog/CategoryChips';
import { CardSkeletons, GRID, ProductCard } from '@/components/catalog/ProductCard';
import { BUTTON, BUTTON_QUIET, StatePanel } from '@/components/catalog/StatePanel';
import { SORTS, sorted, type Sort } from '@/components/catalog/sort';
import { cityName } from '@/cities';
import { landing } from '@/content/landing';
import { products } from '@/content/products';
import { storesCopy } from '@/content/stores';
import { visitsCopy } from '@/content/visits';
import { StoreCover, StoreLogo } from './StorePhoto';
import { ReviewsSection } from '@/features/reviews/ReviewsSection';
import { useFeature } from '@/features/settings/useFeatures';
import { loadErrorText } from '@/features/shared/display';
import { findVisitVendorById } from '@/features/visits/helpers';
import { url, type Locale } from '@/site';

export function StoreDetail({
  lang,
  storeId,
  initialVendor,
  initialCategories,
  initialProducts,
}: {
  lang: Locale;
  storeId: string;
  initialVendor: Vendor | null;
  initialCategories: Category[];
  initialProducts: CardPage | null;
}) {
  const t = storesCopy[lang];
  const sortCopy = products[lang];
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [sort, setSort] = useState<Sort>('default');

  // The server renders the store. The browser asks again only when the server could not reach the API.
  const vendorQuery = useQuery<Vendor>({
    queryKey: ['public', 'store', storeId],
    initialData: initialVendor ?? undefined,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => catalog<Vendor>(`/vendors/${encodeURIComponent(storeId)}/`, signal),
  });

  // The address may only hold the store's readable name; the lists below need its id.
  const vendorId = vendorQuery.data?.id;
  const visitsOn = useFeature('visits') === true;
  const visitVendorQuery = useQuery({
    queryKey: ['public', 'visit-vendor', vendorId],
    enabled: visitsOn && !!vendorId,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => findVisitVendorById(vendorId!, signal),
  });
  const productsQuery = useInfiniteQuery<CardPage>({
    enabled: !!vendorId,
    queryKey: ['public', 'store-products', vendorId, selectedCategory],
    initialPageParam: null as string | null,
    initialData:
      !selectedCategory && initialProducts
        ? { pages: [initialProducts], pageParams: [null] }
        : undefined,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: ({ pageParam, signal }) => {
      const qs = new URLSearchParams();
      qs.set('vendorId', vendorId ?? storeId);
      qs.set('limit', '24');
      if (selectedCategory) qs.set('categoryId', selectedCategory);
      if (typeof pageParam === 'string' && pageParam) qs.set('cursor', pageParam);
      return catalog<CardPage>(`/products/?${qs.toString()}`, signal);
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  // Sorting needs the whole stock, so the pages that are not here yet are read first.
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = productsQuery;
  const readingRest = sort !== 'default' && hasNextPage && !isFetchNextPageError;
  useEffect(() => {
    if (readingRest && !isFetchingNextPage) void fetchNextPage();
  }, [readingRest, isFetchingNextPage, fetchNextPage]);

  const vendor = vendorQuery.data;
  if (!vendor) {
    if (vendorQuery.isFetching) {
      return (
        <div className="wrap catalog-frame py-s40" aria-busy="true">
          <ul className={GRID}>
            <CardSkeletons count={6} />
          </ul>
        </div>
      );
    }
    const missing = vendorQuery.error instanceof NotFoundError;
    return (
      <div className="wrap py-s40">
        <StatePanel
          page
          alert
          title={missing ? t.storeMissing.title : t.storeError.title}
          body={missing ? t.storeMissing.description : loadErrorText(t.storeError, vendorQuery.error)}
        >
          {!missing && (
            <Button type="button" className={BUTTON} onClick={() => void vendorQuery.refetch()}>
              {t.retry}
            </Button>
          )}
          <Link href={url(lang, 'stores/')} className={BUTTON_QUIET}>
            {t.title}
          </Link>
        </StatePanel>
      </div>
    );
  }

  // With the whole stock on one page we know which categories the store sells; an empty one is not offered.
  const stocked =
    initialProducts && initialProducts.nextCursor === null
      ? new Set(initialProducts.items.map((p) => p.categoryId))
      : null;
  const categories = stocked
    ? initialCategories.filter((c) => stocked.has(c.id))
    : initialCategories;
  const stockCount = stocked ? initialProducts?.items.length : undefined;
  const name = text(vendor.name, lang);
  const description = text(vendor.description, lang);
  const productItems = productsQuery.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <div className="store-hero inverse meets-page">
        <div className="store-hero-photo">
          <StoreCover src={vendor.coverUrl} />
        </div>
        <div className="wrap store-hero-text">
          <nav aria-label={t.breadcrumbs} className="flex flex-wrap items-center gap-x-s8 text-web-sm text-white/85">
            <Link href={url(lang, '')} className="inline-flex items-center hover:underline">
              {t.home}
            </Link>
            <span aria-hidden="true">/</span>
            <Link href={url(lang, 'stores/')} className="inline-flex items-center hover:underline">
              {t.title}
            </Link>
          </nav>
          <div className="mt-s16 flex items-center gap-s16">
            <StoreLogo src={vendor.logoUrl} large />
            <div className="min-w-0">
              <h1 className="display text-section">
                <bdi>{name}</bdi>
              </h1>
              <ul className="mt-s8 flex flex-wrap items-center gap-x-s20 gap-y-s6 text-white/90">
                {vendor.city && (
                  <li className="inline-flex items-center gap-s6">
                    <MapPinIcon aria-hidden size={18} weight="fill" className="shrink-0 text-gold-bright" />
                    <bdi>{cityName(vendor.city, lang)}</bdi>
                  </li>
                )}
                {!!vendor.ratingCount && vendor.ratingAvg != null && (
                  <li className="inline-flex items-center gap-s6">
                    <StarIcon aria-hidden size={18} weight="fill" className="shrink-0 text-gold-bright" />
                    <span className="sr-only">{landing[lang].rating}</span>
                    <span className="font-semibold">{vendor.ratingAvg.toFixed(1)}</span>
                    <span>({formatNumber(vendor.ratingCount)})</span>
                  </li>
                )}
                {!!stockCount && (
                  <li className="inline-flex items-center gap-s6">
                    <PackageIcon aria-hidden size={18} weight="fill" className="shrink-0 text-gold-bright" />
                    {t.productCount(stockCount)}
                  </li>
                )}
              </ul>
            </div>
          </div>
          {description && (
            <p className="mt-s16 max-w-lg whitespace-pre-line text-white/90 md:text-web-lg">
              <bdi>{description}</bdi>
            </p>
          )}
          {visitsOn && visitVendorQuery.data && (
            <div className="mt-s16">
              <Link
                href={url(lang, `visits/${vendor.id}/`)}
                className="action-inverse inline-flex"
              >
                {visitsCopy[lang].nav.bookVisit}
              </Link>
            </div>
          )}
        </div>
        <Dunes ridge="light" />
      </div>
      <div className="wrap space-y-s40 pb-s64 pt-s24 md:pt-s32">
        {/* Store products */}
        <section aria-labelledby="store-products-heading" className="space-y-s20">
          <div className="flex flex-wrap items-center justify-between gap-s12">
            <h2 id="store-products-heading" className="display text-web-2xl text-ink md:text-web-3xl">
              {t.productsHeading}
            </h2>
            {productItems.length > 1 && (
              <div className="w-full sm:w-1/3 lg:w-1/4">
                <Select
                  label={sortCopy.sort}
                  labelHidden
                  hiddenReason="The chosen value already says the order"
                  className="min-h-touch"
                  value={sort}
                  onChange={(e) => setSort(SORTS.find((s) => s === e.target.value) ?? 'default')}
                >
                  {SORTS.map((s) => (
                    <option key={s} value={s}>
                      {sortCopy.sorts[s]}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          {categories.length > 1 && (
            <nav aria-label={t.categoriesLabel}>
              <CategoryChips
                lang={lang}
                categories={categories}
                value={selectedCategory}
                all=""
                allLabel={t.allCategories}
                onChange={setSelectedCategory}
              />
            </nav>
          )}

          <div className="catalog-frame">
          {(productsQuery.isPending && !productsQuery.data) || readingRest ? (
            <ul className={GRID} aria-busy="true">
              <CardSkeletons count={6} />
            </ul>
          ) : productsQuery.isError && !productsQuery.data ? (
            <StatePanel
              alert
              title={t.productsError}
              body={loadErrorText(t.storeError, productsQuery.error)}
            >
              <Button type="button" className={BUTTON} onClick={() => void productsQuery.refetch()}>
                {t.retry}
              </Button>
            </StatePanel>
          ) : productItems.length === 0 ? (
            selectedCategory ? (
              <StatePanel title={t.noCategoryProducts.title} body={t.noCategoryProducts.description}>
                <Button
                  type="button"
                  className={BUTTON_QUIET}
                  onClick={() => setSelectedCategory('')}
                >
                  {t.noCategoryProducts.showAll}
                </Button>
              </StatePanel>
            ) : (
              <StatePanel title={t.noProducts.title} body={t.noProducts.description}>
                <Link href={url(lang, 'products/')} className={BUTTON_QUIET}>
                  {t.noProducts.browseAll}
                </Link>
              </StatePanel>
            )
          ) : (
            <>
              <ul className={GRID} data-count={productItems.length}>
                {sorted(productItems, sort).map((product) => (
                  <li key={product.id}>
                    <ProductCard lang={lang} product={product} inStore />
                  </li>
                ))}
              </ul>
              <LoadMore
                hasMore={Boolean(productsQuery.hasNextPage)}
                loading={productsQuery.isFetchingNextPage}
                error={
                  productsQuery.isFetchNextPageError
                    ? loadErrorText(t.storeError, productsQuery.error)
                    : undefined
                }
                label={t.loadMoreProducts}
                loadingLabel={t.loadingMore}
                retryLabel={t.retry}
                onLoadMore={() => void productsQuery.fetchNextPage()}
              />
            </>
          )}
          </div>
        </section>

        {/* Store reviews */}
        <ReviewsSection lang={lang} target="vendor" targetId={vendor.id} />
      </div>
    </>
  );
}
