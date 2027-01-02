"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  CreditCardIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  UsersIcon,
  WalletIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { NotFoundError, catalog, text } from "@/catalog";
import { cityName } from "@/cities";
import { useBff } from "@/client";
import { NotFoundPanel } from "@/components/NotFoundPanel";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { visitsCopy } from "@/content/visits";
import {
  attempt,
  dayParts,
  formatDay,
  formatWindow,
  isUuid,
} from "@/features/checkout/helpers";
import { useMe } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { useFeature } from "@/features/settings/useFeatures";
import { loadErrorText } from "@/features/shared/display";
import { StoreCover, StoreLogo } from "@/features/stores/StorePhoto";
import { url, type Locale } from "@/site";
import {
  canFitVisitors,
  classifyVisitDay,
  clearVisitDraft,
  existingBookingIdFromError,
  findVisitVendorById,
  readVisitDraft,
  saveVisitDraft,
  shouldShowRemainingSeats,
  visitErrorMessage,
  type PublicVisitSlots,
  type VisitBooking as VisitBookingDto,
  type VisitPaymentChoice,
  type VisitVendor,
} from "./helpers";

export function VisitBooking({
  lang,
  vendorId,
}: {
  lang: Locale;
  vendorId: string;
}) {
  return (
    <FeatureGate name="visits" lang={lang}>
      <VisitBookingContent lang={lang} vendorId={vendorId} />
    </FeatureGate>
  );
}

