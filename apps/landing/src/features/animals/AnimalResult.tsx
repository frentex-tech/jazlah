"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Link, PriceTag, Skeleton } from "@jazlah/ui";
import { CheckCircleIcon, ClockIcon, XCircleIcon } from "@jazlah/icons";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { animalsCopy } from "@/content/animals";
import { isNotFound, isUuid } from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { url, type Locale } from "@/site";
import {
  animalErrorMessage,
  bilingualName,
  type ReservedAnimal,
} from "./helpers";

const SHOW_WAY_OUT_MS = 20_000;

export function AnimalResult({ lang }: { lang: Locale }) {
  const id = useSearchParams().get("animalId") ?? "";
  return (
    <FeatureGate name="visits" lang={lang}>
      <Guard lang={lang}>
        {() => <AnimalResultStatus key={id} lang={lang} id={id} />}
      </Guard>
    </FeatureGate>
  );
}

function AnimalResultStatus({ lang, id }: { lang: Locale; id: string }) {
  const t = animalsCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();

  const {
    data: animal,
    error,
    refetch,
    isFetching,
    dataUpdatedAt,
    errorUpdatedAt,
  } = useQuery<ReservedAnimal>({
    queryKey: ["animals", "detail", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/animals/{id}", "get", { id, signal }),
  });

  const [start, setStart] = useState(() => Date.now());
  const [calmState, setCalmState] = useState(false);
  const invalidatedRef = useRef(false);

  const isPaid =
    animal?.status === "deposit_paid" ||
    animal?.status === "scheduled" ||
    animal?.status === "linked_occasion" ||
    animal?.status === "slaughtered";
  const isCancelled = animal?.status === "cancelled";
  const isPending = animal?.status === "reserved" && animal.paymentPending;

  useEffect(() => {
    if (isPaid && !invalidatedRef.current) {
      invalidatedRef.current = true;
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      void queryClient.invalidateQueries({ queryKey: ["animals"] });
    }
  }, [isPaid, queryClient]);

  useEffect(() => {
    if (!animal || !isPending || calmState) return;
    const elapsed = Date.now() - start;
    const remaining = Math.max(0, SHOW_WAY_OUT_MS - elapsed);
    const timer = setTimeout(() => setCalmState(true), remaining);
    return () => clearTimeout(timer);
  }, [animal, isPending, calmState, start]);

  // Poll calmly while paymentPending is true.
  useEffect(() => {
    if (!animal || !isPending || isFetching) return;
    const now = Date.now();
    const maxStop = start + 10 * 60_000;
    if (now >= maxStop) {
      setCalmState(true);
      return;
    }

    let delay: number;
    if (
      error instanceof BffError &&
      (error.status === 429 || error.code === "RATE_LIMITED")
    ) {
      const retrySec = Number(error.retryAfter);
      delay =
        (Number.isFinite(retrySec) && retrySec > 0 ? retrySec : 60) * 1000;
    } else {
      const elapsed = now - start;
      delay =
        elapsed < 2000
          ? 2000
          : elapsed < 5000
            ? 3000
            : elapsed < 15000
              ? 5000
              : 10000;
    }

    const timer = setTimeout(() => {
      void refetch();
    }, Math.min(delay, Math.max(1000, maxStop - now)));
    return () => clearTimeout(timer);
  }, [
    animal,
    isPending,
    error,
    isFetching,
    start,
    refetch,
    dataUpdatedAt,
    errorUpdatedAt,
  ]);

  if (!isUuid(id) || isNotFound(error)) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <h2 className="display text-web-xl text-ink">
            {t.result.notFoundTitle}
          </h2>
          <p className="text-web-sm text-ink-2">{t.result.notFoundBody}</p>
          <div>
            <Link href={url(lang, "animals/")} className={BUTTON_QUIET}>
              {t.nav.backToList}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (error && !animal) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <p role="alert">{animalErrorMessage(lang, error)}</p>
          <div>
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void refetch()}
            >
              {t.list.retry}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!animal) {
    return (
      <div className="grid grid-cols-1 gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (isPaid) {
    const productName = bilingualName(animal.product, lang);
    const sizeName = bilingualName(animal.size, lang);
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

          <dl className="grid grid-cols-1 gap-s10 border-y border-border py-s16 text-web-sm">
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.animalNumber}</dt>
              <dd className="font-semibold text-ink">{animal.number}</dd>
            </div>
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.productLabel}</dt>
              <dd className="font-semibold text-ink">
                <bdi>
                  {productName} · {sizeName}
                </bdi>
              </dd>
            </div>
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.deposit}</dt>
              <dd className="font-semibold text-ink">
                <PriceTag lang={lang} halalas={animal.depositHalalas} />
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-s12">
            {animal.allowedActions.includes("schedule") && (
              <Link
                href={url(lang, `animals/${animal.id}/schedule/`)}
                className={BUTTON}
              >
                {t.result.scheduleNow}
              </Link>
            )}
            <Link
              href={url(lang, `animals/${animal.id}/`)}
              className={
                animal.allowedActions.includes("schedule")
                  ? BUTTON_QUIET
                  : BUTTON
              }
            >
              {t.result.viewAnimal}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (isCancelled) {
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
                {t.result.cancelledTitle}
              </h2>
              <p className="mt-s4 text-web-sm text-ink-2">
                {animal.cancelReason
                  ? t.cancelReasons[animal.cancelReason]
                  : t.result.cancelledBody}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-s12">
            <Link href={url(lang, `animals/${animal.id}/`)} className={BUTTON}>
              {t.result.viewAnimal}
            </Link>
            <Link href={url(lang, "animals/")} className={BUTTON_QUIET}>
              {t.nav.backToList}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  // Nothing is being confirmed any more: this attempt took no deposit, and the animal still waits for one.
  if (!isPending) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <div role="status" className="flex items-start gap-s12">
            <XCircleIcon
              aria-hidden
              size={28}
              className="mt-s4 shrink-0 text-danger"
            />
            <div>
              <h2 className="display text-web-2xl text-ink">
                {t.result.unpaidTitle}
              </h2>
              <p className="mt-s4 text-web-sm text-ink-2">
                {t.result.unpaidBody}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-s12">
            <Link href={url(lang, `animals/${animal.id}/`)} className={BUTTON}>
              {animal.allowedActions.includes("pay_deposit")
                ? t.detail.actions.pay_deposit
                : t.result.viewAnimal}
            </Link>
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void refetch()}
            >
              {t.result.refreshAction}
            </Button>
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
              {calmState
                ? t.result.stillPendingTitle
                : t.result.pendingTitle}
            </h2>
            <p className="mt-s4 text-web-sm text-ink-2">
              {calmState
                ? t.result.stillPendingBody
                : t.result.pendingBody}
            </p>
          </div>
        </div>
        {calmState ? (
          <div className="flex flex-wrap gap-s12">
            <Button
              type="button"
              className={BUTTON}
              onClick={() => {
                setStart(Date.now());
                setCalmState(false);
                void refetch();
              }}
            >
              {t.result.refreshAction}
            </Button>
            <Link
              href={url(lang, `animals/${animal.id}/`)}
              className={BUTTON_QUIET}
            >
              {t.result.viewAnimal}
            </Link>
          </div>
        ) : (
          <Skeleton />
        )}
      </div>
    </Card>
  );
}
