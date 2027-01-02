"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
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
  Textarea,
} from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { sar } from "@jazlah/ui/format";
import { text } from "@/catalog";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import {
  formatCarcassesCount,
  formatGuestsCount,
  occasionsCopy,
} from "@/content/occasions";
import {
  attempt,
  formatDay,
  formatWindow,
  isNotFound,
  isUuid,
} from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { useFeature } from "@/features/settings/useFeatures";
import {
  formatRiyadhDateTime,
  loadErrorText,
} from "@/features/shared/display";
import { url, type Locale } from "@/site";
import { occasionDetailKey, occasionListKey, useOccasionDetail } from "./api";
import {
  clearAttemptedPaymentPart,
  derivePaymentReturnState,
  formatCountdown,
  isSafePaymentRedirectUrl,
  occasionErrorMessage,
  onlinePaymentMethods,
  packagingLabel,
  readAttemptedPaymentPart,
  saveAttemptedPaymentPart,
  statusTone,
  type OccasionCustomerAction,
  type OccasionDetail,
  type OccasionPaymentPartKind,
} from "./helpers";

const MAX_PENDING_POLLS = 5;

export function OccasionDetailView({ lang, id }: { lang: Locale; id: string }) {
  return (
    <FeatureGate name="occasions" lang={lang}>
      <Guard lang={lang}>
        {() => <OccasionDetailInner lang={lang} id={id} />}
      </Guard>
    </FeatureGate>
  );
}

