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
} from "@jazlah/ui";
import { sar as formatMoney } from "@jazlah/ui/format";
import { ClockIcon, TagIcon, WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { toast } from "@/components/toast";
import { animalsCopy } from "@/content/animals";
import {
  attempt,
  formatDay,
  isNotFound,
  isUuid,
  paymentMethodLabel,
} from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import {
  formatRiyadhDateTime,
  loadErrorText,
} from "@/features/shared/display";
import { PrivatePhoto } from "@/features/shared/PrivatePhoto";
import { url, type Locale } from "@/site";
import {
  animalErrorMessage,
  animalStatusLabel,
  animalStatusTone,
  bilingualName,
  depositAtStake,
  formatTimeRemaining,
  type AnimalDepositMethod,
  type ReservedAnimal,
} from "./helpers";
import { LinkOccasionDialog } from "./LinkOccasionDialog";

const EXPIRY_BACKOFF_MS = [3000, 5000, 10000, 15000, 30000] as const;

export function AnimalDetail({ lang, id }: { lang: Locale; id: string }) {
  return (
    <FeatureGate name="visits" lang={lang}>
      <Guard lang={lang}>
        {() => <AnimalDetailContent lang={lang} id={id} />}
      </Guard>
    </FeatureGate>
  );
}

function AnimalDetailContent({ lang, id }: { lang: Locale; id: string }) {
  const t = animalsCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();
  const validId = isUuid(id);

  const query = useQuery<ReservedAnimal>({
    queryKey: ["animals", "detail", id],
    enabled: validId,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/animals/{id}", "get", { id, signal }),
  });

  // Re-read when tab becomes visible.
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

  const animal = query.data;
  const [now, setNow] = useState(() => Date.now());
  const expiryRetriesRef = useRef(0);

  // Tick while depositDueAt or pending order expiresAt is in the future, then poll calmly once expired.
  useEffect(() => {
    const deadlineIso =
      animal?.status === "reserved"
        ? animal.depositDueAt
        : animal?.status === "scheduled" &&
            animal.order?.status === "pending_payment"
          ? animal.order.expiresAt
          : null;

    if (!deadlineIso) {
      expiryRetriesRef.current = 0;
      return;
    }
    const deadlineMs = Date.parse(deadlineIso);
    if (Number.isNaN(deadlineMs)) return;

    if (Date.now() < deadlineMs) {
      expiryRetriesRef.current = 0;
      const interval = setInterval(() => {
        const current = Date.now();
        setNow(current);
        if (current >= deadlineMs) clearInterval(interval);
      }, 1000);
      return () => clearInterval(interval);
    }

    if (expiryRetriesRef.current >= EXPIRY_BACKOFF_MS.length) return;
    const delay = EXPIRY_BACKOFF_MS[expiryRetriesRef.current];
    const timer = setTimeout(() => {
      expiryRetriesRef.current += 1;
      void query.refetch();
    }, delay);
    return () => clearTimeout(timer);
  }, [animal, now, query]);

  // Pay deposit dialog state
  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<AnimalDepositMethod>("mada");
  const [payPending, setPayPending] = useState(false);
  const [payRedirecting, setPayRedirecting] = useState(false);
  const [payError, setPayError] = useState("");
  const payLockRef = useRef(false);

  // Cancel dialog state
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelChanged, setCancelChanged] = useState(false);

  // Link occasion dialog state
  const [linkOpen, setLinkOpen] = useState(false);

  // Unlock pay dialog on browser Back (pageshow / bfcache) and refresh animal.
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

  if (!validId || isNotFound(query.error)) {
    return (
      <Card>
        <div className="space-y-s16">
          <h2 className="display text-web-xl text-ink">
            {t.detail.notFoundTitle}
          </h2>
          <p className="text-web-sm text-ink-2">{t.detail.notFoundBody}</p>
          <Link href={url(lang, "animals/")} className={BUTTON_QUIET}>
            {t.nav.backToList}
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

  if (query.isError && !animal) {
    return (
      <Card>
        <ErrorState
          heading="h2"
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
              {t.list.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (!animal) return null;

  const productName = bilingualName(animal.product, lang);
  const sizeName = bilingualName(animal.size, lang);
  const vendorName = bilingualName(animal.vendor, lang);
  const loadedAt = query.dataUpdatedAt || 0;

  const canPayDeposit = animal.allowedActions.includes("pay_deposit");
  const canSchedule = animal.allowedActions.includes("schedule");
  const canLinkOccasion = animal.allowedActions.includes("link_occasion");
  const canCancel = animal.allowedActions.includes("cancel");

  const depositMethods = (animal.paymentMethods?.items ?? []).filter(
    (m): m is typeof m & { method: AnimalDepositMethod } =>
      m.method === "mada" || m.method === "card" || m.method === "wallet",
  );
  const firstAvailableMethod = depositMethods.find((m) => m.isAvailable)?.method;
  const effectivePayMethod = depositMethods.some(
    (m) => m.method === payMethod && m.isAvailable,
  )
    ? payMethod
    : (firstAvailableMethod ?? "mada");

  const depositCountdown =
    animal.status === "reserved" && animal.depositDueAt
      ? formatTimeRemaining(lang, animal.depositDueAt, now)
      : null;

  async function handleConfirmDeposit() {
    if (payLockRef.current || payPending || payRedirecting || !firstAvailableMethod) {
      return;
    }
    payLockRef.current = true;
    setPayPending(true);
    setPayError("");
    const body = {
      method: effectivePayMethod,
      channel: "web" as const,
      locale: lang,
    };
    try {
      const idemp = await attempt("animal-deposit", { id, ...body });
      const res = await request("/v1/customer/animals/{id}/pay-deposit", "post", {
        id,
        body,
        idempotencyKey: idemp.key,
      });
      idemp.complete();
      queryClient.setQueryData(["animals", "detail", id], res.animal);
      void queryClient.invalidateQueries({ queryKey: ["animals"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });

      if (res.payment === null) {
        toast({ text: t.deposit.walletPaidSuccess });
        setPayOpen(false);
        setPayPending(false);
        payLockRef.current = false;
        return;
      }

      const redirectUrl = res.payment.nextAction?.redirectUrl;
      if (redirectUrl) {
        setPayRedirecting(true);
        window.location.assign(redirectUrl);
        return;
      }

      setPayError(t.deposit.paymentPageUnavailable);
      setPayPending(false);
      payLockRef.current = false;
    } catch (err) {
      setPayError(animalErrorMessage(lang, err));
      void query.refetch();
      setPayPending(false);
      payLockRef.current = false;
    }
  }

  async function handleConfirmCancel() {
    if (cancelPending) return;
    setCancelPending(true);
    setCancelError("");
    setCancelChanged(false);
    try {
      // The deposit may have been paid since this page was read: nobody loses it without having read so.
      const fresh = await query.refetch();
      if (fresh.isError || !fresh.data) {
        setCancelError(animalErrorMessage(lang, fresh.error));
        return;
      }
      if (!losesDeposit && depositAtStake(fresh.data)) {
        setCancelChanged(true);
        return;
      }
      const updated = await request("/v1/customer/animals/{id}/cancel", "post", {
        id,
      });
      queryClient.setQueryData(["animals", "detail", id], updated);
      void queryClient.invalidateQueries({ queryKey: ["animals"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      setCancelOpen(false);
    } catch (err) {
      setCancelError(animalErrorMessage(lang, err));
      void query.refetch();
    } finally {
      setCancelPending(false);
    }
  }

  const losesDeposit = depositAtStake(animal);

  return (
    <div className="space-y-s20">
      <div>
        <Link
          href={url(lang, "animals/")}
          className="inline-flex min-h-touch items-center text-web-sm text-primary hover:underline"
        >
          {t.nav.backToList}
        </Link>
      </div>

      {/* Header & Animal info */}
      <Card>
        <div className="space-y-s16">
          <div className="flex flex-wrap items-center justify-between gap-s12">
            <div>
              <p className="text-web-xs text-ink-2">{t.detail.animalNumber}</p>
              <h2 className="display text-web-2xl text-ink">{animal.number}</h2>
            </div>
            <Badge tone={animalStatusTone(animal.status)}>
              {animalStatusLabel(
                lang,
                animal.status,
                animal.order?.fulfilmentDate,
              )}
            </Badge>
          </div>

          {animal.paymentPending && (
            <p
              role="status"
              className="rounded-control bg-surface px-s12 py-s10 text-web-sm font-medium text-ink"
            >
              {t.detail.paymentPendingNotice}
            </p>
          )}

          {animal.status === "reserved" &&
            !animal.paymentPending &&
            animal.depositDueAt && (
              <div
                role="status"
                className="space-y-s4 rounded-control bg-surface px-s12 py-s10 text-web-sm text-ink"
              >
                <p className="inline-flex items-center gap-s6 font-semibold">
                  <ClockIcon aria-hidden size={16} className="text-primary" />
                  {depositCountdown
                    ? t.detail.depositDeadlineIn(depositCountdown)
                    : t.detail.depositExpiredNow}
                </p>
                <p className="text-web-xs text-ink-2">
                  {t.detail.depositDeadlineAt(
                    formatRiyadhDateTime(lang, animal.depositDueAt),
                  )}{" "}
                  · {t.detail.depositExpiredHint}
                </p>
              </div>
            )}

          {animal.photo && (
            <div className="max-w-sm overflow-hidden rounded-control bg-surface">
              <PrivatePhoto
                src={animal.photo.url}
                alt={t.detail.photoAlt(productName, animal.tagNumber)}
                loadedAt={loadedAt}
                reload={() => void query.refetch()}
                className="aspect-video w-full object-cover"
              />
            </div>
          )}

          <dl className="grid grid-cols-1 gap-s12 border-y border-border py-s16 text-web-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-2">{t.detail.farmLabel}</dt>
              <dd className="mt-s4 font-semibold text-ink">
                <bdi>{vendorName}</bdi>
              </dd>
            </div>
            <div>
              <dt className="text-ink-2">{t.detail.productLabel}</dt>
              <dd className="mt-s4 font-semibold text-ink">
                <bdi>
                  {productName} · {sizeName}
                </bdi>
              </dd>
            </div>
            <div>
              <dt className="text-ink-2">{t.detail.tagLabel}</dt>
              <dd className="mt-s4 inline-flex items-center gap-s6 font-semibold text-ink">
                <TagIcon aria-hidden size={16} className="text-primary" />
                <bdi>{animal.tagNumber}</bdi>
              </dd>
            </div>
            {animal.weightKg !== null && (
              <div>
                <dt className="text-ink-2">{t.detail.weightLabel}</dt>
                <dd className="mt-s4 font-semibold text-ink">
                  {t.detail.weightValue(animal.weightKg)}
                </dd>
              </div>
            )}
            {animal.ageMonths !== null && (
              <div>
                <dt className="text-ink-2">{t.detail.ageLabel}</dt>
                <dd className="mt-s4 font-semibold text-ink">
                  {t.detail.ageValue(animal.ageMonths)}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-ink-2">{t.detail.registeredAtLabel}</dt>
              <dd className="mt-s4 font-semibold text-ink">
                {formatRiyadhDateTime(lang, animal.registeredAt)}
              </dd>
            </div>
            {animal.depositPaidAt && (
              <div>
                <dt className="text-ink-2">{t.detail.depositPaidAtLabel}</dt>
                <dd className="mt-s4 font-semibold text-ink">
                  {formatRiyadhDateTime(lang, animal.depositPaidAt)}
                </dd>
              </div>
            )}
            {animal.depositPaidWith && (
              <div>
                <dt className="text-ink-2">{t.detail.depositPaidWithLabel}</dt>
                <dd className="mt-s4 font-semibold text-ink">
                  {paymentMethodLabel(lang, animal.depositPaidWith)}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-ink-2">{t.detail.bookingLabel}</dt>
              <dd className="mt-s4">
                <Link
                  href={url(lang, `visits/my/${animal.bookingId}/`)}
                  className="font-semibold text-primary hover:underline"
                >
                  {t.detail.viewBooking}
                </Link>
              </dd>
            </div>
          </dl>

          {/* Actions strictly from allowedActions */}
          {animal.allowedActions.length > 0 && (
            <div className="flex flex-wrap gap-s12">
              {canPayDeposit && (
                <Button
                  type="button"
                  className={BUTTON}
                  onClick={() => {
                    setPayError("");
                    setPayOpen(true);
                  }}
                >
                  {t.detail.actions.pay_deposit}
                </Button>
              )}
              {canSchedule && (
                <Link
                  href={url(lang, `animals/${animal.id}/schedule/`)}
                  className={BUTTON}
                >
                  {t.detail.actions.schedule}
                </Link>
              )}
              {canLinkOccasion && (
                <Button
                  type="button"
                  className={BUTTON_QUIET}
                  onClick={() => setLinkOpen(true)}
                >
                  {t.detail.actions.link_occasion}
                </Button>
              )}
              {canCancel && (
                <Button
                  type="button"
                  className={BUTTON_QUIET}
                  onClick={() => {
                    setCancelError("");
                    setCancelChanged(false);
                    setCancelOpen(true);
                  }}
                >
                  {t.detail.actions.cancel}
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Money breakdown (all values from server) */}
      <Card>
        <div className="space-y-s12">
          <h3 className="display text-web-lg text-ink">
            {t.detail.moneyHeading}
          </h3>
          <dl className="grid grid-cols-1 gap-s8 text-web-sm">
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.agreedPrice}</dt>
              <dd className="font-semibold text-ink">
                <PriceTag lang={lang} halalas={animal.agreedPriceHalalas} />
              </dd>
            </div>
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.detail.deposit}</dt>
              <dd className="font-semibold text-ink">
                {animal.depositHalalas > 0 && "-"}
                <PriceTag lang={lang} halalas={animal.depositHalalas} />
              </dd>
            </div>
            {animal.visitFeeCreditHalalas > 0 && (
              <div className="flex justify-between gap-s8">
                <dt className="text-ink-2">{t.detail.visitFeeCredit}</dt>
                <dd className="font-semibold text-success">
                  -<PriceTag lang={lang} halalas={animal.visitFeeCreditHalalas} />
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-s8 border-t border-border pt-s8 font-bold text-ink">
              <dt>{t.detail.remainingBeforeFees}</dt>
              <dd>
                <PriceTag
                  lang={lang}
                  halalas={animal.remainingBeforeFeesHalalas}
                />
              </dd>
            </div>
          </dl>
          <p className="text-web-xs text-ink-2">{t.detail.priceNote}</p>
        </div>
      </Card>

      {/* Linked order */}
      {animal.order && (
        <Card>
          <div className="space-y-s12">
            <h3 className="display text-web-lg text-ink">
              {t.detail.orderHeading}
            </h3>
            <dl className="grid grid-cols-1 gap-s8 text-web-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-2">{t.detail.orderNumber}</dt>
                <dd className="mt-s4 font-semibold text-ink">
                  {animal.order.number}
                </dd>
              </div>
              <div>
                <dt className="text-ink-2">{t.detail.orderDate}</dt>
                <dd className="mt-s4 font-semibold text-ink">
                  {formatDay(lang, animal.order.fulfilmentDate)}
                </dd>
              </div>
            </dl>
            {animal.order.status === "pending_payment" && (
              <p className="text-web-xs text-ink-2">
                {t.detail.orderExpiresHint}
              </p>
            )}
            <div>
              <Link
                href={url(lang, `orders/${animal.order.id}/`)}
                className={BUTTON_QUIET}
              >
                {t.detail.viewOrder}
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Linked occasion */}
      {animal.occasionRequestId && (
        <Card>
          <div className="space-y-s12">
            <h3 className="display text-web-lg text-ink">
              {t.detail.occasionHeading}
            </h3>
            <div>
              <Link
                href={url(lang, `occasions/${animal.occasionRequestId}/`)}
                className={BUTTON_QUIET}
              >
                {t.detail.viewOccasion}
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Cancellation details */}
      {animal.status === "cancelled" && (
        <Card>
          <div className="space-y-s12">
            <h3 className="display text-web-lg text-ink">
              {t.detail.cancellationHeading}
            </h3>
            <dl className="grid grid-cols-1 gap-s10 text-web-sm sm:grid-cols-2">
              {animal.cancelReason && (
                <div>
                  <dt className="text-ink-2">{t.detail.cancelReasonLabel}</dt>
                  <dd className="mt-s4 font-semibold text-ink">
                    {t.cancelReasons[animal.cancelReason]}
                  </dd>
                </div>
              )}
              {animal.cancelNote && (
                <div>
                  <dt className="text-ink-2">{t.detail.cancelNoteLabel}</dt>
                  <dd className="mt-s4 break-words font-semibold text-ink">
                    <bdi>{animal.cancelNote}</bdi>
                  </dd>
                </div>
              )}
              {animal.refundStatus && (
                <div>
                  <dt className="text-ink-2">{t.detail.refundStatusLabel}</dt>
                  <dd className="mt-s4 font-semibold text-ink">
                    {animal.refundStatus === "pending"
                      ? t.detail.refundPending
                      : t.detail.refundRefunded}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </Card>
      )}

      {/* Pay deposit dialog */}
      {payOpen && (
        <Dialog
          label={t.deposit.dialogTitle}
          close={t.deposit.cancel}
          onDismiss={() => {
            if (!payPending && !payRedirecting) setPayOpen(false);
          }}
        >
          <div className="space-y-s16">
            <div className="flex items-center justify-between gap-s8 rounded-control bg-surface px-s12 py-s10 text-web-sm">
              <span className="text-ink-2">{t.deposit.amountLabel}</span>
              <strong className="font-bold text-ink">
                <PriceTag
                  lang={lang}
                  halalas={
                    animal.paymentMethods?.totalHalalas ?? animal.depositHalalas
                  }
                />
              </strong>
            </div>

            <p className="text-web-sm text-ink">{t.deposit.policyNote}</p>

            {depositMethods.length === 0 ? (
              <p role="alert" className="text-web-sm text-danger">
                {t.deposit.noMethods}
              </p>
            ) : (
              <RadioGroup
                label={t.deposit.methodsLabel}
                labelHidden
                hiddenReason="The dialog title names the deposit payment methods"
                disabled={payPending || payRedirecting}
              >
                <div className="grid grid-cols-1 gap-s10">
                  {depositMethods.map((item) => {
                    const detail =
                      item.method === "wallet"
                        ? item.isAvailable
                          ? `${t.deposit.walletBalance}: ${formatMoney(animal.paymentMethods?.walletBalanceHalalas ?? 0, lang)}`
                          : t.deposit.walletInsufficient
                        : undefined;
                    return (
                      <RadioCard
                        key={item.method}
                        name="animal-deposit-method"
                        value={item.method}
                        label={paymentMethodLabel(lang, item.method)}
                        detail={detail}
                        checked={effectivePayMethod === item.method}
                        disabled={
                          !item.isAvailable || payPending || payRedirecting
                        }
                        onChange={() => setPayMethod(item.method)}
                      />
                    );
                  })}
                </div>
              </RadioGroup>
            )}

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
                {t.deposit.cancel}
              </Button>
              <Button
                type="button"
                className={BUTTON}
                disabled={
                  !firstAvailableMethod || payPending || payRedirecting
                }
                onClick={() => void handleConfirmDeposit()}
              >
                {payRedirecting
                  ? t.deposit.redirecting
                  : payPending
                    ? t.deposit.submitting
                    : t.deposit.confirm}
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* Cancel dialog */}
      {cancelOpen && (
        <Dialog
          label={t.cancel.dialogTitle}
          close={t.cancel.keep}
          onDismiss={() => {
            if (!cancelPending) setCancelOpen(false);
          }}
        >
          <div className="space-y-s16">
            {cancelChanged && (
              <p role="alert" className="text-web-sm font-medium text-ink">
                {t.cancel.changed}
              </p>
            )}
            <p className="text-web-sm text-ink">
              {losesDeposit
                ? t.cancel.confirmPaid
                : t.cancel.confirmUnpaid}
            </p>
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
                {t.cancel.keep}
              </Button>
              <Button
                type="button"
                className={BUTTON}
                disabled={cancelPending}
                onClick={() => void handleConfirmCancel()}
              >
                {cancelPending ? t.cancel.submitting : t.cancel.confirm}
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* Link occasion dialog */}
      {linkOpen && (
        <LinkOccasionDialog
          lang={lang}
          animalId={animal.id}
          onLinked={() => setLinkOpen(false)}
          onDismiss={() => setLinkOpen(false)}
        />
      )}
    </div>
  );
}
