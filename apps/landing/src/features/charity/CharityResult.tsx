"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Link, PriceTag, Skeleton } from "@jazlah/ui";
import { CheckCircleIcon, ClockIcon, XCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { charityCopy } from "@/content/charity";
import { isNotFound, isUuid } from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { url, type Locale } from "@/site";
import { charityBatchTitle, charityErrorMessage } from "./helpers";

export function CharityResult({ lang }: { lang: Locale }) {
  const id = useSearchParams().get("contributionId") ?? "";
  return (
    <FeatureGate name="charity" lang={lang}>
      <Guard lang={lang}>
        {() => <ContributionStatus key={id} lang={lang} id={id} />}
      </Guard>
    </FeatureGate>
  );
}

function ContributionStatus({ lang, id }: { lang: Locale; id: string }) {
  const t = charityCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();

  const {
    data: contribution,
    error,
    refetch,
    isFetching,
    dataUpdatedAt,
  } = useQuery({
    queryKey: ["charity", "contribution", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/charity/contributions/{id}", "get", { id, signal }),
  });

  const [start, setStart] = useState(() => Date.now());
  const [done, setDone] = useState(false);
  const invalidatedRef = useRef(false);

  const paid = contribution?.status === "paid";
  const failed = contribution?.status === "failed";

  useEffect(() => {
    if (paid && !invalidatedRef.current) {
      invalidatedRef.current = true;
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      void queryClient.invalidateQueries({
        queryKey: ["charity", "contributions"],
      });
    }
  }, [paid, queryClient]);

  useEffect(() => {
    if (
      !contribution ||
      paid ||
      failed ||
      error ||
      done ||
      isFetching ||
      contribution.status !== "pending_payment"
    ) {
      return;
    }
    const elapsed = Date.now() - start;
    const delay =
      elapsed < 2000
        ? 2000
        : elapsed < 5000
          ? 3000
          : elapsed < 15000
            ? 5000
            : 10000;
    const timer = setTimeout(
      () => {
        if (Date.now() - start >= 60000) setDone(true);
        else void refetch();
      },
      Math.min(delay, Math.max(0, 60000 - elapsed)),
    );
    return () => clearTimeout(timer);
  }, [
    contribution,
    paid,
    failed,
    error,
    done,
    start,
    isFetching,
    refetch,
    dataUpdatedAt,
  ]);

  if (!isUuid(id) || isNotFound(error)) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <h2 className="display text-web-xl text-ink">
            {t.result.notFoundTitle}
          </h2>
          <p className="text-web-sm text-ink-2">{t.result.notFoundBody}</p>
          <div className="flex flex-wrap gap-s12">
            <Link
              href={url(lang, "charity/contributions/")}
              className={BUTTON_QUIET}
            >
              {t.myContributionsLink}
            </Link>
            <Link href={url(lang, "charity/")} className={BUTTON_QUIET}>
              {t.backToCharity}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <p role="alert">{charityErrorMessage(lang, error)}</p>
          <div>
            <Button className={BUTTON_QUIET} onClick={() => void refetch()}>
              {t.errors.retry}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!contribution) {
    return (
      <div className="grid grid-cols-1 gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (paid) {
    const batch = charityBatchTitle(lang, contribution.sacrifice);
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s20">
          <div className="flex items-start gap-s12">
            <CheckCircleIcon
              aria-hidden
              size={28}
              className="mt-s4 shrink-0 text-success"
            />
            <div>
              <h2 className="display text-web-2xl text-ink">
                {t.result.paidTitle}
              </h2>
              <p className="mt-s4 text-web-sm text-ink-2">
                {t.result.paidBody}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-s12 border-y border-border py-s16 text-web-sm">
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.result.summaryBatch}</dt>
              <dd className="font-semibold text-ink">{batch}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.result.summaryShares}</dt>
              <dd className="font-semibold text-ink">
                {t.hub.sharesCount(contribution.shares)}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.result.summaryAmount}</dt>
              <dd className="font-semibold text-ink">
                <PriceTag lang={lang} halalas={contribution.amountHalalas} />
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.result.summaryIntention}</dt>
              <dd className="font-semibold text-ink">
                {t.intentions[contribution.intention]}
              </dd>
            </div>
            {contribution.onBehalfOf && (
              <div className="flex flex-wrap justify-between gap-s8">
                <dt className="text-ink-2">{t.result.summaryOnBehalf}</dt>
                <dd className="font-semibold text-ink break-words">
                  {contribution.onBehalfOf}
                </dd>
              </div>
            )}
          </dl>

          <div className="flex flex-wrap gap-s12">
            <Link
              href={url(lang, "charity/contributions/")}
              className={BUTTON}
            >
              {t.myContributionsLink}
            </Link>
            <Link href={url(lang, "charity/")} className={BUTTON_QUIET}>
              {t.backToCharity}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (failed) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <div className="flex items-start gap-s12">
            <XCircleIcon
              aria-hidden
              size={28}
              className="mt-s4 shrink-0 text-danger"
            />
            <div>
              <h2 className="display text-web-2xl text-ink">
                {t.result.failedTitle}
              </h2>
              <p className="mt-s4 text-web-sm text-ink-2">
                {t.result.failedBody}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-s12">
            <Link
              href={url(lang, `charity/${contribution.sacrifice.number}/`)}
              className={BUTTON}
            >
              {t.result.retrySacrifice}
            </Link>
            <Link href={url(lang, "charity/")} className={BUTTON_QUIET}>
              {t.backToCharity}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="grid grid-cols-1 gap-s16">
        <div role="status" className="flex items-start gap-s12">
          <ClockIcon
            aria-hidden
            size={28}
            className="mt-s4 shrink-0 text-primary"
          />
          <div>
            <h2 className="display text-web-2xl text-ink">
              {done ? t.result.stillPendingTitle : t.result.pendingTitle}
            </h2>
            <p className="mt-s4 text-web-sm text-ink-2">
              {done ? t.result.stillPendingBody : t.result.pendingBody}
            </p>
          </div>
        </div>
        {done ? (
          <div className="flex flex-wrap gap-s12">
            <Button
              className={BUTTON}
              onClick={() => {
                setStart(Date.now());
                setDone(false);
                void refetch();
              }}
            >
              {t.result.refreshAction}
            </Button>
            <Link
              href={url(lang, "charity/contributions/")}
              className={BUTTON_QUIET}
            >
              {t.myContributionsLink}
            </Link>
          </div>
        ) : (
          <Skeleton />
        )}
      </div>
    </Card>
  );
}
