"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  PriceTag,
  RadioCard,
  RadioGroup,
  Skeleton,
} from "@jazlah/ui";
import { sar as formatMoney } from "@jazlah/ui/format";
import {
  ClockIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  UserIcon,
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
  isNotFound,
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
  clearPendingVisitBooking,
  clearVisitDraft,
  existingBookingIdFromError,
  findVisitVendorById,
  isSlotLessThan24hAway,
  readPendingVisitBooking,
  readVisitDraft,
  riyadhSlotRange,
  savePendingVisitBooking,
  saveVisitDraft,
  shouldShowRemainingSeats,
  visitErrorMessage,
  type PublicVisitSlots,
  type VisitBooking as VisitBookingDto,
  type VisitPaymentChoice,
  type VisitVendor,
} from "./helpers";

const INITIAL_DAYS_SHOWN = 14;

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
  const authLoading = me.isPending;
  const signedIn = !!me.data;
  const walletEnabled = useFeature("wallet") === true;
  const validId = isUuid(vendorId);

  const slotRange = useMemo(() => riyadhSlotRange(31), []);

  const vendorQuery = useQuery<VisitVendor | null>({
    queryKey: ["public", "visit-vendor", vendorId],
    enabled: validId,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => findVisitVendorById(vendorId, signal),
  });

  const slotsQuery = useQuery<PublicVisitSlots>({
    queryKey: ["public", "visit-slots", vendorId, slotRange.from, slotRange.to],
    enabled: validId,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({
        from: slotRange.from,
        to: slotRange.to,
      });
      return catalog<PublicVisitSlots>(
        `/vendors/${encodeURIComponent(vendorId)}/visit-slots/?${qs.toString()}`,
        signal,
      );
    },
  });

  const walletQuery = useQuery({
    queryKey: ["wallet"],
    enabled: signedIn && walletEnabled,
    retry: false,
    staleTime: 30_000,
    queryFn: ({ signal }) => request("/v1/customer/wallet", "get", { signal }),
  });

  const draft = useMemo(
    () => (validId ? readVisitDraft(vendorId) : null),
    [validId, vendorId],
  );

  const [selectedDate, setSelectedDate] = useState<string>(draft?.date ?? "");
  const [selectedStart, setSelectedStart] = useState<string>(
    draft?.start ?? "",
  );
  const [visitors, setVisitors] = useState<number>(draft?.visitors ?? 1);
  const [showAllDays, setShowAllDays] = useState(false);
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
  const [pendingBookingId, setPendingBookingId] = useState<string | null>(() =>
    validId ? readPendingVisitBooking(vendorId) : null,
  );
  const submitLockRef = useRef(false);

  // The remembered booking may be paid, expired or another account's by now: only the server says it still waits.
  const pendingQuery = useQuery<VisitBookingDto>({
    queryKey: ["visits", "detail", pendingBookingId],
    enabled: signedIn && !!pendingBookingId,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/visits/{id}", "get", {
        id: pendingBookingId!,
        signal,
      }),
  });
  const awaitsPayment = pendingQuery.data?.status === "pending_payment";
  const pendingOver =
    (!!pendingQuery.data && !awaitsPayment) || isNotFound(pendingQuery.error);
  useEffect(() => {
    if (!pendingOver) return;
    clearPendingVisitBooking(vendorId);
    setPendingBookingId(null);
  }, [pendingOver, vendorId]);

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

  // Unlock on browser Back from payment page (pageshow / bfcache) and refresh slots.
  useEffect(() => {
    if (!validId) return;
    const onPageShow = () => {
      submitLockRef.current = false;
      setSubmitting(false);
      setRedirecting(false);
      const pending = readPendingVisitBooking(vendorId);
      if (pending) {
        setPendingBookingId(pending);
      }
      void queryClient.invalidateQueries({ queryKey: ["visits"] });
      void slotsQuery.refetch();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [validId, vendorId, slotsQuery, queryClient]);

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

  // Validate saved/selected day against offered days; drop stale drafts and pick the first open day.
  useEffect(() => {
    if (!slotsData) return;
    const days = slotsData.days;
    const matched = selectedDate
      ? days.find((d) => d.date === selectedDate)
      : undefined;
    const matchedOpen = matched && classifyVisitDay(matched) === "open";
    if (matchedOpen) {
      const idx = days.findIndex((d) => d.date === selectedDate);
      if (idx >= INITIAL_DAYS_SHOWN) {
        setShowAllDays(true);
      }
      return;
    }
    if (selectedDate && !matchedOpen) {
      clearVisitDraft(vendorId);
      setSelectedStart("");
    }
    const firstOpen = days.find((d) => classifyVisitDay(d) === "open");
    if (firstOpen) {
      setSelectedDate(firstOpen.date);
    } else if (days[0]) {
      setSelectedDate(days[0].date);
    } else {
      setSelectedDate("");
    }
  }, [slotsData, selectedDate, vendorId]);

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
  const visibleDays = showAllDays ? days : days.slice(0, INITIAL_DAYS_SHOWN);
  const activeDay = days.find((d) => d.date === selectedDate) ?? null;
  const activeDayState = activeDay ? classifyVisitDay(activeDay) : null;
  const activeSlot =
    activeDay?.slots.find((s) => s.start === selectedStart) ?? null;
  const slotFits = activeSlot ? canFitVisitors(activeSlot, visitors) : false;
  const shortNoticeNoRefund =
    isPaid &&
    !!activeDay &&
    !!activeSlot &&
    isSlotLessThan24hAway(activeDay.date, activeSlot.start);

  async function handleConfirm() {
    if (!activeDay || !activeSlot || !slotFits || authLoading) return;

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
        savePendingVisitBooking(vendorId, booking.id);
        setPendingBookingId(booking.id);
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

      clearPendingVisitBooking(vendorId);
      setPendingBookingId(null);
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

      {pendingBookingId && awaitsPayment && (
        <Card>
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-s12"
          >
            <p className="text-web-sm font-medium text-ink">
              {t.booking.pendingBookingNotice}
            </p>
            <Link
              href={url(lang, `visits/my/${pendingBookingId}/`)}
              className={BUTTON}
            >
              {t.booking.openBooking}
            </Link>
          </div>
        </Card>
      )}

      {vendor && (
        <section className="overflow-hidden rounded-card border border-border bg-white">
          <div className="relative h-s160 w-full overflow-hidden bg-surface">
            <StoreCover src={vendor.coverImageUrl} />
          </div>
          <div className="flex flex-col gap-s16 p-s20 sm:flex-row sm:items-start sm:justify-between">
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
                      className="mt-s4 shrink-0 text-primary"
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

            <div className="space-y-s4 text-start sm:text-end">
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
            icon={<ClockIcon size={40} />}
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
                <RadioGroup
                  label={t.booking.dayHeading}
                  labelHidden
                  hiddenReason="The day heading names the group"
                  disabled={busy}
                >
                  <div className="grid grid-cols-2 gap-s10 sm:grid-cols-3 md:grid-cols-4">
                    {visibleDays.map((day) => {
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
                        <RadioCard
                          key={day.date}
                          tile
                          name="visit-day"
                          value={day.date}
                          label={parts.weekday}
                          detail={
                            badgeLabel
                              ? `${parts.date} · ${badgeLabel}`
                              : parts.date
                          }
                          checked={selected}
                          disabled={disabled || busy}
                          onChange={() => {
                            setSelectedDate(day.date);
                            setSelectedStart("");
                            setSubmitError("");
                            setExistingBookingId(null);
                          }}
                        />
                      );
                    })}
                  </div>
                </RadioGroup>
                {days.length > INITIAL_DAYS_SHOWN && (
                  <div>
                    <Button
                      type="button"
                      className={BUTTON_QUIET}
                      onClick={() => setShowAllDays((v) => !v)}
                    >
                      {showAllDays ? t.booking.fewerDays : t.booking.moreDays}
                    </Button>
                  </div>
                )}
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
                  <RadioGroup
                    label={t.booking.slotHeading}
                    labelHidden
                    hiddenReason="The time heading names the group"
                    disabled={busy}
                  >
                    <div className="grid grid-cols-1 gap-s10 sm:grid-cols-2">
                      {activeDay.slots.map((slot) => {
                        const isFull = !slot.available || slot.remaining <= 0;
                        const fits = canFitVisitors(slot, visitors);
                        const selected = slot.start === selectedStart;
                        const showSeats = shouldShowRemainingSeats(
                          slot,
                          visitors,
                        );
                        const detail = isFull
                          ? t.booking.slotFull
                          : showSeats
                            ? fits
                              ? t.booking.seatsLeft(slot.remaining)
                              : t.booking.seatsNotEnough(slot.remaining)
                            : undefined;
                        return (
                          <RadioCard
                            key={slot.start}
                            name="visit-slot"
                            value={slot.start}
                            label={formatWindow(lang, {
                              start: slot.start,
                              end: slot.end,
                            })}
                            detail={detail}
                            checked={selected}
                            disabled={isFull || !fits || busy}
                            onChange={() => {
                              setSelectedStart(slot.start);
                              setSubmitError("");
                              setExistingBookingId(null);
                            }}
                          />
                        );
                      })}
                    </div>
                  </RadioGroup>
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
                    <UserIcon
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
                  <RadioGroup
                    label={t.booking.paymentHeading}
                    labelHidden
                    hiddenReason="The payment heading names the group"
                    disabled={busy}
                  >
                    <div className="grid grid-cols-1 gap-s10 sm:grid-cols-3">
                      <RadioCard
                        name="visit-payment"
                        value="mada"
                        label={t.booking.paymentMada}
                        checked={paymentMethod === "mada"}
                        disabled={busy}
                        onChange={() => setPaymentMethod("mada")}
                      />
                      <RadioCard
                        name="visit-payment"
                        value="card"
                        label={t.booking.paymentCard}
                        checked={paymentMethod === "card"}
                        disabled={busy}
                        onChange={() => setPaymentMethod("card")}
                      />
                      {signedIn && walletEnabled && (
                        <RadioCard
                          name="visit-payment"
                          value="wallet"
                          label={t.booking.paymentWallet}
                          detail={
                            walletQuery.data
                              ? `${t.booking.walletBalance}: ${formatMoney(walletQuery.data.balanceHalalas, lang)}`
                              : undefined
                          }
                          checked={paymentMethod === "wallet"}
                          disabled={!walletCoversFee || busy}
                          onChange={() => setPaymentMethod("wallet")}
                        />
                      )}
                    </div>
                  </RadioGroup>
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
                    shortNoticeNoRefund ? (
                      <p className="font-medium text-danger">
                        {t.booking.policyShortNoticeNoRefund}
                      </p>
                    ) : (
                      <>
                        <p>{t.booking.policyFreeCancel}</p>
                        <p>{t.booking.policyNoRefund}</p>
                      </>
                    )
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
                  disabled={
                    !activeDay || !activeSlot || !slotFits || busy || authLoading
                  }
                  onClick={() => void handleConfirm()}
                >
                  {redirecting
                    ? t.booking.redirecting
                    : submitting
                      ? t.booking.submitting
                      : authLoading
                        ? t.booking.checkingAccount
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
