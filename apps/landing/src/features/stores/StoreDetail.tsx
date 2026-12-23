'use client';
import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Button, Link, LoadMore } from '@jazlah/ui';
import { MapPinIcon } from '@jazlah/icons';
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
import { storesCopy } from '@/content/stores';
import { StoreCover, StoreLogo } from './StorePhoto';
import { Rating } from '@/features/reviews/Rating';
import { ReviewsSection } from '@/features/reviews/ReviewsSection';
import { loadErrorText } from '@/features/shared/display';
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
  const [selectedCategory, setSelectedCategory] = useState<string>('');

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
  const name = text(vendor.name, lang);
  const description = text(vendor.description, lang);
  const productItems = productsQuery.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="wrap space-y-s40 pb-s64 pt-s20 md:pt-s32">
      <nav aria-label={t.breadcrumbs} className="text-caption-web text-ink-2">
        <Link href={url(lang, '')} className="inline-flex items-center hover:text-primary hover:underline">
          {t.home}
        </Link>
        <span aria-hidden="true" className="mx-s8">/</span>
        <Link href={url(lang, 'stores/')} className="inline-flex items-center hover:text-primary hover:underline">
          {t.title}
        </Link>
        <span aria-hidden="true" className="mx-s8">/</span>
        <span className="text-ink" aria-current="page">
          <bdi>{name}</bdi>
        </span>
      </nav>

      {/* Store header */}
      <section className="overflow-hidden rounded-card border border-border bg-surface">
        <div className="relative aspect-cover w-full bg-primary-deep lg:aspect-auto lg:h-s256">
          <StoreCover src={vendor.coverUrl} />
        </div>
        <div className="px-s20 pb-s24 md:px-s32">
          <StoreLogo src={vendor.logoUrl} />
          <div className="mt-s16 space-y-s8">
            <h1 className="display text-web-3xl text-ink md:text-web-4xl">
              <bdi>{name}</bdi>
            </h1>
            <div className="flex flex-wrap items-center gap-s16 text-web-sm text-ink-2">
              {vendor.city && (
                <span className="inline-flex items-center gap-s4">
                  <MapPinIcon aria-hidden size={18} className="shrink-0" />
                  <bdi>{vendor.city}</bdi>
                </span>
              )}
              <Rating lang={lang} avg={vendor.ratingAvg} count={vendor.ratingCount} />
            </div>
            {description && (
              <p className="max-w-s62ch whitespace-pre-line text-web-base text-ink-2">
                <bdi>{description}</bdi>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Store products */}
      <section aria-labelledby="store-products-heading" className="space-y-s20">
        <h2 id="store-products-heading" className="display text-web-2xl text-ink">
          {t.productsHeading}
        </h2>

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
        {productsQuery.isPending && !productsQuery.data ? (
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
              {productItems.map((product) => (
                <li key={product.id}>
                  <ProductCard lang={lang} product={product} />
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
  );
}
