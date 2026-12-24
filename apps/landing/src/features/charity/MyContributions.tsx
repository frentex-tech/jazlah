"use client";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  LoadMore,
  PriceTag,
  Skeleton,
} from "@jazlah/ui";
import { HandHeartIcon, WarningCircleIcon } from "@jazlah/icons";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { charityCopy } from "@/content/charity";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import {
  formatRiyadhDateTime,
  loadErrorText,
} from "@/features/shared/display";
import { useBffPages } from "@/features/shared/useBffPages";
import { url, type Locale } from "@/site";
import { charityBatchTitle, type CharityContribution } from "./helpers";
import { ProofMedia } from "./ProofMedia";

export function MyContributions({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="charity" lang={lang}>
      <Guard lang={lang}>{() => <ContributionsList lang={lang} />}</Guard>
    </FeatureGate>
  );
}

function ContributionCard({
  lang,
  contribution,
}: {
  lang: Locale;
  contribution: CharityContribution;
}) {
  const t = charityCopy[lang];
  const batchTitle = charityBatchTitle(lang, contribution.sacrifice);
  const statusClass =
    contribution.status === "paid"
      ? "text-success"
      : contribution.status === "failed"
        ? "text-danger"
        : "text-ink-2";

  return (
    <Card>
      <article className="grid grid-cols-1 gap-s16">
        <div className="flex flex-wrap items-start justify-between gap-s12">
          <div className="min-w-0">
            <h2 className="display text-web-xl text-ink break-words">
              {batchTitle}
            </h2>
            <p className={`mt-s4 text-web-sm font-medium ${statusClass}`}>
              {t.contributionStatuses[contribution.status]}
            </p>
          </div>
          <div className="sm:text-end">
            <p className="text-web-lg font-bold text-ink">
              <PriceTag lang={lang} halalas={contribution.amountHalalas} />
            </p>
            <p className="text-web-xs text-ink-2">
              {t.contributions.sharesAndAmount(contribution.shares)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-s4 text-web-sm text-ink-2">
          <p>
            {t.intentions[contribution.intention]}
            {contribution.onBehalfOf
              ? ` · ${t.contributions.forName(contribution.onBehalfOf)}`
              : ""}
          </p>
          <p>{formatRiyadhDateTime(lang, contribution.createdAt)}</p>
          {contribution.status === "paid" &&
            contribution.sacrifice.status === "open" && (
              <p>
                {t.contributions.waitingShares(
                  contribution.sacrifice.remainingShares,
                )}
              </p>
            )}
          {contribution.status === "paid" &&
            contribution.sacrifice.status === "full" && (
              <p>{t.contributions.waitingExecution}</p>
            )}
        </div>

        {contribution.sacrifice.status === "executed" && (
          <div className="border-t border-border pt-s16">
            <ProofMedia lang={lang} sacrifice={contribution.sacrifice} compact />
          </div>
        )}

        <div>
          <Link
            href={url(lang, `charity/${contribution.sacrifice.number}/`)}
            className="action-link text-web-sm"
          >
            {t.contributions.viewSacrifice}
          </Link>
        </div>
      </article>
    </Card>
  );
}

function ContributionsList({ lang }: { lang: Locale }) {
  const t = charityCopy[lang];
  const query = useBffPages({
    path: "/v1/customer/charity/contributions",
    queryKey: ["charity", "contributions"],
  });

  if (query.isPending) {
    return (
      <div className="grid grid-cols-1 gap-s16" aria-busy="true">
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
          title={t.errors.loadTitle}
          description={loadErrorText(t.errors, query.error)}
          action={
            <Button
              className={BUTTON_QUIET}
              onClick={() => void query.refetch()}
            >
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
          heading="h2"
          icon={<HandHeartIcon size={40} />}
          title={t.contributions.emptyTitle}
          description={t.contributions.emptyBody}
          action={
            <Link className={BUTTON} href={url(lang, "charity/")}>
              {t.contributions.emptyAction}
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-s16">
      {query.items.map((item) => (
        <ContributionCard key={item.id} lang={lang} contribution={item} />
      ))}
      <LoadMore
        hasMore={query.hasNextPage}
        loading={query.isFetchingNextPage}
        error={
          query.isError && query.items.length > 0
            ? loadErrorText(t.errors, query.error)
            : null
        }
        label={t.hub.loadMore}
        loadingLabel={t.hub.loadingMore}
        retryLabel={t.errors.retry}
        onLoadMore={() => void query.fetchNextPage()}
      />
    </div>
  );
}
