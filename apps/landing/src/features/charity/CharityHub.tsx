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
  StatCard,
} from "@jazlah/ui";
import { formatNumber } from "@jazlah/ui/format";
import {
  CheckCircleIcon,
  HandHeartIcon,
  UserIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { charityCopy } from "@/content/charity";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import { useCharitySacrifices, useCharityStats } from "./api";
import {
  charityBatchTitle,
  hasMonthlyStats,
  takenShares,
  type CharitySacrifice,
} from "./helpers";
import { ProofMedia } from "./ProofMedia";

function ShareProgress({
  taken,
  total,
}: {
  taken: number;
  total: number;
}) {
  const safeTotal = Math.max(1, total);
  const clampedTaken = Math.min(safeTotal, Math.max(0, taken));
  const cells = Math.min(safeTotal, 14);
  const filledCells = Math.round((clampedTaken / safeTotal) * cells);

  return (
    <div
      className="flex gap-s4"
      aria-hidden="true"
    >
      {Array.from({ length: cells }, (_, index) => (
        <span
          key={index}
          className={
            index < filledCells
              ? "h-s4 flex-1 bg-primary"
              : "h-s4 flex-1 bg-border"
          }
        />
      ))}
    </div>
  );
}

function OpenSacrificeCard({
  lang,
  sacrifice,
}: {
  lang: Locale;
  sacrifice: CharitySacrifice;
}) {
  const t = charityCopy[lang];
  const title = charityBatchTitle(lang, sacrifice);
  const taken = takenShares(sacrifice);

  return (
    <Card>
      <article className="grid grid-cols-1 gap-s16">
        <div className="flex flex-wrap items-start justify-between gap-s12">
          <div className="min-w-0">
            <h3 className="display text-web-xl text-ink break-words">
              {title}
            </h3>
            <p className="mt-s4 text-web-sm text-ink-2">
              {t.hub.sharesLeftOf(sacrifice.remainingShares, sacrifice.totalShares)}
            </p>
          </div>
          <div className="sm:text-end">
            <p className="text-web-xs text-ink-2">{t.hub.pricePerShare}</p>
            <p className="text-web-lg font-bold text-ink">
              <PriceTag lang={lang} halalas={sacrifice.priceHalalasPerShare} />
            </p>
          </div>
        </div>

        <ShareProgress taken={taken} total={sacrifice.totalShares} />

        <div>
          <Link
            href={url(lang, `charity/${sacrifice.number}/`)}
            className={BUTTON}
          >
            {sacrifice.remainingShares > 0
              ? t.hub.contributeAction
              : t.contributions.viewSacrifice}
          </Link>
        </div>
      </article>
    </Card>
  );
}

function ExecutedSacrificeCard({
  lang,
  sacrifice,
}: {
  lang: Locale;
  sacrifice: CharitySacrifice;
}) {
  const t = charityCopy[lang];
  const title = charityBatchTitle(lang, sacrifice);

  return (
    <Card>
      <article className="grid grid-cols-1 gap-s16">
        <div className="flex flex-wrap items-baseline justify-between gap-s8">
          <h3 className="display text-web-xl text-ink break-words">{title}</h3>
          <Link
            href={url(lang, `charity/${sacrifice.number}/`)}
            className="action-link text-web-sm"
          >
            {t.hub.viewProofAction}
          </Link>
        </div>
        <ProofMedia lang={lang} sacrifice={sacrifice} compact />
      </article>
    </Card>
  );
}

export function CharityHub({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="charity" lang={lang}>
      <CharityHubContent lang={lang} />
    </FeatureGate>
  );
}

function CharityHubContent({ lang }: { lang: Locale }) {
  const t = charityCopy[lang];
  const statsQuery = useCharityStats();
  const openQuery = useCharitySacrifices("open");
  const executedQuery = useCharitySacrifices("executed");

  const showStats = hasMonthlyStats(statsQuery.data);

  return (
    <div className="grid grid-cols-1 gap-s32">
      <section className="grid grid-cols-1 gap-s16" aria-labelledby="charity-hub-title">
        <div className="flex flex-wrap items-start justify-between gap-s16">
          <div className="max-w-s70ch">
            <h1
              id="charity-hub-title"
              className="display text-web-3xl text-ink"
            >
              {t.title}
            </h1>
            <p className="mt-s8 text-web-lg text-ink-2">{t.subtitle}</p>
          </div>
          <Link
            href={url(lang, "charity/contributions/")}
            className={BUTTON_QUIET}
          >
            {t.myContributionsLink}
          </Link>
        </div>

        <Card>
          <div className="grid grid-cols-1 gap-s16">
            <div>
              <h2 className="display text-web-2xl text-ink">{t.how.title}</h2>
              <p className="mt-s8 text-web-sm text-ink-2">{t.how.intro}</p>
            </div>
            <ol className="grid grid-cols-1 gap-s16 md:grid-cols-2">
              {t.how.steps.map((step, index) => (
                <li key={step.title} className="flex items-start gap-s12">
                  <span
                    aria-hidden="true"
                    className="grid size-s28 shrink-0 place-items-center rounded-full border border-border-strong bg-bg text-web-sm font-bold text-primary"
                  >
                    {formatNumber(index + 1)}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-web-md font-semibold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-s4 text-web-sm text-ink-2">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </section>

      {showStats && statsQuery.data && (
        <section aria-labelledby="charity-stats-title" className="grid grid-cols-1 gap-s12">
          <h2
            id="charity-stats-title"
            className="display text-web-2xl text-ink"
          >
            {t.stats.title}
          </h2>
          <div className="grid grid-cols-1 gap-s12 sm:grid-cols-3">
            <StatCard
              icon={<HandHeartIcon size={24} />}
              label={t.stats.shares}
              value={formatNumber(statsQuery.data.sharesCount)}
            />
            <StatCard
              icon={<CheckCircleIcon size={24} />}
              label={t.stats.sacrifices}
              value={formatNumber(statsQuery.data.sacrificesExecuted)}
            />
            <StatCard
              icon={<UserIcon size={24} />}
              label={t.stats.families}
              value={formatNumber(statsQuery.data.familiesServed)}
            />
          </div>
        </section>
      )}

      <section aria-labelledby="charity-open-title" className="grid grid-cols-1 gap-s16">
        <h2 id="charity-open-title" className="display text-web-2xl text-ink">
          {t.hub.openTitle}
        </h2>

        {openQuery.isPending ? (
          <div className="grid grid-cols-1 gap-s16 md:grid-cols-2" aria-busy="true">
            <Skeleton />
            <Skeleton />
          </div>
        ) : openQuery.isError && !openQuery.data ? (
          <Card>
            <ErrorState
              heading="h3"
              icon={<WarningCircleIcon size={40} />}
              title={t.errors.loadTitle}
              description={loadErrorText(t.errors, openQuery.error)}
              action={
                <Button
                  className={BUTTON_QUIET}
                  onClick={() => void openQuery.refetch()}
                >
                  {t.errors.retry}
                </Button>
              }
            />
          </Card>
        ) : openQuery.items.length === 0 ? (
          <Card>
            <EmptyState
              heading="h3"
              icon={<HandHeartIcon size={40} />}
              title={t.hub.openEmptyTitle}
              description={t.hub.openEmptyBody}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-s16 md:grid-cols-2">
            {openQuery.items.map((sacrifice) => (
              <OpenSacrificeCard
                key={sacrifice.id}
                lang={lang}
                sacrifice={sacrifice}
              />
            ))}
          </div>
        )}

        <LoadMore
          hasMore={openQuery.hasNextPage}
          loading={openQuery.isFetchingNextPage}
          error={
            openQuery.isError && openQuery.items.length > 0
              ? loadErrorText(t.errors, openQuery.error)
              : null
          }
          label={t.hub.loadMore}
          loadingLabel={t.hub.loadingMore}
          retryLabel={t.errors.retry}
          onLoadMore={() => void openQuery.fetchNextPage()}
        />
      </section>

      <section aria-labelledby="charity-executed-title" className="grid grid-cols-1 gap-s16">
        <h2
          id="charity-executed-title"
          className="display text-web-2xl text-ink"
        >
          {t.hub.executedTitle}
        </h2>

        {executedQuery.isPending ? (
          <div className="grid grid-cols-1 gap-s16" aria-busy="true">
            <Skeleton />
            <Skeleton />
          </div>
        ) : executedQuery.isError && !executedQuery.data ? (
          <Card>
            <ErrorState
              heading="h3"
              icon={<WarningCircleIcon size={40} />}
              title={t.errors.loadTitle}
              description={loadErrorText(t.errors, executedQuery.error)}
              action={
                <Button
                  className={BUTTON_QUIET}
                  onClick={() => void executedQuery.refetch()}
                >
                  {t.errors.retry}
                </Button>
              }
            />
          </Card>
        ) : executedQuery.items.length === 0 ? (
          <Card>
            <EmptyState
              heading="h3"
              icon={<CheckCircleIcon size={40} />}
              title={t.hub.executedEmptyTitle}
              description={t.hub.executedEmptyBody}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-s16">
            {executedQuery.items.map((sacrifice) => (
              <ExecutedSacrificeCard
                key={sacrifice.id}
                lang={lang}
                sacrifice={sacrifice}
              />
            ))}
          </div>
        )}

        <LoadMore
          hasMore={executedQuery.hasNextPage}
          loading={executedQuery.isFetchingNextPage}
          error={
            executedQuery.isError && executedQuery.items.length > 0
              ? loadErrorText(t.errors, executedQuery.error)
              : null
          }
          label={t.hub.loadMore}
          loadingLabel={t.hub.loadingMore}
          retryLabel={t.errors.retry}
          onLoadMore={() => void executedQuery.fetchNextPage()}
        />
      </section>
    </div>
  );
}
