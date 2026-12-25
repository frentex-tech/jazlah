"use client";

import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  ListRow,
  LoadMore,
  PriceTag,
  Skeleton,
} from "@jazlah/ui";
import { formatNumber, sar as formatMoney } from "@jazlah/ui/format";
import {
  ArrowUpIcon,
  ClockIcon,
  CoinsIcon,
  HandHeartIcon,
  MinusIcon,
  PlusIcon,
  ReceiptIcon,
  SealCheckIcon,
  StarIcon,
  TagIcon,
  UserIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import {
  loyaltyCopy,
  type BonusActionKind,
  type LoyaltyTier,
  type PointsTxType,
} from "@/content/loyalty";
import { Guard } from "@/features/customer/session";
import {
  formatRiyadhDate,
  formatRiyadhDateTime,
  loadErrorText,
} from "@/features/shared/display";
import { useBffPages } from "@/features/shared/useBffPages";
import { url, type Locale } from "@/site";

function tierTone(tier: LoyaltyTier): "neutral" | "warning" | "info" {
  switch (tier) {
    case "silver":
      return "neutral";
    case "gold":
      return "warning";
    case "platinum":
      return "info";
  }
}

function bonusIcon(action: BonusActionKind): ReactNode {
  switch (action) {
    case "story_published":
      return <SealCheckIcon size={20} />;
    case "rating":
      return <StarIcon size={20} />;
    case "referral":
      return <UserIcon size={20} />;
    case "charity_contribution":
      return <HandHeartIcon size={20} />;
  }
}

function txIcon(type: PointsTxType): ReactNode {
  switch (type) {
    case "earn":
      return <CoinsIcon size={20} />;
    case "bonus":
      return <StarIcon size={20} />;
    case "redeem":
      return <TagIcon size={20} />;
    case "expire":
      return <ClockIcon size={20} />;
    case "reversal":
      return <ArrowUpIcon size={20} />;
    case "admin_credit":
      return <PlusIcon size={20} />;
    case "admin_debit":
      return <MinusIcon size={20} />;
  }
}

export function PointsView({ lang }: { lang: Locale }) {
  return <Guard lang={lang}>{() => <PointsContent lang={lang} />}</Guard>;
}

function PointsContent({ lang }: { lang: Locale }) {
  const t = loyaltyCopy[lang];
  const request = useBff();

  const pointsQuery = useQuery({
    queryKey: ["points"],
    queryFn: ({ signal }) => request("/v1/customer/points", "get", { signal }),
    retry: false,
  });

  const txQuery = useBffPages({
    path: "/v1/customer/points/transactions",
    queryKey: ["points", "transactions"],
  });

  if (pointsQuery.isPending) {
    return (
      <div className="grid gap-s16" aria-busy="true">
        <div className="grid gap-s12 sm:grid-cols-2">
          <Skeleton />
          <Skeleton />
        </div>
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (pointsQuery.isError) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={loadErrorText(t.error, pointsQuery.error)}
          action={
            <Button
              className={BUTTON_QUIET}
              onClick={() => void pointsQuery.refetch()}
            >
              {t.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  const data = pointsQuery.data;
  const { tier } = data;
  const activeBonuses = data.bonusActions.filter((b) => b.points > 0);
  const isTopTier = tier.nextTier === null;
  const progressPercent = isTopTier
    ? 100
    : tier.nextThreshold && tier.nextThreshold > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round((tier.earnedPoints12m / tier.nextThreshold) * 100),
          ),
        )
      : 0;

  return (
    <div className="grid gap-s24">
      <div className="balance-card">
        <CoinsIcon aria-hidden size={40} className="shrink-0 text-gold-bright" />
        <div className="min-w-0">
          <p className="font-medium">{t.balanceLabel}</p>
          <p className="display mt-s4 text-web-4xl tabular-nums">
            {t.pointsCount(formatNumber(data.balancePoints))}
          </p>
          <p className="mt-s8 text-web-sm">
            {data.expiringPoints > 0 && data.expiringAt
              ? t.expiringNotice(
                  formatNumber(data.expiringPoints),
                  formatRiyadhDate(lang, data.expiringAt),
                )
              : t.expiringNone}
          </p>
        </div>
        <div className="balance-side">
          <p className="text-web-sm">{t.valueLabel}</p>
          <p className="display mt-s4 text-web-2xl text-gold-bright tabular-nums">
            <PriceTag lang={lang} halalas={data.balanceValueHalalas} />
          </p>
        </div>
      </div>

      <Card>
        <div className="grid gap-s12">
          <div className="flex flex-wrap items-center justify-between gap-s8">
            <h2 className="display text-web-xl text-ink">{t.tierTitle}</h2>
            <Badge tone={tierTone(tier.current)}>{t.tiers[tier.current]}</Badge>
          </div>

          <div
            role="progressbar"
            aria-label={t.tierProgressLabel}
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-s8 w-full overflow-hidden rounded-control bg-surface-muted"
          >
            <div
              className="h-full rounded-control bg-primary"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {isTopTier ? (
            <p className="text-web-sm text-ink-2">
              {t.tierTopReached(formatNumber(tier.earnedPoints12m))}
            </p>
          ) : (
            <div className="grid gap-s4 text-web-sm text-ink-2">
              {tier.nextThreshold !== null && (
                <p>
                  {t.tierProgressText(
                    formatNumber(tier.earnedPoints12m),
                    formatNumber(tier.nextThreshold),
                    t.tiers[tier.nextTier!],
                  )}
                </p>
              )}
              {tier.pointsToNext !== null && (
                <p className="font-medium text-ink">
                  {t.tierPointsToNext(
                    formatNumber(tier.pointsToNext),
                    t.tiers[tier.nextTier!],
                  )}
                </p>
              )}
            </div>
          )}

          <div className="border-t border-border pt-s12 text-web-sm text-ink-2">
            <p className="font-semibold text-ink">{t.rulesTitle}</p>
            <p className="mt-s4">
              {t.earnRate(formatNumber(data.pointsPerRiyal))}
            </p>
            <p className="mt-s4">
              {t.redeemRate(
                formatMoney(data.halalasPerPoint, lang),
                formatNumber(data.minimumRedeemPoints),
                formatNumber(data.maxRedeemPercent),
              )}
            </p>
          </div>
        </div>
      </Card>

      {activeBonuses.length > 0 && (
        <section aria-labelledby="loyalty-bonus-heading" className="grid gap-s12">
          <h2
            id="loyalty-bonus-heading"
            className="display text-web-2xl text-ink"
          >
            {t.waysToEarnTitle}
          </h2>
          <Card>
            <div className="divide-y divide-border">
              {activeBonuses.map((item) => (
                <div key={item.action} className="py-s4 first:pt-0 last:pb-0">
                  <ListRow
                    icon={bonusIcon(item.action)}
                    title={t.bonusActions[item.action]}
                    end={
                      <Badge tone="success">
                        {t.bonusPoints(formatNumber(item.points))}
                      </Badge>
                    }
                  />
                </div>
              ))}
            </div>
          </Card>
        </section>
      )}

      <section aria-labelledby="loyalty-history-heading" className="grid gap-s12">
        <h2
          id="loyalty-history-heading"
          className="display text-web-2xl text-ink"
        >
          {t.historyTitle}
        </h2>

        {txQuery.isPending ? (
          <div className="grid gap-s12" aria-busy="true">
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        ) : txQuery.isError && txQuery.items.length === 0 ? (
          <Card>
            <ErrorState
              heading="h3"
              icon={<WarningCircleIcon size={40} />}
              title={t.error.title}
              description={loadErrorText(t.error, txQuery.error)}
              action={
                <Button
                  className={BUTTON_QUIET}
                  onClick={() => void txQuery.refetch()}
                >
                  {t.retry}
                </Button>
              }
            />
          </Card>
        ) : txQuery.items.length === 0 ? (
          <Card>
            <EmptyState
              heading="h3"
              icon={<CoinsIcon size={40} />}
              title={t.empty.title}
              description={t.empty.description}
              action={
                <Link className={BUTTON} href={url(lang, "products/")}>
                  {t.empty.cta}
                </Link>
              }
            />
          </Card>
        ) : (
          <Card>
            <div className="divide-y divide-border">
              {txQuery.items.map((tx) => {
                const positive = tx.points > 0;
                const negative = tx.points < 0;
                const amountClass = positive
                  ? "text-success"
                  : negative
                    ? "text-danger"
                    : "text-ink";
                const prefix = positive ? "+" : negative ? "−" : "";
                const subtitleParts = [
                  tx.orderNumber ? t.orderNumber(tx.orderNumber) : null,
                  tx.note,
                  t.balanceAfter(formatNumber(tx.balanceAfterPoints)),
                  formatRiyadhDateTime(lang, tx.createdAt),
                ].filter((part): part is string => !!part);

                return (
                  <div key={tx.id} className="py-s4 first:pt-0 last:pb-0">
                    <ListRow
                      icon={txIcon(tx.type)}
                      title={t.txTypes[tx.type]}
                      subtitle={
                        <span className="grid gap-s4">
                          {subtitleParts.map((line, index) => (
                            <span key={index} className="block break-words">
                              {line}
                            </span>
                          ))}
                        </span>
                      }
                      end={
                        <span className={amountClass}>
                          {prefix}
                          {t.pointsCount(formatNumber(Math.abs(tx.points)))}
                        </span>
                      }
                      href={
                        tx.orderId
                          ? url(lang, `orders/${tx.orderId}/`)
                          : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <LoadMore
          hasMore={txQuery.hasNextPage}
          loading={txQuery.isFetchingNextPage}
          error={
            txQuery.isError && txQuery.items.length > 0
              ? loadErrorText(t.error, txQuery.error)
              : null
          }
          label={t.loadMore}
          loadingLabel={t.loadingMore}
          retryLabel={t.retry}
          onLoadMore={() => void txQuery.fetchNextPage()}
        />
      </section>
    </div>
  );
}