function VisitBookingContent({
  lang,
  vendorId,
}: {
  lang: Locale;
  vendorId: string;
}) {
  const t = visitsCopy[lang];
  const router = useRouter();
  const request = useBff();
  const queryClient = useQueryClient();
  const me = useMe();
  const signedIn = !!me.data;
  const walletEnabled = useFeature("wallet") === true;
  const validId = isUuid(vendorId);

  const vendorQuery = useQuery<VisitVendor | null>({
    queryKey: ["public", "visit-vendor", vendorId],
    enabled: validId,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => findVisitVendorById(vendorId, signal),
  });

  const slotsQuery = useQuery<PublicVisitSlots>({
    queryKey: ["public", "visit-slots", vendorId],
    enabled: validId,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      catalog<PublicVisitSlots>(
        `/vendors/${encodeURIComponent(vendorId)}/visit-slots/`,
        signal,
      ),
  });

  const walletQuery = useQuery({
    queryKey: ["wallet"],
    enabled: signedIn && walletEnabled,
    retry: false,
    staleTime: 30_000,
    queryFn: ({ signal }) => request("/v1/customer/wallet", "get", { signal }),
  });

  // Always refresh slots when the tab becomes visible so seats stay fresh.
  useEffect(() => {
    if (!validId) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void slotsQuery.refetch();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [validId, slotsQuery]);

  const draft = useMemo(
    () => (validId ? readVisitDraft(vendorId) : null),
    [validId, vendorId],
  );

  const [selectedDate, setSelectedDate] = useState<string>(draft?.date ?? "");
  const [selectedStart, setSelectedStart] = useState<string>(
    draft?.start ?? "",
  );
  const [visitors, setVisitors] = useState<number>(draft?.visitors ?? 1);
  const [paymentMethod, setPaymentMethod] =
    useState<VisitPaymentChoice>("mada");
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [submitError, setSubmitError] = useState<string>("");
  const [existingBookingId, setExistingBookingId] = useState<string | null>(
    null,
  );
  const [fallbackBookingId, setFallbackBookingId] = useState<string | null>(
    null,
  );
  const submitLockRef = useRef(false);

  const slotsData = slotsQuery.data;
  const maxVisitors = slotsData?.maxVisitorsPerBooking ?? 10;
  const feeHalalas =
    slotsData?.visitFeeHalalas ?? vendorQuery.data?.visitFeeHalalas ?? 0;
  const feeCreditAvailable =
    slotsData?.feeCreditAvailable ??
    vendorQuery.data?.feeCreditAvailable ??
    false;
  const isPaid = feeHalalas > 0;
  const walletBalance = walletQuery.data?.balanceHalalas ?? 0;
  const walletCoversFee =
    signedIn && walletEnabled && isPaid && walletBalance >= feeHalalas;

  // Keep visitors within maxVisitors when slots load.
  useEffect(() => {
    if (slotsData && visitors > slotsData.maxVisitorsPerBooking) {
      setVisitors(slotsData.maxVisitorsPerBooking);
    }
  }, [slotsData, visitors]);

  // Auto-select first open day if none selected yet.
  useEffect(() => {
    if (!slotsData || selectedDate) return;
    const firstOpen = slotsData.days.find(
      (d) => classifyVisitDay(d) === "open",
    );
    if (firstOpen) {
      setSelectedDate(firstOpen.date);
    } else if (slotsData.days[0]) {
      setSelectedDate(slotsData.days[0].date);
    }
  }, [slotsData, selectedDate]);

  // If wallet is selected but no longer covers the fee, fall back to mada.
  useEffect(() => {
    if (paymentMethod === "wallet" && !walletCoversFee) {
      setPaymentMethod("mada");
    }
  }, [paymentMethod, walletCoversFee]);

  if (!validId) {
    return <NotFoundPanel lang={lang} />;
  }

  const vendorNotFound =
    (!vendorQuery.isPending && !vendorQuery.isError && !vendorQuery.data) ||
    vendorQuery.error instanceof NotFoundError ||
    slotsQuery.error instanceof NotFoundError;

  if (vendorNotFound) {
    return <NotFoundPanel lang={lang} />;
  }

  if (vendorQuery.isPending || slotsQuery.isPending) {
    return (
      <div className="space-y-s24" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (
    (vendorQuery.isError && !vendorQuery.data) ||
    (slotsQuery.isError && !slotsQuery.data)
  ) {
    const err = slotsQuery.error ?? vendorQuery.error;
    return (
      <Card>
        <ErrorState
          icon={<WarningCircleIcon size={40} />}
          title={t.booking.slotsErrorTitle}
          description={loadErrorText(
            {
              description: t.booking.slotsErrorBody,
              rateLimited: t.errors.rateLimited,
            },
            err,
          )}
          action={
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => {
                void vendorQuery.refetch();
                void slotsQuery.refetch();
              }}
            >
              {t.hub.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  const vendor = vendorQuery.data;
  const days = slotsData?.days ?? [];
  const activeDay = days.find((d) => d.date === selectedDate) ?? null;
  const activeDayState = activeDay ? classifyVisitDay(activeDay) : null;
  const activeSlot =
    activeDay?.slots.find((s) => s.start === selectedStart) ?? null;
  const slotFits = activeSlot ? canFitVisitors(activeSlot, visitors) : false;

  async function handleConfirm() {
    if (!activeDay || !activeSlot || !slotFits) return;

    if (!signedIn) {
      saveVisitDraft({
        vendorId,
        date: activeDay.date,
        start: activeSlot.start,
        visitors,
      });
      const next = encodeURIComponent(url(lang, `visits/${vendorId}/`));
      router.push(`${url(lang, "login/")}?next=${next}`);
      return;
    }

    if (submitLockRef.current || submitting || redirecting) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    setExistingBookingId(null);
    setFallbackBookingId(null);

    const body = {
      vendorId,
      date: activeDay.date,
      start: activeSlot.start,
      visitors,
      ...(isPaid ? { method: paymentMethod } : {}),
      channel: "web" as const,
      locale: lang,
    };

    try {
      const idemp = await attempt("visit-book", body);
      const booking: VisitBookingDto = await request(
        "/v1/customer/visits",
        "post",
        {
          body,
          idempotencyKey: idemp.key,
        },
      );
      idemp.complete();
      clearVisitDraft(vendorId);
      void queryClient.invalidateQueries({ queryKey: ["visits"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });

      if (booking.status === "pending_payment") {
        const redirectUrl = booking.payment?.nextAction?.redirectUrl;
        if (redirectUrl) {
          setRedirecting(true);
          window.location.assign(redirectUrl);
          return;
        }
        setFallbackBookingId(booking.id);
        setSubmitError(t.booking.paymentPageUnavailable);
        setSubmitting(false);
        submitLockRef.current = false;
        return;
      }

      setRedirecting(true);
      router.push(url(lang, `visits/my/${booking.id}/`));
    } catch (error) {
      const existingId = existingBookingIdFromError(error);
      if (existingId) {
        setExistingBookingId(existingId);
      }
      setSubmitError(visitErrorMessage(lang, error));
      void slotsQuery.refetch();
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  const vendorName = vendor ? text(vendor.name, lang) : "";
  const city = vendor?.city ? cityName(vendor.city, lang) : null;
  const busy = submitting || redirecting;

  return (
    <div className="space-y-s28">
      <nav aria-label={t.nav.visits} className="text-web-sm text-ink-2">
        <Link
          href={url(lang, "visits/")}
          className="inline-flex min-h-touch items-center text-primary hover:underline"
        >
          {t.nav.backToFarms}
        </Link>
      </nav>

      {vendor && (
        <section className="overflow-hidden rounded-card border border-border bg-white">
          <div className="relative h-s160 w-full overflow-hidden bg-surface">
            <StoreCover src={vendor.coverImageUrl} />
          </div>
          <div className="flex flex-wrap items-start justify-between gap-s16 p-s20">
            <div className="flex items-start gap-s14">
              <StoreLogo src={vendor.logoUrl} />
              <div className="min-w-0 space-y-s6">
                <h1 className="display text-web-2xl text-ink md:text-web-3xl">
                  <bdi>{vendorName}</bdi>
                </h1>
                {(city || vendor.farm.address) && (
                  <p className="flex items-start gap-s6 text-web-sm text-ink-2">
                    <MapPinIcon
                      aria-hidden
                      size={16}
                      className="mt-s2 shrink-0 text-primary"
                    />
                    <span>
                      {city && <bdi>{city}</bdi>}
                      {city && vendor.farm.address ? " — " : null}
                      {vendor.farm.address && <bdi>{vendor.farm.address}</bdi>}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-s4 text-end">
              <p className="text-web-xs text-ink-2">
                {t.booking.feePerVisitLabel}
              </p>
              <p className="text-web-lg font-bold text-ink">
                {isPaid ? (
                  <PriceTag lang={lang} halalas={feeHalalas} />
                ) : (
                  <span className="text-success">{t.booking.freeVisit}</span>
                )}
              </p>
              {isPaid && feeCreditAvailable && (
                <p className="text-web-xs text-ink-2">
                  {t.booking.feeCreditNote}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {days.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarBlankIcon size={40} />}
            title={t.booking.noDaysTitle}
            description={t.booking.noDaysBody}
            action={
              <Link href={url(lang, "visits/")} className={BUTTON_QUIET}>
                {t.nav.backToFarms}
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-s24 lg:grid-cols-12 lg:items-start">
          <div className="space-y-s24 lg:col-span-8">
            {/* Step 1: Day picker */}
            <Card>
              <div className="space-y-s16">
                <h2 className="display text-web-xl text-ink">
                  {t.booking.dayHeading}
                </h2>
                <div
                  role="radiogroup"
                  aria-label={t.booking.dayHeading}
                  className="grid grid-cols-2 gap-s10 sm:grid-cols-3 md:grid-cols-4"
                >
                  {days.map((day) => {
                    const state = classifyVisitDay(day);
                    const parts = dayParts(lang, day.date);
                    const selected = day.date === selectedDate;
                    const disabled = state !== "open";
                    const badgeLabel =
                      state === "closed"
                        ? t.booking.dayClosed
                        : state === "full"
                          ? t.booking.dayFull
                          : state === "no_slots"
                            ? t.booking.dayNoSlots
                            : null;
                    return (
                      <Button
                        key={day.date}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={disabled}
                        onClick={() => {
                          setSelectedDate(day.date);
                          setSelectedStart("");
                          setSubmitError("");
                          setExistingBookingId(null);
                        }}
                        className={
                          "flex min-h-touch flex-col items-start justify-between gap-s4 rounded-card border p-s12 text-start " +
                          (selected
                            ? "border-primary bg-primary/5 text-ink"
                            : disabled
                              ? "border-border bg-surface text-ink-2 opacity-70"
                              : "border-border bg-white text-ink hover:border-primary/60")
                        }
                      >
                        <span className="text-web-xs font-medium text-ink-2">
                          {parts.weekday}
                        </span>
                        <span className="text-web-sm font-semibold text-ink">
                          {parts.date}
                        </span>
                        {badgeLabel && (
                          <Badge
                            tone={state === "full" ? "warning" : "neutral"}
                          >
                            {badgeLabel}
                          </Badge>
                        )}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* Step 2: Time slots */}
            <Card>
              <div className="space-y-s16">
                <h2 className="display text-web-xl text-ink">
                  {t.booking.slotHeading}
                </h2>
                {activeDayState === "closed" ? (
                  <p className="text-web-sm text-ink-2">
                    {t.booking.dayClosedNotice}
                  </p>
                ) : activeDayState === "no_slots" || !activeDay ? (
                  <p className="text-web-sm text-ink-2">
                    {t.booking.noSlotsForDay}
                  </p>
                ) : activeDayState === "full" ? (
                  <p className="text-web-sm text-ink-2">
                    {t.booking.dayFullNotice}
                  </p>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label={t.booking.slotHeading}
                    className="grid grid-cols-1 gap-s10 sm:grid-cols-2"
                  >
                    {activeDay.slots.map((slot) => {
                      const isFull = !slot.available || slot.remaining <= 0;
                      const fits = canFitVisitors(slot, visitors);
                      const selected = slot.start === selectedStart;
                      const showSeats = shouldShowRemainingSeats(
                        slot,
                        visitors,
                      );
                      return (
                        <Button
                          key={slot.start}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={isFull || !fits}
                          onClick={() => {
                            setSelectedStart(slot.start);
                            setSubmitError("");
                            setExistingBookingId(null);
                          }}
                          className={
                            "flex min-h-touch items-center justify-between gap-s12 rounded-card border p-s14 text-start " +
                            (selected
                              ? "border-primary bg-primary/5 text-ink"
                              : isFull || !fits
                                ? "border-border bg-surface text-ink-2 opacity-70"
                                : "border-border bg-white text-ink hover:border-primary/60")
                          }
                        >
                          <span className="inline-flex items-center gap-s8 font-semibold">
                            <ClockIcon
                              aria-hidden
                              size={18}
                              className="shrink-0 text-primary"
                            />
                            {formatWindow(lang, {
                              start: slot.start,
                              end: slot.end,
                            })}
                          </span>
                          {isFull ? (
                            <Badge tone="danger">{t.booking.slotFull}</Badge>
                          ) : showSeats ? (
                            <span
                              className={
                                "text-web-xs font-medium " +
                                (fits ? "text-ink-2" : "text-danger")
                              }
                            >
                              {fits
                                ? t.booking.seatsLeft(slot.remaining)
                                : t.booking.seatsNotEnough(slot.remaining)}
                            </span>
                          ) : null}
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>

            {/* Step 3: Visitors */}
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-s16">
                <div className="space-y-s4">
                  <h2 className="display text-web-xl text-ink">
                    {t.booking.visitorsHeading}
                  </h2>
                  <p className="text-web-xs text-ink-2">
                    {t.booking.visitorsMax(maxVisitors)}
                  </p>
                </div>
                <div className="flex items-center gap-s12">
                  <Button
                    type="button"
                    className={BUTTON_QUIET}
                    aria-label={t.booking.decreaseVisitors}
                    disabled={visitors <= 1 || busy}
                    onClick={() => setVisitors((v) => Math.max(1, v - 1))}
                  >
                    <MinusIcon aria-hidden size={18} />
                  </Button>
                  <span
                    data-testid="visit-visitors-count"
                    className="inline-flex min-w-s88 items-center justify-center gap-s6 font-semibold text-ink"
                  >
                    <UsersIcon
                      aria-hidden
                      size={18}
                      className="text-primary"
                    />
                    {t.booking.visitorsCount(visitors)}
                  </span>
                  <Button
                    type="button"
                    className={BUTTON_QUIET}
                    aria-label={t.booking.increaseVisitors}
                    disabled={visitors >= maxVisitors || busy}
                    onClick={() =>
                      setVisitors((v) => Math.min(maxVisitors, v + 1))
                    }
                  >
                    <PlusIcon aria-hidden size={18} />
                  </Button>
                </div>
              </div>
            </Card>

            {/* Step 4: Payment method (paid visits only) */}
            {isPaid && (
              <Card>
                <div className="space-y-s16">
                  <h2 className="display text-web-xl text-ink">
                    {t.booking.paymentHeading}
                  </h2>
                  <div
                    role="radiogroup"
                    aria-label={t.booking.paymentHeading}
                    className="grid grid-cols-1 gap-s10 sm:grid-cols-3"
                  >
                    <Button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === "mada"}
                      disabled={busy}
                      onClick={() => setPaymentMethod("mada")}
                      className={
                        "flex min-h-touch items-center gap-s10 rounded-card border p-s14 font-semibold " +
                        (paymentMethod === "mada"
                          ? "border-primary bg-primary/5 text-ink"
                          : "border-border bg-white text-ink")
                      }
                    >
                      <CreditCardIcon
                        aria-hidden
                        size={20}
                        className="shrink-0 text-primary"
                      />
                      {t.booking.paymentMada}
                    </Button>

                    <Button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === "card"}
                      disabled={busy}
                      onClick={() => setPaymentMethod("card")}
                      className={
                        "flex min-h-touch items-center gap-s10 rounded-card border p-s14 font-semibold " +
                        (paymentMethod === "card"
                          ? "border-primary bg-primary/5 text-ink"
                          : "border-border bg-white text-ink")
                      }
                    >
                      <CreditCardIcon
                        aria-hidden
                        size={20}
                        className="shrink-0 text-primary"
                      />
                      {t.booking.paymentCard}
                    </Button>

                    {signedIn && walletEnabled && (
                      <Button
                        type="button"
                        role="radio"
                        aria-checked={paymentMethod === "wallet"}
                        disabled={!walletCoversFee || busy}
                        onClick={() => setPaymentMethod("wallet")}
                        className={
                          "flex min-h-touch flex-col items-start justify-center gap-s2 rounded-card border p-s14 text-start " +
                          (paymentMethod === "wallet"
                            ? "border-primary bg-primary/5 text-ink"
                            : !walletCoversFee
                              ? "border-border bg-surface text-ink-2 opacity-70"
                              : "border-border bg-white text-ink")
                        }
                      >
                        <span className="inline-flex items-center gap-s8 font-semibold">
                          <WalletIcon
                            aria-hidden
                            size={20}
                            className="shrink-0 text-primary"
                          />
                          {t.booking.paymentWallet}
                        </span>
                        {walletQuery.data && (
                          <span className="text-web-xs text-ink-2">
                            {t.booking.walletBalance}:{" "}
                            <PriceTag
                              lang={lang}
                              halalas={walletQuery.data.balanceHalalas}
                            />
                          </span>
                        )}
                      </Button>
                    )}
                  </div>
                  {signedIn &&
                    walletEnabled &&
                    walletQuery.data &&
                    !walletCoversFee && (
                      <p className="text-web-xs text-ink-2">
                        {t.booking.walletInsufficientNote}
                      </p>
                    )}
                </div>
              </Card>
            )}
          </div>

          {/* Summary & Confirm */}
          <aside className="lg:sticky lg:top-anchor-lg lg:col-span-4">
            <Card>
              <div className="space-y-s16">
                <h2 className="display text-web-xl text-ink">
                  {t.booking.summaryHeading}
                </h2>
                <dl className="space-y-s10 border-y border-border py-s14 text-web-sm">
                  {vendorName && (
                    <div className="flex justify-between gap-s8">
                      <dt className="text-ink-2">{t.booking.summaryFarm}</dt>
                      <dd className="font-semibold text-ink">
                        <bdi>{vendorName}</bdi>
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-s8">
                    <dt className="text-ink-2">{t.booking.summaryDay}</dt>
                    <dd className="font-semibold text-ink">
                      {activeDay ? formatDay(lang, activeDay.date) : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-s8">
                    <dt className="text-ink-2">{t.booking.summaryTime}</dt>
                    <dd className="font-semibold text-ink">
                      {activeSlot
                        ? formatWindow(lang, {
                            start: activeSlot.start,
                            end: activeSlot.end,
                          })
                        : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-s8">
                    <dt className="text-ink-2">{t.booking.summaryVisitors}</dt>
                    <dd className="font-semibold text-ink">
                      {t.booking.visitorsCount(visitors)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-s8">
                    <dt className="text-ink-2">{t.booking.summaryFee}</dt>
                    <dd className="font-semibold text-ink">
                      {isPaid ? (
                        <PriceTag lang={lang} halalas={feeHalalas} />
                      ) : (
                        <span className="text-success">{t.hub.free}</span>
                      )}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-s6 rounded-card bg-surface p-s12 text-web-xs text-ink-2">
                  <p className="font-semibold text-ink">
                    {t.booking.policyHeading}
                  </p>
                  {isPaid ? (
                    <>
                      <p>{t.booking.policyFreeCancel}</p>
                      <p>{t.booking.policyNoRefund}</p>
                    </>
                  ) : (
                    <p>{t.booking.policyFreeVisit}</p>
                  )}
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="space-y-s8 rounded-card border border-danger/30 bg-danger/5 p-s12 text-web-sm text-danger"
                  >
                    <p>{submitError}</p>
                    {existingBookingId && (
                      <Link
                        href={url(lang, `visits/my/${existingBookingId}/`)}
                        className="inline-flex font-semibold underline"
                      >
                        {t.booking.viewExistingBooking}
                      </Link>
                    )}
                    {fallbackBookingId && (
                      <Link
                        href={url(lang, `visits/my/${fallbackBookingId}/`)}
                        className="inline-flex font-semibold underline"
                      >
                        {t.booking.openBooking}
                      </Link>
                    )}
                  </div>
                )}

                <Button
                  type="button"
                  className={`${BUTTON} w-full justify-center`}
                  disabled={!activeDay || !activeSlot || !slotFits || busy}
                  onClick={() => void handleConfirm()}
                >
                  {redirecting
                    ? t.booking.redirecting
                    : submitting
                      ? t.booking.submitting
                      : !signedIn
                        ? t.booking.confirmGuest
                        : !isPaid
                          ? t.booking.confirmFree
                          : paymentMethod === "wallet"
                            ? t.booking.confirmWallet
                            : t.booking.confirmPaid}
                </Button>
              </div>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
