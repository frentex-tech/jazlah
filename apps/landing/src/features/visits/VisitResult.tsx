"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, Link, PriceTag, Skeleton } from "@jazlah/ui";
import { CheckCircleIcon, ClockIcon, XCircleIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { visitsCopy } from "@/content/visits";
import {
  formatDay,
  formatWindow,
  isNotFound,
  isUuid,
} from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { url, type Locale } from "@/site";
import { statusBadgeTone, visitErrorMessage } from "./helpers";

const SHOW_WAY_OUT_MS = 20_000;

export function VisitResult({ lang }: { lang: Locale }) {
  const id = useSearchParams().get("bookingId") ?? "";
  return (
    <FeatureGate name="visits" lang={lang}>
      <Guard lang={lang}>
        {() => <VisitResultStatus key={id} lang={lang} id={id} />}
      </Guard>
    </FeatureGate>
  );
}

function VisitResultStatus({ lang, id }: { lang: Locale; id: string }) {
  const t = visitsCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();

  const {
    data: booking,
    error,
    refetch,
    isFetching,
    dataUpdatedAt,
    errorUpdatedAt,
  } = useQuery({
    queryKey: ["visits", "detail", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/visits/{id}", "get", { id, signal }),
  });

  const [start, setStart] = useState(() => Date.now());
  const [calmState, setCalmState] = useState(false);
  const invalidatedRef = useRef(false);

  const isBooked = booking?.status === "booked";
  const isPending = booking?.status === "pending_payment";
  const isExpired = booking?.status === "expired";
  const isCancelled = booking?.status === "cancelled";

  useEffect(() => {
    if (isBooked && !invalidatedRef.current) {
      invalidatedRef.current = true;
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      void queryClient.invalidateQueries({ queryKey: ["visits"] });
    }
  }, [isBooked, queryClient]);

  // After ~20 seconds of pending_payment, show the calm "not confirmed yet" state
  // with a way out to the booking while continuing to poll in the background.
  useEffect(() => {
    if (!booking || !isPending || calmState) return;
    const elapsed = Date.now() - start;
    const remaining = Math.max(0, SHOW_WAY_OUT_MS - elapsed);
    const timer = setTimeout(() => setCalmState(true), remaining);
    return () => clearTimeout(timer);
  }, [booking, isPending, calmState, start]);

  // Poll calmly until paymentExpiresAt, even after a transient network/5xx error.
  // On 429, respect Retry-After.
  useEffect(() => {
    if (!booking || !isPending || isFetching) return;
    const expiresAtMs = booking.paymentExpiresAt
      ? Date.parse(booking.paymentExpiresAt)
      : Number.NaN;
    const now = Date.now();
    const maxStop = Number.isNaN(expiresAtMs)
      ? start + 15 * 60_000
      : Math.min(expiresAtMs + 5_000, start + 15 * 60_000);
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
      delay = (Number.isFinite(retrySec) && retrySec > 0 ? retrySec : 60) * 1000;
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
    booking,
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
          <div className="flex flex-wrap gap-s12">
            <Link href={url(lang, "visits/my/")} className={BUTTON_QUIET}>
              {t.nav.myVisits}
            </Link>
            <Link href={url(lang, "visits/")} className={BUTTON_QUIET}>
              {t.nav.backToFarms}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (error && !booking) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <p role="alert">{visitErrorMessage(lang, error)}</p>
          <div>
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void refetch()}
            >
              {t.hub.retry}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!booking) {
    return (
      <div className="grid grid-cols-1 gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  const vendorName = text(booking.vendor.name, lang);

  if (isBooked) {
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
                {t.result.bookedTitle}
              </h2>
              <p className="mt-s4 text-web-sm text-ink-2">
                {t.result.bookedBody}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-s12 border-y border-border py-s16 text-web-sm">
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.bookingNumber}</dt>
              <dd className="font-semibold text-ink">{booking.number}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.farmLabel}</dt>
              <dd className="font-semibold text-ink">
                <bdi>{vendorName}</bdi>
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.dayLabel}</dt>
              <dd className="font-semibold text-ink">
                {formatDay(lang, booking.date)}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.timeLabel}</dt>
              <dd className="font-semibold text-ink">
                {formatWindow(lang, { start: booking.start, end: booking.end })}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.visitorsLabel}</dt>
              <dd className="font-semibold text-ink">
                {t.booking.visitorsCount(booking.visitors)}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.feeLabel}</dt>
              <dd className="font-semibold text-ink">
                {booking.feeHalalas > 0 ? (
                  <PriceTag lang={lang} halalas={booking.feeHalalas} />
                ) : (
                  <span className="text-success">{t.hub.free}</span>
                )}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-s12">
            <Link
              href={url(lang, `visits/my/${booking.id}/`)}
              className={BUTTON}
            >
              {t.result.viewBooking}
            </Link>
            <Link href={url(lang, "visits/my/")} className={BUTTON_QUIET}>
              {t.nav.myVisits}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (isExpired || isCancelled) {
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
                {isExpired ? t.result.expiredTitle : t.result.cancelledTitle}
              </h2>
              <p className="mt-s4 text-web-sm text-ink-2">
                {isExpired ? t.result.expiredBody : t.result.cancelledBody}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-s12">
            <Link
              href={url(lang, `visits/${booking.vendor.id}/`)}
              className={BUTTON}
            >
              {t.result.bookAgain}
            </Link>
            <Link
              href={url(lang, `visits/my/${booking.id}/`)}
              className={BUTTON_QUIET}
            >
              {t.result.viewBooking}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (isPending) {
    const canPay = booking.allowedActions.includes("pay");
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
                {calmState ? t.result.stillPendingTitle : t.result.pendingTitle}
              </h2>
              <p className="mt-s4 text-web-sm text-ink-2">
                {calmState ? t.result.stillPendingBody : t.result.pendingBody}
              </p>
            </div>
          </div>
          {calmState ? (
            <div className="flex flex-wrap gap-s12">
              {canPay && (
                <Link
                  href={url(lang, `visits/my/${booking.id}/`)}
                  className={BUTTON}
                >
                  {t.detail.payAction}
                </Link>
              )}
              <Button
                type="button"
                className={canPay ? BUTTON_QUIET : BUTTON}
                onClick={() => {
                  setStart(Date.now());
                  void refetch();
                }}
              >
                {t.result.refreshAction}
              </Button>
              {!canPay && (
                <Link
                  href={url(lang, `visits/my/${booking.id}/`)}
                  className={BUTTON_QUIET}
                >
                  {t.result.viewBooking}
                </Link>
              )}
            </div>
          ) : (
            <Skeleton />
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="grid grid-cols-1 gap-s16">
        <div className="flex flex-wrap items-center justify-between gap-s8">
          <h2 className="display text-web-xl text-ink">{t.result.otherTitle}</h2>
          <Badge tone={statusBadgeTone(booking.status)}>
            {t.statuses[booking.status]}
          </Badge>
        </div>
        <p className="text-web-sm text-ink-2">{t.result.otherBody}</p>
        <div className="flex flex-wrap gap-s12">
          <Link href={url(lang, `visits/my/${booking.id}/`)} className={BUTTON}>
            {t.result.viewBooking}
          </Link>
          <Link href={url(lang, "visits/my/")} className={BUTTON_QUIET}>
            {t.nav.myVisits}
          </Link>
        </div>
      </div>
    </Card>
  );
}
