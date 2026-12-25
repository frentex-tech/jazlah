"use client";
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
import { WarningCircleIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { occasionsCopy } from "@/content/occasions";
import { formatDay } from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import { useOccasionRequests } from "./api";
import { statusTone } from "./helpers";

export function OccasionRequestsList({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="occasions" lang={lang}>
      <Guard lang={lang}>{() => <OccasionRequestsInner lang={lang} />}</Guard>
    </FeatureGate>
  );
}

function OccasionRequestsInner({ lang }: { lang: Locale }) {
  const t = occasionsCopy[lang];
  const query = useOccasionRequests(true, 20);

  if (query.isPending) {
    return (
      <div className="grid gap-s12" aria-busy="true">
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
          icon={<WarningCircleIcon size={36} />}
          title={t.errors.title}
          description={loadErrorText(t.errors, query.error)}
          action={
            <Button className={BUTTON_QUIET} onClick={() => void query.refetch()}>
              {t.errors.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (query.items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<WarningCircleIcon size={36} />}
          title={t.list.emptyTitle}
          description={t.list.emptyBody}
          action={
            <Link href={url(lang, "occasions/new/")} className={BUTTON}>
              {t.list.newCta}
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid gap-s16">
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <Link href={url(lang, "occasions/new/")} className={BUTTON}>
          {t.list.newCta}
        </Link>
      </div>

      <div className="grid gap-s12">
        {query.items.map((item) => {
          const actionLabel =
            item.nextAction && item.nextAction !== "cancel"
              ? t.detail.actions[item.nextAction]
              : null;
          return (
            <Card key={item.id}>
              <div className="grid gap-s12">
                <div className="flex flex-wrap items-center justify-between gap-s8">
                  <div className="flex flex-wrap items-center gap-s8">
                    <span className="display text-web-lg font-bold text-ink">
                      {item.number}
                    </span>
                    <span className="text-web-sm text-ink-2">
                      {text(item.type.name, lang)}
                    </span>
                  </div>
                  <Badge tone={statusTone(item.status)}>
                    {t.statuses[item.status]}
                  </Badge>
                </div>

                <p className="text-web-base text-ink">{text(item.summary, lang)}</p>

                <div className="flex flex-wrap items-center justify-between gap-s12 border-t border-border pt-s12 text-web-sm">
                  <div className="flex flex-wrap gap-x-s20 gap-y-s4 text-ink-2">
                    <span>
                      {t.list.eventDate}:{" "}
                      <strong className="text-ink">
                        {formatDay(lang, item.eventDate)}
                      </strong>
                    </span>
                    <span>
                      {t.list.total}:{" "}
                      <PriceTag lang={lang} halalas={item.totalHalalas} />
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-s8">
                    {actionLabel && (
                      <Badge tone="info">{actionLabel}</Badge>
                    )}
                    <Link
                      href={url(lang, `occasions/${item.id}/`)}
                      className={BUTTON_QUIET}
                    >
                      {t.list.openDetail}
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {query.hasNextPage && (
        <div className="flex justify-center">
          <Button
            className={BUTTON_QUIET}
            loading={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? t.list.loadingMore : t.list.loadMore}
          </Button>
        </div>
      )}
    </div>
  );
}
