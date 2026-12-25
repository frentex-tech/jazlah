"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Badge, Button, Card, EmptyState, ErrorState, Link, Skeleton } from "@jazlah/ui";
import { CalendarCheckIcon, WarningCircleIcon } from "@jazlah/icons";
import { catalog, text, type CardPage } from "@/catalog";
import { CardSkeletons, GRID, ProductCard } from "@/components/catalog/ProductCard";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { adhaCopy } from "@/content/adha";
import { formatDay, formatWindow } from "@/features/checkout/helpers";
import { FeatureGate } from "@/features/settings/useFeatures";
import { formatRiyadhDate, loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import { useAdhaSeason } from "./api";
import { seasonPhaseLabel } from "./helpers";

function AdhaSeasonContent({ lang }: { lang: Locale }) {
  const t = adhaCopy[lang];
  const seasonQuery = useAdhaSeason();
  const season = seasonQuery.season;

  const productsQuery = useInfiniteQuery({
    queryKey: ["adha-products"],
    enabled: !!season && season.phase !== "closed",
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const qs = new URLSearchParams({ orderType: "adha" });
      if (pageParam) qs.set("cursor", pageParam);
      return catalog<CardPage>(`/products/?${qs.toString()}`, signal);
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 30_000,
  });

  if (seasonQuery.isPending) {
    return (
      <div className="space-y-s24" aria-busy="true">
        <p className="sr-only" role="status">
          {t.loading}
        </p>
        <Skeleton />
        <Skeleton />
        <ul className={GRID}>
          <CardSkeletons count={3} />
        </ul>
      </div>
    );
  }

  if (seasonQuery.isNotFound) {
    return (
      <Card>
        <EmptyState
          heading="h1"
          icon={<CalendarCheckIcon size={40} />}
          title={t.noSeason.title}
          description={t.noSeason.body}
          action={
            <Link className={BUTTON_QUIET} href={url(lang, "products/")}>
              {t.noSeason.browseProducts}
            </Link>
          }
        />
      </Card>
    );
  }

  if (seasonQuery.isError && !season) {
    return (
      <Card>
        <ErrorState
          heading="h1"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={loadErrorText(t.error, seasonQuery.error)}
          action={
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void seasonQuery.refetch()}
            >
              {t.error.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (!season) return null;

  const phaseText = seasonPhaseLabel(lang, season);
  const products = productsQuery.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="space-y-s32">
      <header className="space-y-s12">
        <div className="flex flex-wrap items-center gap-s12">
          <p className="text-web-sm font-semibold text-primary">{t.eyebrow}</p>
          <Badge tone={season.phase === "closed" ? "neutral" : "success"}>
            {phaseText}
          </Badge>
        </div>
        <h1 className="display text-web-3xl text-ink md:text-web-4xl">
          {t.hijriYear(season.hijriYear)}
        </h1>
        <p className="max-w-s62ch text-web-base text-ink-2">
          {t.cancelRule(season.cancelUntilHoursBefore)}
        </p>
      </header>

      <Card>
        <dl className="grid gap-s16 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-web-xs text-ink-2">{t.dates.eidDay}</dt>
            <dd className="mt-s4 font-semibold text-ink">
              {formatDay(lang, season.eidDate)}
            </dd>
          </div>
          <div>
            <dt className="text-web-xs text-ink-2">{t.dates.bookingOpens}</dt>
            <dd className="mt-s4 font-semibold text-ink">
              {formatRiyadhDate(lang, season.bookingOpensAt)}
            </dd>
          </div>
          {season.earlyBookingEndsAt && (
            <div>
              <dt className="text-web-xs text-ink-2">{t.dates.earlyEnds}</dt>
              <dd className="mt-s4 font-semibold text-ink">
                {formatRiyadhDate(lang, season.earlyBookingEndsAt)}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-web-xs text-ink-2">{t.dates.lastBooking}</dt>
            <dd className="mt-s4 font-semibold text-ink">
              {formatDay(lang, season.lastBookingDate)}
            </dd>
          </div>
        </dl>
      </Card>

      {season.days.length > 0 && (
        <section aria-labelledby="adha-days-heading" className="space-y-s12">
          <h2 id="adha-days-heading" className="display text-web-2xl text-ink">
            {t.daysHeading}
          </h2>
          <div className="grid gap-s12 sm:grid-cols-2 lg:grid-cols-4">
            {season.days.map((day) => (
              <Card key={day.date}>
                <p className="font-bold text-ink">{text(day.label, lang)}</p>
                <p className="mt-s4 text-web-xs text-ink-2">
                  {formatDay(lang, day.date)}
                </p>
                <ul className="mt-s12 space-y-s6 text-web-sm text-ink-2">
                  {day.slots.map((slot) => (
                    <li key={`${day.date}-${slot.start}`}>
                      {formatWindow(lang, slot)}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>
      )}

      {season.phase !== "closed" && (
        <section aria-labelledby="adha-products-heading" className="space-y-s16">
          <h2 id="adha-products-heading" className="display text-web-2xl text-ink">
            {t.productsHeading}
          </h2>
          {productsQuery.isError && !productsQuery.data ? (
            <Card>
              <ErrorState
                heading="h3"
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
            <ul className={GRID} aria-busy="true">
              <CardSkeletons count={6} />
            </ul>
          ) : products.length === 0 ? (
            <Card>
              <EmptyState
                heading="h3"
                icon={<CalendarCheckIcon size={40} />}
                title={t.emptyProducts.title}
                description={t.emptyProducts.body}
              />
            </Card>
          ) : (
            <>
              <ul className={GRID}>
                {products.map((product) => (
                  <li key={product.id}>
                    <ProductCard lang={lang} product={product} heading="h3" />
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
        </section>
      )}
    </div>
  );
}

export function AdhaSeasonView({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="adha" lang={lang}>
      <AdhaSeasonContent lang={lang} />
    </FeatureGate>
  );
}
