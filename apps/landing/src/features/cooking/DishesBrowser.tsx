"use client";

import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import { Button, Card, EmptyState, ErrorState, Link } from "@jazlah/ui";
import { StorefrontIcon, WarningCircleIcon } from "@jazlah/icons";
import { catalog, text, type CardPage } from "@/catalog";
import { CardSkeletons, GRID, ProductCard } from "@/components/catalog/ProductCard";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { cookingCopy } from "@/content/cooking";
import { FeatureGate } from "@/features/settings/useFeatures";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";

type DishList = components["schemas"]["PublicDishListResponseDto"];

function chipClass(active: boolean) {
  return active
    ? "min-h-touch rounded-control bg-primary px-s16 text-web-sm font-semibold text-white"
    : "min-h-touch rounded-control border border-border bg-white px-s16 text-web-sm font-medium text-ink hover:border-primary";
}

function DishesContent({ lang }: { lang: Locale }) {
  const t = cookingCopy[lang];
  const [selectedDishId, setSelectedDishId] = useState<string | null>(null);

  const dishesQuery = useQuery({
    queryKey: ["public", "dishes"],
    queryFn: ({ signal }) => catalog<DishList>("/dishes/", signal),
    staleTime: 30_000,
  });

  const productsQuery = useInfiniteQuery({
    queryKey: ["public", "cooked-products", selectedDishId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const qs = new URLSearchParams({ orderType: "cooked" });
      if (selectedDishId) qs.set("dishId", selectedDishId);
      if (pageParam) qs.set("cursor", pageParam);
      return catalog<CardPage>(`/products/?${qs.toString()}`, signal);
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 30_000,
  });

  const dishes = dishesQuery.data?.items ?? [];
  const items = productsQuery.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="space-y-s24">
      <header className="space-y-s8">
        <h1 className="display text-web-3xl text-ink md:text-web-4xl">{t.title}</h1>
        <p className="max-w-s62ch text-web-base text-ink-2">{t.subtitle}</p>
      </header>

      {dishesQuery.isPending ? (
        <div className="flex flex-wrap gap-s8" aria-busy="true">
          <span aria-hidden className="h-touch w-s88 rounded-control bg-surface-muted motion-safe:animate-pulse" />
          <span aria-hidden className="h-touch w-s88 rounded-control bg-surface-muted motion-safe:animate-pulse" />
          <span aria-hidden className="h-touch w-s88 rounded-control bg-surface-muted motion-safe:animate-pulse" />
        </div>
      ) : dishesQuery.isError && !dishesQuery.data ? (
        <div role="alert" className="flex flex-wrap items-center gap-s12 text-web-sm text-danger">
          <span>{t.dishesLoadError}</span>
          <Button
            type="button"
            className={`${BUTTON_QUIET} px-s12 py-s6 text-web-sm`}
            onClick={() => void dishesQuery.refetch()}
          >
            {t.error.retry}
          </Button>
        </div>
      ) : dishes.length > 0 ? (
        <div
          role="group"
          aria-label={t.dishesFilterLabel}
          className="flex flex-wrap gap-s8"
        >
          <Button
            type="button"
            aria-pressed={selectedDishId === null}
            onClick={() => setSelectedDishId(null)}
            className={chipClass(selectedDishId === null)}
          >
            {t.allDishes}
          </Button>
          {dishes.map((dish) => {
            const active = selectedDishId === dish.id;
            return (
              <Button
                key={dish.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedDishId(active ? null : dish.id)}
                className={chipClass(active)}
              >
                {text(dish.name, lang)}
              </Button>
            );
          })}
        </div>
      ) : null}

      {productsQuery.isError && !productsQuery.data ? (
        <Card>
          <ErrorState
            heading="h2"
            icon={<WarningCircleIcon size={40} />}
            title={t.error.title}
            description={loadErrorText(t.error, productsQuery.error)}
            action={
              <Button
                type="button"
                className={BUTTON_QUIET}
                onClick={() => void productsQuery.refetch()}
              >
                {t.error.retry}
              </Button>
            }
          />
        </Card>
      ) : productsQuery.isPending ? (
        <div aria-busy="true">
          <p className="sr-only" role="status">
            {t.loading}
          </p>
          <ul className={GRID}>
            <CardSkeletons count={6} />
          </ul>
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            heading="h2"
            icon={<StorefrontIcon size={40} />}
            title={t.empty.title}
            description={t.empty.body}
            action={
              selectedDishId ? (
                <Button
                  type="button"
                  className={BUTTON_QUIET}
                  onClick={() => setSelectedDishId(null)}
                >
                  {t.empty.clearFilter}
                </Button>
              ) : (
                <Link className={BUTTON_QUIET} href={url(lang, "products/")}>
                  {t.empty.allProducts}
                </Link>
              )
            }
          />
        </Card>
      ) : (
        <>
          <ul className={GRID}>
            {items.map((product) => (
              <li key={product.id}>
                <ProductCard lang={lang} product={product} heading="h2" />
              </li>
            ))}
          </ul>
          {productsQuery.hasNextPage && (
            <div className="flex justify-center pt-s16">
              <Button
                type="button"
                loading={productsQuery.isFetchingNextPage}
                className={BUTTON}
                onClick={() => void productsQuery.fetchNextPage()}
              >
                {t.loadMore}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function DishesBrowser({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="kitchens" lang={lang}>
      <DishesContent lang={lang} />
    </FeatureGate>
  );
}
