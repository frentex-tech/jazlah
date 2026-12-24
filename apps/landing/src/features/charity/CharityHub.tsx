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
import { formatNumber } from "@jazlah/ui/format";
import {
  CheckCircleIcon,
  HandHeartIcon,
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
      <section className="hub-band" aria-labelledby="charity-hub-title">
        <div className="flex flex-wrap items-start justify-between gap-s20">
          <div className="max-w-s70ch">
            <h1 id="charity-hub-title" className="display text-section">
              {t.title}
            </h1>
            <p className="mt-s12 text-web-lg">{t.subtitle}</p>
          </div>
          <Link
            href={url(lang, "charity/contributions/")}
            className="action-inverse"
          >
            {t.myContributionsLink}
          </Link>
        </div>
        {showStats && statsQuery.data && (
          <div className="border-t border-white/20 pt-s20">
            <h2 className="font-bold">{t.stats.title}</h2>
            <dl className="mt-s12 grid grid-cols-3 gap-s12 sm:flex sm:gap-s48">
              {[
                [t.stats.shares, statsQuery.data.sharesCount],
                [t.stats.sacrifices, statsQuery.data.sacrificesExecuted],
                [t.stats.families, statsQuery.data.familiesServed],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="text-web-sm">{label}</dt>
                  <dd className="display text-web-4xl text-gold-bright tabular-nums">
                    {formatNumber(Number(value))}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>

      <section>
        <h2 className="display text-web-2xl text-ink">{t.how.title}</h2>
        <p className="mt-s8 text-ink-2">{t.how.intro}</p>
        <ol className="mt-s20 grid gap-s20 md:grid-cols-2 lg:grid-cols-4">
          {t.how.steps.map((step, index) => (
            <li key={step.title} className="border-t border-border-strong pt-s16">
              <h3 className="display flex items-baseline gap-s8 text-web-xl text-ink">
                <span aria-hidden="true" className="text-primary">
                  {formatNumber(index + 1)}
                </span>
                {step.title}
              </h3>
              <p className="mt-s8 text-web-sm text-ink-2">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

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
