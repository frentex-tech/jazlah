"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  PriceTag,
  Skeleton,
} from "@jazlah/ui";
import { formatNumber } from "@jazlah/ui/format";
import {
  MapPinIcon,
  StarIcon,
  StorefrontIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { catalog, text } from "@/catalog";
import { cityName } from "@/cities";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { landing } from "@/content/landing";
import { visitsCopy } from "@/content/visits";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { loadErrorText } from "@/features/shared/display";
import { StoreCover, StoreLogo } from "@/features/stores/StorePhoto";
import { url, type Locale } from "@/site";
import type { VisitVendor, VisitVendorPage } from "./helpers";

export function VisitsHub({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="visits" lang={lang}>
      <VisitsHubContent lang={lang} />
    </FeatureGate>
  );
}

function VisitsHubContent({ lang }: { lang: Locale }) {
  const t = visitsCopy[lang];
  const query = useInfiniteQuery<VisitVendorPage>({
    queryKey: ["public", "visit-vendors"],
    initialPageParam: null as string | null,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: ({ pageParam, signal }) => {
      const qs = new URLSearchParams({ limit: "20" });
      if (typeof pageParam === "string" && pageParam) {
        qs.set("cursor", pageParam);
      }
      return catalog<VisitVendorPage>(`/visit-vendors/?${qs.toString()}`, signal);
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  const farms = query.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="space-y-s32">
      <header className="max-w-s70ch space-y-s12">
        <h1 className="display text-web-3xl text-ink md:text-web-4xl">
          {t.hub.title}
        </h1>
        <p className="text-web-base text-ink-2">{t.hub.subtitle}</p>
      </header>

      <section
        aria-labelledby="visits-how-heading"
        className="rounded-card border border-border bg-surface p-s20 md:p-s24"
      >
        <h2
          id="visits-how-heading"
          className="display text-web-lg text-ink md:text-web-xl"
        >
          {t.hub.howTitle}
        </h2>
        <ol className="mt-s12 grid gap-s12 text-web-sm text-ink-2 md:grid-cols-3 md:gap-s20">
          {t.hub.howSteps.map((step, index) => (
            <li key={index} className="flex items-start gap-s10">
              <span
                aria-hidden
                className="flex h-s24 w-s24 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-web-xs font-bold text-primary"
              >
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {query.isPending ? (
        <div
          className="grid grid-cols-1 gap-s20 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {[0, 1, 2].map((i) => (
            <Card key={i}>
              <div className="space-y-s12">
                <Skeleton />
                <Skeleton />
                <Skeleton />
              </div>
            </Card>
          ))}
        </div>
      ) : query.isError && !query.data ? (
        <Card>
          <ErrorState
            icon={<WarningCircleIcon size={40} />}
            title={t.hub.errorTitle}
            description={loadErrorText(
              {
                description: t.hub.errorBody,
                rateLimited: t.errors.rateLimited,
              },
              query.error,
            )}
            action={
              <Button
                type="button"
                className={BUTTON_QUIET}
                onClick={() => void query.refetch()}
              >
                {t.hub.retry}
              </Button>
            }
          />
        </Card>
      ) : farms.length === 0 ? (
        <Card>
          <EmptyState
            icon={<StorefrontIcon size={40} />}
            title={t.hub.emptyTitle}
            description={t.hub.emptyBody}
            action={
              <Link href={url(lang, "stores/")} className={BUTTON}>
                {t.hub.emptyAction}
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-s24">
          <ul className="grid grid-cols-1 gap-s20 sm:grid-cols-2 lg:grid-cols-3">
            {farms.map((farm) => (
              <li key={farm.id} className="min-w-0">
                <FarmCard lang={lang} vendor={farm} />
              </li>
            ))}
          </ul>

          {query.isFetchNextPageError && (
            <p role="alert" className="text-web-sm text-danger">
              {loadErrorText(
                {
                  description: t.hub.errorBody,
                  rateLimited: t.errors.rateLimited,
                },
                query.error,
              )}
            </p>
          )}

          {query.hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                className={BUTTON_QUIET}
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? t.hub.loadingMore : t.hub.loadMore}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FarmCard({ lang, vendor }: { lang: Locale; vendor: VisitVendor }) {
  const t = visitsCopy[lang];
  const name = text(vendor.name, lang);
  const city = vendor.city ? cityName(vendor.city, lang) : null;
  const place = vendor.farm.address;
  const hasRating =
    vendor.ratingAverage !== null &&
    vendor.ratingCount !== null &&
    vendor.ratingCount > 0;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-white">
      <div className="relative h-s160 w-full overflow-hidden bg-surface">
        <StoreCover src={vendor.coverImageUrl} />
      </div>
      <div className="flex flex-1 flex-col gap-s12 p-s16">
        <div className="flex items-start gap-s12">
          <StoreLogo src={vendor.logoUrl} />
          <div className="min-w-0 flex-1">
            <h2 className="display truncate text-web-lg text-ink">
              <bdi>{name}</bdi>
            </h2>
            <div className="mt-s4 flex flex-wrap items-center gap-x-s10 gap-y-s4 text-web-xs text-ink-2">
              <Badge tone="neutral">{t.hub.certifiedFarm}</Badge>
              {hasRating && (
                <span className="inline-flex items-center gap-s4 font-medium text-ink">
                  <StarIcon
                    aria-hidden
                    size={14}
                    weight="fill"
                    className="text-gold-bright"
                  />
                  <span className="sr-only">{landing[lang].rating}</span>
                  <span>{vendor.ratingAverage!.toFixed(1)}</span>
                  <span className="text-ink-2">
                    ({formatNumber(vendor.ratingCount!)})
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {(city || place) && (
          <div className="flex items-start gap-s6 text-web-sm text-ink-2">
            <MapPinIcon
              aria-hidden
              size={16}
              className="mt-s4 shrink-0 text-primary"
            />
            <span className="min-w-0 break-words">
              {city && <bdi>{city}</bdi>}
              {city && place ? (lang === "ar" ? " — " : " — ") : null}
              {place && <bdi>{place}</bdi>}
            </span>
          </div>
        )}

        <div className="mt-auto space-y-s8 border-t border-border pt-s12">
          <div className="flex flex-wrap items-baseline justify-between gap-s8">
            <span className="text-web-xs text-ink-2">
              {t.hub.feePerVisit}
            </span>
            {vendor.visitFeeHalalas === 0 ? (
              <span className="font-semibold text-success">{t.hub.free}</span>
            ) : (
              <span className="font-semibold text-ink">
                <PriceTag lang={lang} halalas={vendor.visitFeeHalalas} />
              </span>
            )}
          </div>
          {vendor.visitFeeHalalas > 0 && vendor.feeCreditAvailable && (
            <p className="text-web-xs text-ink-2">{t.hub.feeCreditNote}</p>
          )}
          <Link
            href={url(lang, `visits/${vendor.id}/`)}
            className={`${BUTTON} w-full justify-center`}
          >
            {t.hub.bookAction}
          </Link>
        </div>
      </div>
    </article>
  );
}
