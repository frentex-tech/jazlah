"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
import {
  CalendarBlankIcon,
  ClockIcon,
  UsersIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { text } from "@/catalog";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { visitsCopy } from "@/content/visits";
import { formatDay, formatWindow } from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import {
  statusBadgeTone,
  type VisitBooking,
  type VisitBookingPage,
  type VisitListTab,
} from "./helpers";

export function MyVisits({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="visits" lang={lang}>
      <Guard lang={lang}>{() => <MyVisitsContent lang={lang} />}</Guard>
    </FeatureGate>
  );
}

function MyVisitsContent({ lang }: { lang: Locale }) {
  const t = visitsCopy[lang];
  const router = useRouter();
  const searchParams = useSearchParams();
  const request = useBff();

  const rawWhen = searchParams.get("when");
  const tab: VisitListTab = rawWhen === "past" ? "past" : "upcoming";

  const query = useInfiniteQuery<VisitBookingPage>({
    queryKey: ["visits", "list", tab],
    initialPageParam: null as string | null,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ pageParam, signal }) =>
      request("/v1/customer/visits", "get", {
        signal,
        query: {
          when: tab,
          limit: 20,
          ...(typeof pageParam === "string" && pageParam
            ? { cursor: pageParam }
            : {}),
        },
      }),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void query.refetch();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [query]);

  function selectTab(next: VisitListTab) {
    if (next === tab) return;
    router.replace(`${url(lang, "visits/my/")}?when=${next}`);
  }

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="space-y-s20">
      <div
        role="tablist"
        aria-label={t.my.tabsLabel}
        className="flex flex-wrap gap-s8 border-b border-border pb-s12"
      >
        <Button
          type="button"
          role="tab"
          aria-selected={tab === "upcoming"}
          className={tab === "upcoming" ? BUTTON : BUTTON_QUIET}
          onClick={() => selectTab("upcoming")}
        >
          {t.my.tabUpcoming}
        </Button>
        <Button
          type="button"
          role="tab"
          aria-selected={tab === "past"}
          className={tab === "past" ? BUTTON : BUTTON_QUIET}
          onClick={() => selectTab("past")}
        >
          {t.my.tabPast}
        </Button>
      </div>

      {query.isPending ? (
        <div className="space-y-s12" aria-busy="true">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : query.isError && !query.data ? (
        <Card>
          <ErrorState
            icon={<WarningCircleIcon size={40} />}
            title={t.my.errorTitle}
            description={loadErrorText(
              {
                description: t.my.errorBody,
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
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarBlankIcon size={40} />}
            title={
              tab === "upcoming" ? t.my.emptyUpcomingTitle : t.my.emptyPastTitle
            }
            description={
              tab === "upcoming" ? t.my.emptyUpcomingBody : t.my.emptyPastBody
            }
            action={
              tab === "upcoming" ? (
                <Link href={url(lang, "visits/")} className={BUTTON}>
                  {t.my.browseFarms}
                </Link>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-s16">
          <ul className="space-y-s12">
            {items.map((booking) => (
              <li key={booking.id}>
                <VisitRow lang={lang} booking={booking} />
              </li>
            ))}
          </ul>

          {query.isFetchNextPageError && (
            <p role="alert" className="text-web-sm text-danger">
              {loadErrorText(
                {
                  description: t.my.errorBody,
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
                {query.isFetchingNextPage ? t.my.loadingMore : t.my.loadMore}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VisitRow({ lang, booking }: { lang: Locale; booking: VisitBooking }) {
  const t = visitsCopy[lang];
  const vendorName = text(booking.vendor.name, lang);
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-s12">
        <div className="min-w-0 space-y-s8">
          <div className="flex flex-wrap items-center gap-s8">
            <span className="text-web-xs font-semibold text-ink-2">
              {booking.number}
            </span>
            <Badge tone={statusBadgeTone(booking.status)}>
              {t.statuses[booking.status]}
            </Badge>
          </div>
          <h2 className="display text-web-lg text-ink">
            <bdi>{vendorName}</bdi>
          </h2>
          <div className="flex flex-wrap items-center gap-x-s16 gap-y-s6 text-web-sm text-ink-2">
            <span className="inline-flex items-center gap-s6">
              <CalendarBlankIcon aria-hidden size={16} className="text-primary" />
              {formatDay(lang, booking.date)}
            </span>
            <span className="inline-flex items-center gap-s6">
              <ClockIcon aria-hidden size={16} className="text-primary" />
              {formatWindow(lang, { start: booking.start, end: booking.end })}
            </span>
            <span className="inline-flex items-center gap-s6">
              <UsersIcon aria-hidden size={16} className="text-primary" />
              {t.booking.visitorsCount(booking.visitors)}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-s10">
          <div className="text-web-sm font-semibold text-ink">
            {booking.feeHalalas > 0 ? (
              <PriceTag lang={lang} halalas={booking.feeHalalas} />
            ) : (
              <span className="text-success">{t.hub.free}</span>
            )}
          </div>
          <Link
            href={url(lang, `visits/my/${booking.id}/`)}
            className={BUTTON_QUIET}
          >
            {t.my.viewDetails}
          </Link>
        </div>
      </div>
    </Card>
  );
}
