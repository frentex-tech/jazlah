'use client';
import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button, Link, LoadMore, StarRating } from '@jazlah/ui';
import { formatNumber } from '@jazlah/ui/format';
import { LightMark, MapPinIcon, StorefrontIcon } from '@jazlah/icons';
import {
  CatalogError,
  catalog,
  text,
  type CardPage,
  type Category,
  type Vendor,
} from '@/catalog';
import { CardSkeletons, GRID, ProductCard } from '@/components/catalog/ProductCard';
import { BUTTON, BUTTON_QUIET, StatePanel } from '@/components/catalog/StatePanel';
import { storesCopy } from '@/content/stores';
import { ReviewsSection } from '@/features/reviews/ReviewsSection';
import { loadErrorText } from '@/features/shared/display';
import { url, type Locale } from '@/site';

function errorMessage(
  copy: { description: string; rateLimited: (seconds: string) => string },
  error: unknown,
): string {
  if (error instanceof CatalogError && (error.status === 429 || error.code === 'RATE_LIMITED')) {
    return copy.rateLimited(error.retryAfter || '60');
  }
  return loadErrorText(copy, error);
}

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
  const [failedImages, setFailedImages] = useState<string[]>([]);

  const productsQuery = useInfiniteQuery<CardPage>({
    queryKey: ['public', 'store-products', storeId, selectedCategory],
    initialPageParam: null as string | null,
    initialData:
      !selectedCategory && initialProducts
        ? { pages: [initialProducts], pageParams: [null] }
        : undefined,
    retry: false,
    queryFn: ({ pageParam, signal }) => {
      const qs = new URLSearchParams();
      qs.set('vendorId', storeId);
      qs.set('limit', '24');
      if (selectedCategory) qs.set('categoryId', selectedCategory);
      if (typeof pageParam === 'string' && pageParam) qs.set('cursor', pageParam);
      return catalog<CardPage>(`/products/?${qs.toString()}`, signal);
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  if (!initialVendor) {
    return (
      <div className="wrap py-s40">
        <StatePanel page alert title={t.storeError.title} body={t.storeError.description}>
          <Link href={url(lang, 'stores/')} className={BUTTON_QUIET}>
            {t.title}
          </Link>
        </StatePanel>
      </div>
    );
  }

  const vendor = initialVendor;
  const name = text(vendor.name, lang);
  const description = text(vendor.description, lang);
  const ok = (src?: string | null) => (src && !failedImages.includes(src) ? src : null);
  const fail = (src: string) => () =>
    setFailedImages((prev) => (prev.includes(src) ? prev : [...prev, src]));
  const cover = ok(vendor.coverUrl);
  const logo = ok(vendor.logoUrl);
  const hasRating = Boolean(
    vendor.ratingCount && vendor.ratingCount > 0 && vendor.ratingAvg != null,
  );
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
        <div className="relative aspect-cover w-full bg-primary-deep">
          {cover ? (
            <img
              src={cover}
              alt=""
              className="size-full object-cover"
              onError={fail(cover)}
            />
          ) : (
            <LightMark
              aria-hidden
              width={746}
              height={345}
              className="absolute inset-0 m-auto h-auto w-1/3 opacity-60"
            />
          )}
        </div>
        <div className="px-s20 pb-s24 md:px-s32">
          <div className="relative -mt-s40 grid size-s72 place-items-center overflow-hidden rounded-image border-4 border-surface bg-gold-soft text-primary">
            {logo ? (
              <img
                src={logo}
                alt=""
                className="size-full object-contain"
                onError={fail(logo)}
              />
            ) : (
              <StorefrontIcon aria-hidden size={36} />
            )}
          </div>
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
              {hasRating && vendor.ratingAvg != null && vendor.ratingCount != null && (
                <span className="inline-flex items-center gap-s6">
                  <StarRating
                    value={vendor.ratingAvg}
                    size="sm"
                    label={t.ratingLabel(vendor.ratingAvg.toFixed(1), formatNumber(vendor.ratingCount))}
                  />
                  <span className="font-semibold text-ink">{vendor.ratingAvg.toFixed(1)}</span>
                  <span>({formatNumber(vendor.ratingCount)})</span>
                </span>
              )}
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
        <div className="flex flex-wrap items-center justify-between gap-s12">
          <h2 id="store-products-heading" className="display text-web-2xl text-ink">
            {t.productsHeading}
          </h2>
        </div>

        {initialCategories.length > 0 && (
          <div
            role="group"
            aria-label={t.categoriesLabel}
            className="flex flex-wrap gap-s8"
          >
            <Button
              type="button"
              variant={selectedCategory === '' ? 'primary' : 'secondary'}
              onClick={() => setSelectedCategory('')}
            >
              {t.allCategories}
            </Button>
            {initialCategories.map((cat) => (
              <Button
                key={cat.id}
                type="button"
                variant={selectedCategory === cat.id ? 'primary' : 'secondary'}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {text(cat.name, lang)}
              </Button>
            ))}
          </div>
        )}

        {productsQuery.isPending && !productsQuery.data ? (
          <ul className={GRID} aria-busy="true">
            <CardSkeletons count={6} />
          </ul>
        ) : productsQuery.isError && !productsQuery.data ? (
          <StatePanel
            alert
            title={t.storeError.title}
            body={errorMessage(t.storeError, productsQuery.error)}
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
            <ul className={GRID}>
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
                  ? errorMessage(t.storeError, productsQuery.error)
                  : undefined
              }
              label={t.loadMoreProducts}
              loadingLabel={t.loadingMore}
              retryLabel={t.retry}
              onLoadMore={() => void productsQuery.fetchNextPage()}
            />
          </>
        )}
      </section>

      {/* Store reviews */}
      <ReviewsSection lang={lang} target="vendor" targetId={storeId} />
    </div>
  );
}