function QuoteCountdown({
  lang,
  expiresAt,
  onExpire,
}: {
  lang: Locale;
  expiresAt: string;
  onExpire: () => void;
}) {
  const t = occasionsCopy[lang].detail;
  const firedRef = useRef(false);
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, new Date(expiresAt).getTime() - Date.now()),
  );

  useEffect(() => {
    firedRef.current = false;
    const target = new Date(expiresAt).getTime();
    if (Number.isNaN(target)) return;

    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      setRemaining(diff);
      if (diff === 0 && !firedRef.current) {
        firedRef.current = true;
        onExpire();
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  return (
    <p className="text-web-sm text-ink-2">
      {remaining > 0 ? (
        <>
          {t.quoteExpiresIn}:{" "}
          <strong className="font-mono text-ink">
            {formatCountdown(lang, remaining)}
          </strong>
        </>
      ) : (
        <span role="status">{t.quoteExpiredNow}</span>
      )}
    </p>
  );
}

function OccasionDetailInner({ lang, id }: { lang: Locale; id: string }) {
  const t = occasionsCopy[lang];
  const d = t.detail;
  const request = useBff();
  const client = useQueryClient();
  const walletOn = useFeature("wallet") === true;
  const visitsOn = useFeature("visits") === true;

  const searchParams = useSearchParams();
  const fromPayment = searchParams.get("fromPayment") === "1";

  const [attemptedPart] = useState<OccasionPaymentPartKind | null>(() =>
    fromPayment ? readAttemptedPaymentPart(id) : null,
  );

  const query = useOccasionDetail(id, true);
  const occasion = query.data;

  const [actionError, setActionError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  // Unlock buttons if user navigates back from payment provider via bfcache
  useEffect(() => {
    const unlock = () => {
      setRedirecting(false);
      setBusyAction(null);
    };
    window.addEventListener("pageshow", unlock);
    return () => window.removeEventListener("pageshow", unlock);
  }, []);

  // Payment method selection
  const onlineMethods = occasion
    ? onlinePaymentMethods(occasion.paymentMethods)
    : [];
  const [payMethod, setPayMethod] = useState<"mada" | "card">("mada");
  const activePayMethod = onlineMethods.includes(payMethod)
    ? payMethod
    : onlineMethods[0];

  // Dialogs
  const [changeOpen, setChangeOpen] = useState(false);
  const [changeNote, setChangeNote] = useState("");
  const [codOpen, setCodOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [refundTo, setRefundTo] = useState<"card" | "wallet">("card");

  // Limited polling when returning from payment while pending
  const [pollCount, setPollCount] = useState(0);
  const returnState = occasion
    ? derivePaymentReturnState(occasion, fromPayment, attemptedPart)
    : null;

  // Clear stored attempted part once the return result is final
  useEffect(() => {
    if (
      returnState === "paid" ||
      returnState === "failed" ||
      returnState === "refunded" ||
      returnState === "other"
    ) {
      clearAttemptedPaymentPart(id);
    }
  }, [id, returnState]);

  useEffect(() => {
    if (returnState !== "pending" || pollCount >= MAX_PENDING_POLLS) return;
    const timer = setTimeout(() => {
      setPollCount((c) => c + 1);
      void query.refetch();
    }, 2000);
    return () => clearTimeout(timer);
  }, [returnState, pollCount, query]);

  function replaceDetail(next: OccasionDetail) {
    client.setQueryData(occasionDetailKey(id), next);
    void client.invalidateQueries({ queryKey: occasionListKey() });
  }

  async function handleActionError(
    err: unknown,
    context: "payment" | "detail" = "detail",
    dialog?: {
      action: OccasionCustomerAction;
      close: () => void;
    },
  ) {
    const msg = occasionErrorMessage(lang, err, context);
    let refreshed: OccasionDetail | undefined;
    if (
      err instanceof BffError &&
      (err.code === "OCCASION_ACTION_NOT_ALLOWED" ||
        err.code === "OCCASION_QUOTE_EXPIRED" ||
        err.code === "PAYMENT_IN_PROGRESS" ||
        err.code === "CANCEL_NOT_ALLOWED")
    ) {
      const res = await query.refetch();
      refreshed = res.data;
    }

    if (dialog) {
      if (refreshed && !refreshed.allowedActions.includes(dialog.action)) {
        dialog.close();
        setDialogError("");
        setActionError(msg);
      } else {
        setDialogError(msg);
      }
      return;
    }

    setActionError(msg);
  }

  async function doAccept() {
    if (busyAction || redirecting) return;
    setBusyAction("accept");
    setActionError("");
    try {
      const next = await request(
        "/v1/customer/occasions/{id}/accept-quote",
        "post",
        { id },
      );
      replaceDetail(next);
    } catch (err) {
      await handleActionError(err, "detail");
    } finally {
      setBusyAction(null);
    }
  }

  async function doRequestChange() {
    if (busyAction || redirecting) return;
    const trimmed = changeNote.trim();
    if (trimmed.length < 1 || trimmed.length > 500) return;
    setBusyAction("request_change");
    setDialogError("");
    try {
      const next = await request(
        "/v1/customer/occasions/{id}/request-change",
        "post",
        {
          id,
          body: { note: trimmed },
        },
      );
      replaceDetail(next);
      setChangeOpen(false);
      setChangeNote("");
    } catch (err) {
      await handleActionError(err, "detail", {
        action: "request_change",
        close: () => setChangeOpen(false),
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function doPay(part: OccasionPaymentPartKind) {
    if (busyAction || redirecting || !activePayMethod) return;
    setBusyAction(`pay_${part}`);
    setActionError("");
    try {
      const body = {
        part,
        method: activePayMethod,
        channel: "web" as const,
        locale: lang,
      };
      const idemp = await attempt("occasion-pay", [id, body]);
      const res = await request("/v1/customer/occasions/{id}/pay", "post", {
        id,
        idempotencyKey: idemp.key,
        body,
      });
      idemp.complete();
      replaceDetail(res.occasion);
      const target = res.payment?.nextAction?.redirectUrl;
      if (isSafePaymentRedirectUrl(target)) {
        saveAttemptedPaymentPart(id, part);
        setRedirecting(true);
        location.assign(target!);
        return;
      }
      setBusyAction(null);
      setActionError(d.paySection.noRedirectError);
      void query.refetch();
    } catch (err) {
      await handleActionError(err, "payment");
      setBusyAction(null);
    }
  }

  async function doChooseCod() {
    if (busyAction || redirecting) return;
    setBusyAction("choose_cod_balance");
    setDialogError("");
    try {
      const next = await request(
        "/v1/customer/occasions/{id}/balance-cod",
        "post",
        { id },
      );
      replaceDetail(next);
      setCodOpen(false);
    } catch (err) {
      await handleActionError(err, "payment", {
        action: "choose_cod_balance",
        close: () => setCodOpen(false),
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function doCancel() {
    if (busyAction || redirecting) return;
    setBusyAction("cancel");
    setDialogError("");
    try {
      const body = {
        ...(cancelReason.trim() ? { reason: cancelReason.trim() } : {}),
        ...(occasion &&
        occasion.refundOnCancelHalalas !== null &&
        occasion.refundOnCancelHalalas > 0
          ? { refundTo: walletOn ? refundTo : ("card" as const) }
          : {}),
      };
      const idemp = await attempt("occasion-cancel", [id, body]);
      const next = await request("/v1/customer/occasions/{id}/cancel", "post", {
        id,
        idempotencyKey: idemp.key,
        body,
      });
      idemp.complete();
      replaceDetail(next);
      void client.invalidateQueries({ queryKey: ["wallet"] });
      void client.invalidateQueries({ queryKey: ["points"] });
      setCancelOpen(false);
      setCancelReason("");
    } catch (err) {
      await handleActionError(err, "detail", {
        action: "cancel",
        close: () => setCancelOpen(false),
      });
    } finally {
      setBusyAction(null);
    }
  }

  if (!isUuid(id) || isNotFound(query.error)) {
    return (
      <Card>
        <ErrorState
          heading="h1"
          icon={<WarningCircleIcon size={36} />}
          title={t.errors.notFoundTitle}
          description={t.errors.notFoundBody}
          action={
            <Link href={url(lang, "occasions/requests/")} className={BUTTON_QUIET}>
              {d.backToList}
            </Link>
          }
        />
      </Card>
    );
  }

  if (query.isPending) {
    return (
      <div className="grid gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (query.isError && !occasion) {
    return (
      <Card>
        <ErrorState
          heading="h1"
          icon={<WarningCircleIcon size={36} />}
          title={t.errors.title}
          description={loadErrorText(t.errors, query.error)}
          action={
            <Button className={BUTTON_QUIET} onClick={() => void query.refetch()}>
              {t.errors.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (!occasion) return null;

  const actions = occasion.allowedActions;
  const hasAction = (a: OccasionCustomerAction) => actions.includes(a);
  const hasPayAction =
    hasAction("pay_deposit") || hasAction("pay_full") || hasAction("pay_balance");

  const showQuoteCountdown = Boolean(
    occasion.quoteExpiresAt &&
      (occasion.status === "quoted" || occasion.status === "accepted"),
  );
  const showQuoteCard = Boolean(
    occasion.quote && (occasion.quote.note || showQuoteCountdown),
  );

  return (
    <div className="grid gap-s24">
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <div className="flex flex-wrap items-center gap-s12">
          <h1 className="display text-web-3xl text-ink">{occasion.number}</h1>
          <Badge tone={statusTone(occasion.status)}>
            {t.statuses[occasion.status]}
          </Badge>
        </div>
        <Link href={url(lang, "occasions/requests/")} className={BUTTON_QUIET}>
          {d.backToList}
        </Link>
      </div>

      {returnState && (
        <Card>
          <div role="status" className="grid gap-s8">
            <h2 className="display text-web-lg text-ink">
              {returnState === "paid"
                ? d.paymentReturn.paidTitle
                : returnState === "failed"
                  ? d.paymentReturn.failedTitle
                  : returnState === "refunded"
                    ? d.paymentReturn.refundedTitle
                    : returnState === "unknown"
                      ? d.paymentReturn.unknownTitle
                      : returnState === "other"
                        ? d.paymentReturn.otherTitle
                        : pollCount >= MAX_PENDING_POLLS
                          ? d.paymentReturn.pendingStillTitle
                          : d.paymentReturn.pendingTitle}
            </h2>
            <p className="text-web-sm text-ink-2">
              {returnState === "paid"
                ? d.paymentReturn.paidBody
                : returnState === "failed"
                  ? d.paymentReturn.failedBody
                  : returnState === "refunded"
                    ? d.paymentReturn.refundedBody
                    : returnState === "unknown"
                      ? d.paymentReturn.unknownBody
                      : returnState === "other"
                        ? d.paymentReturn.otherBody
                        : pollCount >= MAX_PENDING_POLLS
                          ? d.paymentReturn.pendingStillBody
                          : d.paymentReturn.pendingBody}
            </p>
            {returnState === "pending" && pollCount >= MAX_PENDING_POLLS && (
              <div>
                <Button
                  className={BUTTON_QUIET}
                  onClick={() => {
                    setPollCount(0);
                    void query.refetch();
                  }}
                >
                  {d.paymentReturn.refresh}
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-control border border-danger bg-danger/5 p-s12 text-web-sm text-danger"
        >
          {actionError}
        </div>
      )}

      <div className="grid gap-s24 lg:grid-cols-12 lg:items-start">
        <div className="grid gap-s20 lg:col-span-8">
          <Card>
            <div className="grid gap-s12">
              <h2 className="display text-web-xl text-ink">{d.eventSection}</h2>
              <dl className="grid gap-s8 text-web-sm sm:grid-cols-2">
                <div>
                  <dt className="text-ink-2">{d.host}</dt>
                  <dd className="font-medium text-ink">{occasion.hostName}</dd>
                </div>
                <div>
                  <dt className="text-ink-2">{d.carcasses}</dt>
                  <dd className="font-medium text-ink">
                    {formatCarcassesCount(lang, occasion.carcasses)}
                  </dd>
                </div>
                {occasion.guestCount !== null && (
                  <div>
                    <dt className="text-ink-2">{d.guests}</dt>
                    <dd className="font-medium text-ink">
                      {formatGuestsCount(lang, occasion.guestCount)}
                    </dd>
                  </div>
                )}
                {occasion.orderNumber && occasion.orderId && (
                  <div>
                    <dt className="text-ink-2">{d.orderNumber}</dt>
                    <dd>
                      <Link
                        href={url(lang, `orders/${occasion.orderId}/`)}
                        className="font-medium text-primary underline"
                      >
                        {occasion.orderNumber}
                      </Link>
                    </dd>
                  </div>
                )}
              </dl>
              {occasion.notes && (
                <p className="text-web-sm text-ink-2">
                  <strong className="text-ink">{d.notes}:</strong> {occasion.notes}
                </p>
              )}
              {occasion.changeRequestNote && (
                <p className="text-web-sm text-ink-2">
                  <strong className="text-ink">{d.changeRequestNote}:</strong>{" "}
                  {occasion.changeRequestNote}
                </p>
              )}
              {occasion.cancelledBy && (
                <p className="text-web-sm text-danger">
                  {d.cancelledBy[occasion.cancelledBy]}
                  {occasion.cancelReason ? ` — ${occasion.cancelReason}` : ""}
                </p>
              )}
            </div>
          </Card>

          <Card>
            <div className="grid gap-s12">
              <h2 className="display text-web-xl text-ink">{d.placeSection}</h2>
              <dl className="grid gap-s8 text-web-sm sm:grid-cols-2">
                <div>
                  <dt className="text-ink-2">{d.eventDay}</dt>
                  <dd className="font-medium text-ink">
                    {formatDay(lang, occasion.eventDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-2">{d.window}</dt>
                  <dd className="font-medium text-ink">
                    {formatWindow(lang, occasion.window)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-2">{d.fulfilment}</dt>
                  <dd className="font-medium text-ink">
                    {occasion.fulfilment === "delivery" ? d.delivery : d.pickup}
                  </dd>
                </div>
                {occasion.address && (
                  <div>
                    <dt className="text-ink-2">{occasion.address.label}</dt>
                    <dd className="font-medium text-ink">{occasion.address.text}</dd>
                  </div>
                )}
                {occasion.pickupPoint && (
                  <div>
                    <dt className="text-ink-2">
                      {text(occasion.pickupPoint.name, lang)}
                    </dt>
                    <dd className="font-medium text-ink">
                      {text(occasion.pickupPoint.address, lang)}
                    </dd>
                  </div>
                )}
              </dl>
              {occasion.locationNote && (
                <p className="text-web-sm text-ink-2">
                  <strong className="text-ink">{d.locationNote}:</strong>{" "}
                  {occasion.locationNote}
                </p>
              )}
            </div>
          </Card>

          <Card>
            <div className="grid gap-s12">
              <h2 className="display text-web-xl text-ink">{d.linesSection}</h2>
              <div className="divide-y divide-border">
                {occasion.lines.map((line, i) => (
                  <div
                    key={line.id ?? `${line.productId}-${i}`}
                    className="flex flex-wrap items-start justify-between gap-s12 py-s12 first:pt-0 last:pb-0 text-web-sm"
                  >
                    <div className="grid gap-s4">
                      <p className="font-semibold text-ink">
                        {line.quantity} × {text(line.name, lang)} (
                        {text(line.size.tag, lang)})
                      </p>
                      <div className="flex flex-wrap gap-x-s12 gap-y-s4 text-web-xs text-ink-2">
                        {line.cutting && <span>{text(line.cutting.name, lang)}</span>}
                        {line.packaging && (
                          <span>{packagingLabel(lang, line.packaging)}</span>
                        )}
                        {line.cookDish && (
                          <span>{text(line.cookDish.name, lang)}</span>
                        )}
                        {line.exclusions.length > 0 && (
                          <span>
                            {line.exclusions
                              .map((ex) => text(ex.name, lang))
                              .join(" · ")}
                          </span>
                        )}
                      </div>
                    </div>
                    <PriceTag lang={lang} halalas={line.totalHalalas} />
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {occasion.payments.length > 0 && (
            <Card>
              <div className="grid gap-s12">
                <h2 className="display text-web-xl text-ink">{d.paymentsSection}</h2>
                <div className="divide-y divide-border">
                  {occasion.payments.map((part) => (
                    <div
                      key={part.part}
                      className="flex flex-wrap items-center justify-between gap-s8 py-s12 first:pt-0 last:pb-0 text-web-sm"
                    >
                      <div className="grid gap-s4">
                        <div className="flex flex-wrap items-center gap-s8">
                          <span className="font-semibold text-ink">
                            {d.paymentParts[part.part]}
                          </span>
                          <Badge
                            tone={
                              part.status === "paid"
                                ? "success"
                                : part.status === "pending"
                                  ? "warning"
                                  : part.status === "refunded" || part.status === "void"
                                    ? "danger"
                                    : "info"
                            }
                          >
                            {d.paymentPartStatuses[part.status]}
                          </Badge>
                        </div>
                        {part.paidAt && (
                          <span className="text-web-xs text-ink-2">
                            {formatRiyadhDateTime(lang, part.paidAt)}
                          </span>
                        )}
                        {part.refundedHalalas > 0 && (
                          <span className="text-web-xs text-ink-2">
                            {d.refundedAmount}:{" "}
                            <PriceTag lang={lang} halalas={part.refundedHalalas} />
                          </span>
                        )}
                      </div>
                      <PriceTag lang={lang} halalas={part.amountHalalas} />
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {occasion.refunds.length > 0 && (
            <Card>
              <div className="grid gap-s12">
                <h2 className="display text-web-xl text-ink">{d.refundsSection}</h2>
                <div className="divide-y divide-border">
                  {occasion.refunds.map((ref) => (
                    <div
                      key={ref.id}
                      className="flex flex-wrap items-center justify-between gap-s8 py-s12 first:pt-0 last:pb-0 text-web-sm"
                    >
                      <div className="grid gap-s4">
                        <div className="flex items-center gap-s8">
                          <span className="font-medium text-ink">
                            {d.refundDestinations[ref.destination]}
                          </span>
                          <Badge
                            tone={
                              ref.status === "succeeded"
                                ? "success"
                                : ref.status === "failed"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {d.refundStatuses[ref.status]}
                          </Badge>
                        </div>
                        <span className="text-web-xs text-ink-2">
                          {formatRiyadhDateTime(lang, ref.createdAt)}
                        </span>
                      </div>
                      <PriceTag lang={lang} halalas={ref.amountHalalas} />
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {occasion.timeline.length > 0 && (
            <Card>
              <div className="grid gap-s12">
                <h2 className="display text-web-xl text-ink">{d.timelineSection}</h2>
                <ol className="grid gap-s12 border-s-2 border-border ps-s16 text-web-sm">
                  {occasion.timeline.map((entry, idx) => (
                    <li key={`${entry.kind}-${entry.at}-${idx}`} className="grid gap-s4">
                      <div className="flex flex-wrap items-baseline justify-between gap-s8">
                        <span className="font-medium text-ink">
                          {d.timelineKinds[entry.kind]}
                        </span>
                        <span className="text-web-xs text-ink-2">
                          {formatRiyadhDateTime(lang, entry.at)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-web-xs text-ink-2">{entry.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            </Card>
          )}
        </div>

        <aside className="grid gap-s16 lg:sticky lg:top-anchor-lg lg:col-span-4">
          {occasion.linkedAnimal && (
            <Card>
              <div className="grid gap-s10 text-web-sm">
                <h2 className="display text-web-lg text-ink">
                  {d.linkedAnimal.heading}
                </h2>
                <p className="font-semibold text-ink">
                  <bdi>
                    {occasion.linkedAnimal.number} ·{" "}
                    {lang === "ar"
                      ? occasion.linkedAnimal.product.nameAr
                      : occasion.linkedAnimal.product.nameEn}{" "}
                    ·{" "}
                    {lang === "ar"
                      ? occasion.linkedAnimal.size.nameAr
                      : occasion.linkedAnimal.size.nameEn}
                  </bdi>
                </p>
                <dl className="grid gap-s6">
                  <div className="flex items-center justify-between gap-s8">
                    <dt className="text-ink-2">{d.linkedAnimal.tagLabel}</dt>
                    <dd className="font-semibold text-ink">
                      <bdi>{occasion.linkedAnimal.tagNumber}</bdi>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-s8">
                    <dt className="text-ink-2">{d.linkedAnimal.agreedPrice}</dt>
                    <dd className="font-semibold text-ink">
                      <PriceTag
                        lang={lang}
                        halalas={occasion.linkedAnimal.agreedPriceHalalas}
                      />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-s8">
                    <dt className="text-ink-2">{d.linkedAnimal.prepaid}</dt>
                    <dd className="font-semibold text-success">
                      <PriceTag
                        lang={lang}
                        halalas={occasion.linkedAnimal.prepaidHalalas}
                      />
                    </dd>
                  </div>
                </dl>
                {visitsOn && (
                  <div className="pt-s4">
                    <Link
                      href={url(lang, `animals/${occasion.linkedAnimal.id}/`)}
                      className="text-web-sm font-semibold text-primary hover:underline"
                    >
                      {d.linkedAnimal.viewAnimal}
                    </Link>
                  </div>
                )}
              </div>
            </Card>
          )}
          <Card>
            <div className="grid gap-s12 text-web-sm">
              <h2 className="display text-web-xl text-ink">{d.breakdownSection}</h2>
              <div className="grid gap-s8">
                {occasion.breakdown.map((row, idx) => (
                  <div
                    key={`${row.kind}-${idx}`}
                    className={
                      row.kind === "vat"
                        ? "flex items-center justify-between gap-s8 text-web-xs text-ink-2"
                        : "flex items-center justify-between gap-s8 text-ink"
                    }
                  >
                    <span>{text(row.label, lang)}</span>
                    <PriceTag lang={lang} halalas={row.amountHalalas} />
                  </div>
                ))}
              </div>
              <div className="grid gap-s8 border-t border-border pt-s12">
                <div className="flex items-center justify-between gap-s8 font-bold text-ink">
                  <span>{d.total}</span>
                  <PriceTag lang={lang} halalas={occasion.totalHalalas} />
                </div>
                {occasion.paidHalalas > 0 && (
                  <div className="flex items-center justify-between gap-s8 text-ink-2">
                    <span>{d.paidSoFar}</span>
                    <PriceTag lang={lang} halalas={occasion.paidHalalas} />
                  </div>
                )}
                {occasion.linkedAnimal ? (
                  <>
                    <div className="flex items-center justify-between gap-s8 text-success">
                      <span>{d.prepaidFromAnimal}</span>
                      <span>
                        -
                        <PriceTag
                          lang={lang}
                          halalas={
                            occasion.prepaidHalalas ??
                            occasion.linkedAnimal.prepaidHalalas
                          }
                        />
                      </span>
                    </div>
                    {(occasion.depositDueHalalas ?? 0) > 0 && (
                      <div className="flex items-center justify-between gap-s8 text-ink-2">
                        <span>{d.depositDue}</span>
                        <PriceTag
                          lang={lang}
                          halalas={occasion.depositDueHalalas ?? 0}
                        />
                      </div>
                    )}
                    {(occasion.balanceDueHalalas ?? 0) > 0 && (
                      <div className="flex items-center justify-between gap-s8 text-ink-2">
                        <span>{d.balanceDue}</span>
                        <PriceTag
                          lang={lang}
                          halalas={occasion.balanceDueHalalas ?? 0}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {occasion.depositPct !== null &&
                      occasion.depositHalalas !== null && (
                        <div className="flex items-center justify-between gap-s8 text-ink-2">
                          <span>{d.deposit(occasion.depositPct)}</span>
                          <PriceTag
                            lang={lang}
                            halalas={occasion.depositHalalas}
                          />
                        </div>
                      )}
                    {occasion.balanceHalalas !== null &&
                      occasion.balanceHalalas > 0 && (
                        <div className="flex items-center justify-between gap-s8 text-ink-2">
                          <span>{d.balance}</span>
                          <PriceTag
                            lang={lang}
                            halalas={occasion.balanceHalalas}
                          />
                        </div>
                      )}
                  </>
                )}
                {occasion.balanceDueAt && (
                  <p className="text-web-xs text-ink-2">
                    {d.balanceDueAt}:{" "}
                    <strong className="text-ink">
                      {formatRiyadhDateTime(lang, occasion.balanceDueAt)}
                    </strong>
                  </p>
                )}
                {occasion.balanceMethod && (
                  <p className="text-web-xs text-ink-2">
                    {d.balanceMethodLabel[occasion.balanceMethod]}
                  </p>
                )}
              </div>
            </div>
          </Card>

          {showQuoteCard && occasion.quote && (
            <Card>
              <div className="grid gap-s8 text-web-sm">
                <h2 className="display text-web-xl text-ink">{d.quoteSection}</h2>
                {occasion.quote.note && (
                  <p className="text-ink-2">
                    <strong className="text-ink">{d.quoteNote}:</strong>{" "}
                    {occasion.quote.note}
                  </p>
                )}
                {showQuoteCountdown && occasion.quoteExpiresAt && (
                  <QuoteCountdown
                    lang={lang}
                    expiresAt={occasion.quoteExpiresAt}
                    onExpire={() => void query.refetch()}
                  />
                )}
              </div>
            </Card>
          )}

          {actions.length > 0 && (
            <Card>
              <div className="grid gap-s12">
                <h2 className="display text-web-xl text-ink">{d.actionsSection}</h2>

                {hasPayAction && onlineMethods.length > 0 && (
                  <RadioGroup
                    label={d.paySection.methodLegend}
                    disabled={Boolean(busyAction) || redirecting}
                  >
                    <div className="grid gap-s8">
                      {onlineMethods.map((m) => (
                        <RadioCard
                          key={m}
                          name="occasion-pay-method"
                          value={m}
                          checked={activePayMethod === m}
                          onChange={() => setPayMethod(m)}
                          label={d.paySection[m]}
                        />
                      ))}
                    </div>
                  </RadioGroup>
                )}

                <div className="grid gap-s8">
                  {hasAction("accept") && (
                    <Button
                      className={BUTTON}
                      disabled={Boolean(busyAction) || redirecting}
                      loading={busyAction === "accept"}
                      onClick={() => void doAccept()}
                    >
                      {d.actions.accept}
                    </Button>
                  )}

                  {hasAction("pay_deposit") && (
                    <Button
                      className={BUTTON}
                      disabled={Boolean(busyAction) || redirecting || !activePayMethod}
                      loading={busyAction === "pay_deposit" || redirecting}
                      onClick={() => void doPay("deposit")}
                    >
                      {redirecting ? d.paySection.processing : d.actions.pay_deposit}
                    </Button>
                  )}

                  {hasAction("pay_full") && (
                    <Button
                      className={BUTTON_QUIET}
                      disabled={Boolean(busyAction) || redirecting || !activePayMethod}
                      loading={busyAction === "pay_full" || redirecting}
                      onClick={() => void doPay("full")}
                    >
                      {redirecting ? d.paySection.processing : d.actions.pay_full}
                    </Button>
                  )}

                  {hasAction("pay_balance") && (
                    <Button
                      className={BUTTON}
                      disabled={Boolean(busyAction) || redirecting || !activePayMethod}
                      loading={busyAction === "pay_balance" || redirecting}
                      onClick={() => void doPay("balance")}
                    >
                      {redirecting ? d.paySection.processing : d.actions.pay_balance}
                    </Button>
                  )}

                  {hasAction("choose_cod_balance") && (
                    <Button
                      className={BUTTON_QUIET}
                      disabled={Boolean(busyAction) || redirecting}
                      onClick={() => {
                        setDialogError("");
                        setCodOpen(true);
                      }}
                    >
                      {d.actions.choose_cod_balance}
                    </Button>
                  )}

                  {hasAction("request_change") && (
                    <Button
                      className={BUTTON_QUIET}
                      disabled={Boolean(busyAction) || redirecting}
                      onClick={() => {
                        setDialogError("");
                        setChangeOpen(true);
                      }}
                    >
                      {d.actions.request_change}
                    </Button>
                  )}

                  {hasAction("cancel") && (
                    <Button
                      className={BUTTON_QUIET}
                      disabled={Boolean(busyAction) || redirecting}
                      onClick={() => {
                        setDialogError("");
                        setCancelOpen(true);
                      }}
                    >
                      {d.actions.cancel}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}
        </aside>
      </div>

      {changeOpen && (
        <Dialog
          label={d.dialogs.requestChangeTitle}
          close={d.dialogs.close}
          onDismiss={() => {
            setChangeOpen(false);
            setDialogError("");
          }}
          action={
            <Button
              disabled={changeNote.trim().length < 1 || Boolean(busyAction)}
              loading={busyAction === "request_change"}
              onClick={() => void doRequestChange()}
            >
              {d.dialogs.requestChangeSubmit}
            </Button>
          }
        >
          <div className="grid gap-s12">
            {dialogError && (
              <p role="alert" className="text-web-sm text-danger">
                {dialogError}
              </p>
            )}
            <Textarea
              label={d.dialogs.requestChangeLabel}
              placeholder={d.dialogs.requestChangePlaceholder}
              value={changeNote}
              maxLength={500}
              rows={4}
              onChange={(e) => setChangeNote(e.target.value)}
            />
          </div>
        </Dialog>
      )}

      {codOpen && (
        <Dialog
          label={d.dialogs.codTitle}
          close={d.dialogs.close}
          onDismiss={() => {
            setCodOpen(false);
            setDialogError("");
          }}
          action={
            <Button
              disabled={Boolean(busyAction)}
              loading={busyAction === "choose_cod_balance"}
              onClick={() => void doChooseCod()}
            >
              {d.dialogs.codSubmit}
            </Button>
          }
        >
          <div className="grid gap-s12">
            {dialogError && (
              <p role="alert" className="text-web-sm text-danger">
                {dialogError}
              </p>
            )}
            <p className="text-web-sm text-ink-2">
              {d.dialogs.codBody(
                sar(
                  occasion.linkedAnimal
                    ? (occasion.balanceDueHalalas ?? 0)
                    : (occasion.balanceHalalas ?? 0),
                  lang,
                ),
              )}
            </p>
          </div>
        </Dialog>
      )}

      {cancelOpen && (
        <Dialog
          label={d.dialogs.cancelTitle}
          close={d.dialogs.close}
          onDismiss={() => {
            setCancelOpen(false);
            setDialogError("");
          }}
          action={
            <Button
              disabled={Boolean(busyAction)}
              loading={busyAction === "cancel"}
              onClick={() => void doCancel()}
            >
              {d.dialogs.cancelSubmit}
            </Button>
          }
        >
          <div className="grid gap-s16">
            {dialogError && (
              <p role="alert" className="text-web-sm text-danger">
                {dialogError}
              </p>
            )}
            <p className="text-web-sm font-medium text-ink">
              {occasion.refundOnCancelHalalas && occasion.refundOnCancelHalalas > 0
                ? d.dialogs.cancelRefundNotice(
                    sar(occasion.refundOnCancelHalalas, lang),
                  )
                : d.dialogs.cancelNoRefundNotice}
            </p>

            {occasion.refundOnCancelHalalas !== null &&
              occasion.refundOnCancelHalalas > 0 &&
              (walletOn ? (
                <RadioGroup label={d.dialogs.cancelRefundToLabel}>
                  <div className="grid gap-s8">
                    <RadioCard
                      name="occasion-refund-to"
                      value="card"
                      checked={refundTo === "card"}
                      onChange={() => setRefundTo("card")}
                      label={d.dialogs.cancelRefundCard}
                    />
                    <RadioCard
                      name="occasion-refund-to"
                      value="wallet"
                      checked={refundTo === "wallet"}
                      onChange={() => setRefundTo("wallet")}
                      label={d.dialogs.cancelRefundWallet}
                    />
                  </div>
                </RadioGroup>
              ) : (
                <p className="text-web-sm text-ink-2">
                  {d.dialogs.cancelRefundToCardOnly}
                </p>
              ))}

            <Textarea
              label={d.dialogs.cancelReasonLabel}
              placeholder={d.dialogs.cancelReasonPlaceholder}
              value={cancelReason}
              maxLength={500}
              rows={3}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
        </Dialog>
      )}
    </div>
  );
}
