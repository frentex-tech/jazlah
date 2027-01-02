"use client";
import { useEffect } from "react";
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
import { ClockIcon, TagIcon, WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { animalsCopy } from "@/content/animals";
import { formatDay } from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import {
  formatRiyadhDateTime,
  loadErrorText,
} from "@/features/shared/display";
import { PrivatePhoto } from "@/features/shared/PrivatePhoto";
import { url, type Locale } from "@/site";
import {
  animalStatusLabel,
  animalStatusTone,
  bilingualName,
  type ReservedAnimal,
  type ReservedAnimalPage,
} from "./helpers";

export function AnimalsList({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="visits" lang={lang}>
      <Guard lang={lang}>{() => <AnimalsListContent lang={lang} />}</Guard>
    </FeatureGate>
  );
}

function AnimalsListContent({ lang }: { lang: Locale }) {
  const t = animalsCopy[lang];
  const request = useBff();

  const query = useInfiniteQuery<ReservedAnimalPage>({
    queryKey: ["animals", "list"],
    initialPageParam: null as string | null,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: "20" });
      if (typeof pageParam === "string" && pageParam) {
        params.set("cursor", pageParam);
      }
      return request("/v1/customer/animals", "get", {
        signal,
        query: params,
      });
    },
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

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const loadedAt = query.dataUpdatedAt || 0;

  if (query.isPending) {
    return (
      <div className="space-y-s12" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (query.isError && !query.data) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.list.errorTitle}
          description={loadErrorText(
            {
              description: t.list.errorBody,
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
              {t.list.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          heading="h2"
          icon={<TagIcon size={40} />}
          title={t.list.emptyTitle}
          description={t.list.emptyBody}
          action={
            <Link href={url(lang, "visits/")} className={BUTTON}>
              {t.nav.browseFarms}
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-s16">
      <ul className="space-y-s12">
        {items.map((animal) => (
          <li key={animal.id}>
            <AnimalRow
              lang={lang}
              animal={animal}
              loadedAt={loadedAt}
              reload={() => void query.refetch()}
            />
          </li>
        ))}
      </ul>

      {query.isFetchNextPageError && (
        <p role="alert" className="text-web-sm text-danger">
          {loadErrorText(
            {
              description: t.list.errorBody,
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
            {query.isFetchingNextPage ? t.list.loadingMore : t.list.loadMore}
          </Button>
        </div>
      )}
    </div>
  );
}

function nextStepHint(lang: Locale, animal: ReservedAnimal): string | null {
  const l = animalsCopy[lang].list;
  if (animal.status === "reserved") {
    if (animal.paymentPending) return l.nextStepConfirming;
    if (animal.depositDueAt) {
      return l.nextStepPayDeposit(
        formatRiyadhDateTime(lang, animal.depositDueAt),
      );
    }
    return l.nextStepPayDepositPlain;
  }
  if (animal.status === "deposit_paid") {
    return l.nextStepSchedule;
  }
  if (animal.status === "scheduled" && animal.order) {
    if (animal.order.status === "pending_payment") {
      return l.nextStepOrderPaymentPending;
    }
    return l.nextStepScheduled(formatDay(lang, animal.order.fulfilmentDate));
  }
  if (animal.status === "linked_occasion") {
    return l.nextStepOccasion;
  }
  return null;
}

function AnimalRow({
  lang,
  animal,
  loadedAt,
  reload,
}: {
  lang: Locale;
  animal: ReservedAnimal;
  loadedAt: number;
  reload: () => void;
}) {
  const t = animalsCopy[lang];
  const productName = bilingualName(animal.product, lang);
  const sizeName = bilingualName(animal.size, lang);
  const vendorName = bilingualName(animal.vendor, lang);
  const hint = nextStepHint(lang, animal);

  return (
    <Card>
      <div className="flex flex-col gap-s16 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-s14">
          {animal.photo ? (
            <div className="size-s72 shrink-0 overflow-hidden rounded-control bg-surface">
              <PrivatePhoto
                src={animal.photo.url}
                alt={t.detail.photoAlt(productName, animal.tagNumber)}
                loadedAt={loadedAt}
                reload={reload}
                className="size-full object-cover"
              />
            </div>
          ) : animal.product.imageUrl ? (
            <div className="size-s72 shrink-0 overflow-hidden rounded-control bg-surface">
              <img
                src={animal.product.imageUrl}
                alt={t.detail.photoAlt(productName, animal.tagNumber)}
                className="size-full object-cover"
              />
            </div>
          ) : null}

          <div className="min-w-0 space-y-s6">
            <div className="flex flex-wrap items-center gap-s8">
              <span className="text-web-xs font-semibold text-ink-2">
                {animal.number}
              </span>
              <Badge tone={animalStatusTone(animal.status)}>
                {animalStatusLabel(
                  lang,
                  animal.status,
                  animal.order?.fulfilmentDate,
                )}
              </Badge>
            </div>

            <h2 className="display text-web-lg text-ink">
              <bdi>
                {productName} · {sizeName}
              </bdi>
            </h2>

            <div className="flex flex-wrap items-center gap-x-s16 gap-y-s4 text-web-sm text-ink-2">
              <span>
                <bdi>{vendorName}</bdi>
              </span>
              <span className="inline-flex items-center gap-s4">
                <TagIcon aria-hidden size={14} className="text-primary" />
                {t.list.tagLabel}: <bdi className="font-semibold text-ink">{animal.tagNumber}</bdi>
              </span>
            </div>

            {hint && (
              <p className="inline-flex items-center gap-s6 text-web-xs font-medium text-primary">
                <ClockIcon aria-hidden size={14} />
                <span>{hint}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-row items-center justify-between gap-s12 sm:flex-col sm:items-end">
          <div className="text-end">
            <p className="text-web-xs text-ink-2">{t.list.agreedLabel}</p>
            <p className="text-web-sm font-bold text-ink">
              <PriceTag lang={lang} halalas={animal.agreedPriceHalalas} />
            </p>
          </div>
          <Link
            href={url(lang, `animals/${animal.id}/`)}
            className={BUTTON_QUIET}
          >
            {t.list.viewDetails}
          </Link>
        </div>
      </div>
    </Card>
  );
}
