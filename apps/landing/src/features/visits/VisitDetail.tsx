"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  Dialog,
  ErrorState,
  Link,
  PriceTag,
  RadioCard,
  RadioGroup,
  Skeleton,
  TextField,
} from "@jazlah/ui";
import { sar as formatMoney } from "@jazlah/ui/format";
import {
  ClockIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { text } from "@/catalog";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { animalsCopy } from "@/content/animals";
import { visitsCopy } from "@/content/visits";
import { animalStatusLabel, animalStatusTone } from "@/features/animals/helpers";
import {
  attempt,
  formatDay,
  formatWindow,
  isNotFound,
  isUuid,
  paymentMethodLabel,
} from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { useFeature } from "@/features/settings/useFeatures";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import {
  clearPendingVisitBooking,
  formatCountdown,
  isFreeCancelActive,
  statusBadgeTone,
  visitErrorMessage,
  type VisitBooking,
  type VisitPaymentChoice,
} from "./helpers";

const EXPIRY_BACKOFF_MS = [3000, 5000, 10000, 15000, 30000] as const;

export function VisitDetail({ lang, id }: { lang: Locale; id: string }) {
  return (
    <FeatureGate name="visits" lang={lang}>
      <Guard lang={lang}>
        {() => <VisitDetailContent lang={lang} id={id} />}
      </Guard>
    </FeatureGate>
  );
}

function VisitDetailContent({ lang, id }: { lang: Locale; id: string }) {
  const t = visitsCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();
  const walletEnabled = useFeature("wallet") === true;
  const validId = isUuid(id);

  const query = useQuery<VisitBooking>({
    queryKey: ["visits", "detail", id],
    enabled: validId,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/visits/{id}", "get", { id, signal }),
  });

  const walletQuery = useQuery({
    queryKey: ["wallet"],
    enabled: walletEnabled,
    retry: false,
    staleTime: 30_000,
    queryFn: ({ signal }) => request("/v1/customer/wallet", "get", { signal }),
  });

  // Re-read when the tab becomes visible so late status transitions show by themselves.
  useEffect(() => {
    if (!validId) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void query.refetch();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [validId, query]);

  const booking = query.data;
  const [now, setNow] = useState(() => Date.now());
  const expiryRetriesRef = useRef(0);

  // Clear pending booking pointer once the booking is no longer pending_payment.
  useEffect(() => {
    if (booking && booking.status !== "pending_payment") {
      clearPendingVisitBooking(booking.vendor.id);
    }
  }, [booking]);

  // Tick every second while paymentExpiresAt is in the future.
  // Once expired, stop ticking and poll with a growing delay (up to 5 times).
  useEffect(() => {
    if (
      !booking ||
      booking.status !== "pending_payment" ||
      !booking.paymentExpiresAt
    ) {
      expiryRetriesRef.current = 0;
      return;
    }
    const expiresMs = Date.parse(booking.paymentExpiresAt);
    if (Number.isNaN(expiresMs)) return;

    if (Date.now() < expiresMs) {
      expiryRetriesRef.current = 0;
      const interval = setInterval(() => {
        const current = Date.now();
        setNow(current);
        if (current >= expiresMs) {
          clearInterval(interval);
        }
      }, 1000);
      return () => clearInterval(interval);
    }

    if (expiryRetriesRef.current >= EXPIRY_BACKOFF_MS.length) {
      return;
    }
    const delay = EXPIRY_BACKOFF_MS[expiryRetriesRef.current];
    const timer = setTimeout(() => {
      expiryRetriesRef.current += 1;
      void query.refetch();
    }, delay);
    return () => clearTimeout(timer);
  }, [booking, now, query]);

  // Pay dialog state
  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<VisitPaymentChoice>("mada");
  const [payPending, setPayPending] = useState(false);
  const [payRedirecting, setPayRedirecting] = useState(false);
  const [payError, setPayError] = useState("");
  const payLockRef = useRef(false);

  // Unlock pay dialog on browser Back (pageshow / bfcache) and refresh booking.
  useEffect(() => {
    if (!validId) return;
    const onPageShow = () => {
      payLockRef.current = false;
      setPayPending(false);
      setPayRedirecting(false);
      void query.refetch();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [validId, query]);

  const walletBalance = walletQuery.data?.balanceHalalas ?? 0;
  const walletCoversFee =
    walletEnabled &&
    !!booking &&
    booking.feeHalalas > 0 &&
    walletBalance >= booking.feeHalalas;

  // If wallet stops covering the fee while wallet is selected, fall back to mada.
  useEffect(() => {
    if (payMethod === "wallet" && !walletCoversFee) {
      setPayMethod("mada");
    }
  }, [payMethod, walletCoversFee]);

  // Cancel dialog state
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelChecking, setCancelChecking] = useState(false);
  const [cancelCheckFailed, setCancelCheckFailed] = useState(false);
  const [cancelSnapshot, setCancelSnapshot] = useState<VisitBooking | null>(
    null,
  );
  const [cancelFreeAtOpen, setCancelFreeAtOpen] = useState<boolean>(false);
  const [cancelWindowChanged, setCancelWindowChanged] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelError, setCancelError] = useState("");

  if (!validId || isNotFound(query.error)) {
    return (
      <Card>
        <div className="space-y-s16">
          <h2 className="display text-web-xl text-ink">
            {t.detail.notFoundTitle}
          </h2>
          <p className="text-web-sm text-ink-2">{t.detail.notFoundBody}</p>
          <Link href={url(lang, "visits/my/")} className={BUTTON_QUIET}>
            {t.nav.backToMyVisits}
          </Link>
        </div>
      </Card>
    );
  }

  if (query.isPending) {
    return (
      <div className="space-y-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (query.isError && !booking) {
    return (
      <Card>
        <ErrorState
          icon={<WarningCircleIcon size={40} />}
          title={t.detail.errorTitle}
          description={loadErrorText(
            {
              description: t.detail.errorBody,
              rateLimited: t.errors.rateLimited,
            },
            query.error,
          )}
          action={
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void query.refetch()}
            >
              {t.hub.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (!booking) return null;

  const canPay = booking.allowedActions.includes("pay");
  const canCancel = booking.allowedActions.includes("cancel");
  const countdown =
    booking.status === "pending_payment"
      ? formatCountdown(booking.paymentExpiresAt, now)
      : null;
  const vendorName = text(booking.vendor.name, lang);
  const instructions = booking.farm?.instructions
    ? text(booking.farm.instructions, lang)
    : "";

  async function refreshBeforeCancel() {
    setCancelError("");
    setCancelCheckFailed(false);
    setCancelWindowChanged(false);
    setCancelChecking(true);
    try {
      const fresh = await query.refetch();
      if (fresh.isError || !fresh.data) {
        setCancelCheckFailed(true);
        setCancelSnapshot(null);
        return;
      }
      setCancelSnapshot(fresh.data);
      setCancelFreeAtOpen(isFreeCancelActive(fresh.data.freeCancelUntil));
    } finally {
      setCancelChecking(false);
    }
  }

  function openCancelDialog() {
    setCancelReason("");
    setCancelOpen(true);
    void refreshBeforeCancel();
  }

  async function handleConfirmCancel() {
    if (cancelPending || cancelChecking || cancelCheckFailed || !cancelSnapshot) {
      return;
    }
    if (!cancelSnapshot.allowedActions.includes("cancel")) {
      return;
    }
    // If the 24-hour line passed while the dialog was open, do not send the cancel yet:
    // update the text and ask the customer to confirm again.
    if (
      cancelSnapshot.feeHalalas > 0 &&
      cancelSnapshot.status === "booked" &&
      cancelFreeAtOpen &&
      !isFreeCancelActive(cancelSnapshot.freeCancelUntil)
    ) {
      setCancelFreeAtOpen(false);
      setCancelWindowChanged(true);
      return;
    }

    setCancelPending(true);
    setCancelError("");
    try {
      const trimmed = cancelReason.trim();
      const updated = await request("/v1/customer/visits/{id}/cancel", "post", {
        id,
        body: trimmed ? { reason: trimmed } : {},
      });
      queryClient.setQueryData(["visits", "detail", id], updated);
      void queryClient.invalidateQueries({ queryKey: ["visits"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      setCancelOpen(false);
    } catch (error) {
      setCancelError(visitErrorMessage(lang, error));
      void query.refetch();
    } finally {
      setCancelPending(false);
    }
  }

  async function handleConfirmPay() {
    if (payLockRef.current || payPending || payRedirecting) return;
    payLockRef.current = true;
    setPayPending(true);
    setPayError("");
    const body = {
      method: payMethod,
      channel: "web" as const,
      locale: lang,
    };
    try {
      const idemp = await attempt("visit-pay", { id, ...body });
      const updated = await request("/v1/customer/visits/{id}/pay", "post", {
        id,
        body,
        idempotencyKey: idemp.key,
      });
      idemp.complete();
      queryClient.setQueryData(["visits", "detail", id], updated);
      void queryClient.invalidateQueries({ queryKey: ["visits"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });

      if (updated.status === "pending_payment") {
        const redirectUrl = updated.payment?.nextAction?.redirectUrl;
        if (redirectUrl) {
          setPayRedirecting(true);
          window.location.assign(redirectUrl);
          return;
        }
        setPayError(t.booking.paymentPageUnavailable);
        setPayPending(false);
        payLockRef.current = false;
        return;
      }

      setPayOpen(false);
      setPayPending(false);
      payLockRef.current = false;
    } catch (error) {
      setPayError(visitErrorMessage(lang, error));
      void query.refetch();
      setPayPending(false);
      payLockRef.current = false;
    }
  }

  const freshAllowsCancel =
    !!cancelSnapshot && cancelSnapshot.allowedActions.includes("cancel");
  const cancelMoneyText = !cancelSnapshot
    ? ""
    : cancelWindowChanged
      ? t.detail.cancelWindowChanged
      : cancelSnapshot.feeHalalas === 0
        ? t.detail.cancelFreeVisit
        : cancelSnapshot.status === "pending_payment"
          ? t.detail.cancelPendingPayment
          : cancelFreeAtOpen
            ? t.detail.cancelFreePaid(
                formatMoney(cancelSnapshot.feeHalalas, lang),
              )
            : t.detail.cancelNoRefundPaid;

  const showCancellationCard =
    booking.status === "cancelled" ||
    (booking.status === "expired" &&
      booking.refundHalalas !== null &&
      booking.refundHalalas > 0);

  return (
    <div className="space-y-s20">
      <div>
        <Link
          href={url(lang, "visits/my/")}
          className="inline-flex min-h-touch items-center text-web-sm text-primary hover:underline"
        >
          {t.nav.backToMyVisits}
        </Link>
      </div>

      {/* Main summary */}
      <Card>
        <div className="space-y-s16">
          <div className="flex flex-wrap items-center justify-between gap-s12">
            <div>
              <p className="text-web-xs text-ink-2">{t.detail.bookingNumber}</p>
              <h2 className="display text-web-2xl text-ink">{booking.number}</h2>
            </div>
            <Badge tone={statusBadgeTone(booking.status)}>
              {t.statuses[booking.status]}
            </Badge>
          </div>

          {booking.status === "pending_payment" && booking.paymentExpiresAt && (
            <p
              role="status"
              className="rounded-card bg-surface px-s12 py-s10 text-web-sm font-medium text-ink"
            >
              {countdown
                ? t.detail.payExpiresIn(countdown)
                : t.detail.payExpiredNow}
            </p>
          )}

          <dl className="grid grid-cols-1 gap-s12 border-y border-border py-s16 text-web-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-2">{t.detail.farmLabel}</dt>
              <dd className="mt-s4 font-semibold text-ink">
                <bdi>{vendorName}</bdi>
              </dd>
            </div>
            <div>
              <dt className="text-ink-2">{t.detail.dayLabel}</dt>
              <dd className="mt-s4 inline-flex items-center gap-s6 font-semibold text-ink">
                <ClockIcon aria-hidden size={16} className="text-primary" />
                {formatDay(lang, booking.date)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-2">{t.detail.timeLabel}</dt>
              <dd className="mt-s4 inline-flex items-center gap-s6 font-semibold text-ink">
                <ClockIcon aria-hidden size={16} className="text-primary" />
                {formatWindow(lang, { start: booking.start, end: booking.end })}
              </dd>
            </div>
            <div>
              <dt className="text-ink-2">{t.detail.visitorsLabel}</dt>
              <dd className="mt-s4 inline-flex items-center gap-s6 font-semibold text-ink">
                <UserIcon aria-hidden size={16} className="text-primary" />
                {t.booking.visitorsCount(booking.visitors)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-2">{t.detail.feeLabel}</dt>
              <dd className="mt-s4 font-semibold text-ink">
                {booking.feeHalalas > 0 ? (
                  <PriceTag lang={lang} halalas={booking.feeHalalas} />
                ) : (
                  <span className="text-success">{t.hub.free}</span>
                )}
              </dd>
            </div>
            {booking.paidWith && (
              <div>
                <dt className="text-ink-2">{t.detail.paidWithLabel}</dt>
                <dd className="mt-s4 font-semibold text-ink">
                  {paymentMethodLabel(lang, booking.paidWith)}
                </dd>
              </div>
            )}
          </dl>

          {/* Actions strictly from allowedActions */}
          {(canPay || canCancel) && (
            <div className="flex flex-wrap gap-s12">
              {canPay && (
                <Button
                  type="button"
                  className={BUTTON}
                  onClick={() => {
                    setPayError("");
                    setPayOpen(true);
                  }}
                >
                  {t.detail.payAction}
                </Button>
              )}
              {canCancel && (
                <Button
                  type="button"
                  className={BUTTON_QUIET}
                  onClick={() => openCancelDialog()}
                >
                  {t.detail.cancelAction}
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Farm location, directions, notes, phone */}
      {booking.farm && (
        <Card>
          <div className="space-y-s14">
            <h3 className="display text-web-lg text-ink">
              {t.detail.placeHeading}
            </h3>
            {booking.farm.address && (
              <p className="flex items-start gap-s8 text-web-sm text-ink">
                <MapPinIcon
                  aria-hidden
                  size={18}
                  className="mt-s4 shrink-0 text-primary"
                />
                <span>
                  <bdi>{booking.farm.address}</bdi>
                </span>
              </p>
            )}
            {instructions && (
              <div className="space-y-s4 rounded-card bg-surface p-s12 text-web-sm">
                <p className="font-semibold text-ink">{t.detail.notesLabel}</p>
                <p className="whitespace-pre-line text-ink-2">
                  <bdi>{instructions}</bdi>
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-s12">
              <Link
                href={booking.farm.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={BUTTON}
              >
                {t.detail.directionsAction}
              </Link>
              {booking.farm.phone && (
                <Link
                  href={`tel:${booking.farm.phone}`}
                  className={BUTTON_QUIET}
                >
                  <PhoneIcon aria-hidden size={18} />
                  <span dir="ltr">{booking.farm.phone}</span>
                </Link>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Cancellation / refund details */}
      {showCancellationCard && (
        <Card>
          <div className="space-y-s12">
            <h3 className="display text-web-lg text-ink">
              {t.detail.cancellationHeading}
            </h3>
            <dl className="grid grid-cols-1 gap-s10 text-web-sm sm:grid-cols-2">
              {booking.cancelledBy && (
                <div>
                  <dt className="text-ink-2">{t.detail.cancelledByLabel}</dt>
                  <dd className="mt-s4 font-semibold text-ink">
                    {booking.cancelledBy === "vendor"
                      ? t.detail.cancelledByVendor
                      : t.detail.cancelledByCustomer}
                  </dd>
                </div>
              )}
              {booking.cancelReason && (
                <div>
                  <dt className="text-ink-2">
                    {t.detail.cancelReasonDetailLabel}
                  </dt>
                  <dd className="mt-s4 break-words font-semibold text-ink">
                    <bdi>{booking.cancelReason}</bdi>
                  </dd>
                </div>
              )}
              {booking.refundHalalas !== null && (
                <div>
                  <dt className="text-ink-2">{t.detail.refundAmountLabel}</dt>
                  <dd className="mt-s4 font-semibold text-ink">
                    {booking.refundHalalas > 0 ? (
                      <PriceTag lang={lang} halalas={booking.refundHalalas} />
                    ) : (
                      t.detail.refundNone
                    )}
                  </dd>
                </div>
              )}
              {booking.refundStatus && (
                <div>
                  <dt className="text-ink-2">{t.detail.refundStatusLabel}</dt>
                  <dd className="mt-s4 font-semibold text-ink">
                    {booking.refundStatus === "pending"
                      ? t.detail.refundPending
                      : t.detail.refundRefunded}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </Card>
      )}

      {/* Reserved animals registered from this visit */}
      {booking.animals && booking.animals.length > 0 && (
        <Card>
          <div className="space-y-s14">
            <h3 className="display text-web-lg text-ink">
              {animalsCopy[lang].bookingSection.heading}
            </h3>
            <ul className="divide-y divide-border">
              {booking.animals.map((animal) => (
                <li
                  key={animal.id}
                  className="flex flex-wrap items-center justify-between gap-s12 py-s12 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-s4">
                    <div className="flex flex-wrap items-center gap-s8">
                      <span className="text-web-sm font-semibold text-ink">
                        {animal.number}
                      </span>
                      <Badge tone={animalStatusTone(animal.status)}>
                        {animalStatusLabel(lang, animal.status)}
                      </Badge>
                    </div>
                    <p className="text-web-xs text-ink-2">
                      {animalsCopy[lang].bookingSection.tagPrefix}:{" "}
                      <bdi className="font-medium text-ink">{animal.tagNumber}</bdi>
                    </p>
                  </div>
                  <div className="flex items-center gap-s12">
                    <span className="text-web-sm font-semibold text-ink">
                      <PriceTag lang={lang} halalas={animal.agreedPriceHalalas} />
                    </span>
                    <Link
                      href={url(lang, `animals/${animal.id}/`)}
                      className={BUTTON_QUIET}
                    >
                      {animalsCopy[lang].bookingSection.viewAnimal}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {/* Pay dialog */}
      {payOpen && (
        <Dialog
          label={t.detail.payDialogTitle}
          close={t.detail.cancelKeep}
          onDismiss={() => {
            if (!payPending && !payRedirecting) setPayOpen(false);
          }}
        >
          <div className="space-y-s16">
            <RadioGroup
              label={t.booking.paymentHeading}
              labelHidden
              hiddenReason="The dialog title names the payment methods"
              disabled={payPending || payRedirecting}
            >
              <div className="grid grid-cols-1 gap-s10">
                <RadioCard
                  name="visit-detail-payment"
                  value="mada"
                  label={t.booking.paymentMada}
                  checked={payMethod === "mada"}
                  disabled={payPending || payRedirecting}
                  onChange={() => setPayMethod("mada")}
                />
                <RadioCard
                  name="visit-detail-payment"
                  value="card"
                  label={t.booking.paymentCard}
                  checked={payMethod === "card"}
                  disabled={payPending || payRedirecting}
                  onChange={() => setPayMethod("card")}
                />
                {walletEnabled && (
                  <RadioCard
                    name="visit-detail-payment"
                    value="wallet"
                    label={t.booking.paymentWallet}
                    detail={
                      walletQuery.data
                        ? `${t.booking.walletBalance}: ${formatMoney(walletQuery.data.balanceHalalas, lang)}`
                        : undefined
                    }
                    checked={payMethod === "wallet"}
                    disabled={!walletCoversFee || payPending || payRedirecting}
                    onChange={() => setPayMethod("wallet")}
                  />
                )}
              </div>
            </RadioGroup>

            {payError && (
              <p role="alert" className="text-web-sm text-danger">
                {payError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-s10">
              <Button
                type="button"
                className={BUTTON_QUIET}
                disabled={payPending || payRedirecting}
                onClick={() => setPayOpen(false)}
              >
                {t.detail.cancelKeep}
              </Button>
              <Button
                type="button"
                className={BUTTON}
                disabled={payPending || payRedirecting}
                onClick={() => void handleConfirmPay()}
              >
                {payRedirecting
                  ? t.booking.redirecting
                  : payPending
                    ? t.booking.submitting
                    : t.detail.payDialogConfirm}
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* Cancel dialog */}
      {cancelOpen && (
        <Dialog
          label={t.detail.cancelDialogTitle}
          close={t.detail.cancelKeep}
          onDismiss={() => {
            if (!cancelPending) setCancelOpen(false);
          }}
        >
          <div className="space-y-s16">
            {cancelChecking ? (
              <p className="text-web-sm text-ink-2">
                {t.detail.cancelChecking}
              </p>
            ) : cancelCheckFailed ? (
              <div role="alert" className="space-y-s12">
                <p className="text-web-sm text-danger">
                  {t.detail.cancelCheckFailed}
                </p>
                <Button
                  type="button"
                  className={BUTTON_QUIET}
                  onClick={() => void refreshBeforeCancel()}
                >
                  {t.hub.retry}
                </Button>
              </div>
            ) : !freshAllowsCancel ? (
              <p role="alert" className="text-web-sm text-danger">
                {t.detail.cancelNoLongerAllowed}
              </p>
            ) : (
              <>
                <p
                  className={
                    cancelWindowChanged
                      ? "text-web-sm font-medium text-danger"
                      : "text-web-sm text-ink"
                  }
                >
                  {cancelMoneyText}
                </p>
                <TextField
                  label={t.detail.cancelReasonLabel}
                  placeholder={t.detail.cancelReasonPlaceholder}
                  maxLength={300}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  disabled={cancelPending}
                />
              </>
            )}

            {cancelError && (
              <p role="alert" className="text-web-sm text-danger">
                {cancelError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-s10">
              <Button
                type="button"
                className={BUTTON_QUIET}
                disabled={cancelPending}
                onClick={() => setCancelOpen(false)}
              >
                {t.detail.cancelKeep}
              </Button>
              {!cancelChecking && !cancelCheckFailed && freshAllowsCancel && (
                <Button
                  type="button"
                  className={BUTTON}
                  disabled={cancelPending}
                  onClick={() => void handleConfirmCancel()}
                >
                  {t.detail.cancelConfirm}
                </Button>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
