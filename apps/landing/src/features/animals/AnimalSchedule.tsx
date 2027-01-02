"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  ErrorState,
  Link,
  PriceTag,
  RadioCard,
  RadioGroup,
  Sheet,
  Skeleton,
  Switch,
  Textarea,
} from "@jazlah/ui";
import { sar as formatMoney } from "@jazlah/ui/format";
import { WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { toastNext } from "@/components/toast";
import { animalsCopy } from "@/content/animals";
import { checkoutCopy } from "@/content/checkout";
import { customer } from "@/content/customer";
import { AddressForm } from "@/features/customer/Addresses";
import { DaySection } from "@/features/checkout/DaySection";
import { FulfilmentSection } from "@/features/checkout/FulfilmentSection";
import { PaymentSection } from "@/features/checkout/PaymentSection";
import {
  attempt,
  dayReason,
  isNotFound,
  isUuid,
  paymentMethodLabel,
  type Address,
  type CheckoutDay,
} from "@/features/checkout/helpers";
import {
  calculateCheckoutTotals,
  type CheckoutPaymentMethod,
} from "@/features/checkout/totals";
import type { Fulfilment, MethodRow } from "@/features/checkout/useCheckout";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { useFeature } from "@/features/settings/useFeatures";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import {
  animalErrorMessage,
  bilingualName,
  defaultCuttingStyleId,
  defaultPackaging,
  type AnimalOptions,
  type AnimalQuote,
  type ProductPackaging,
  type ReservedAnimal,
} from "./helpers";

const EXPIRY_BACKOFF_MS = [3000, 5000, 10000, 15000, 30000] as const;

export function AnimalSchedule({ lang, id }: { lang: Locale; id: string }) {
  return (
    <FeatureGate name="visits" lang={lang}>
      <Guard lang={lang}>
        {() => <AnimalScheduleContent lang={lang} id={id} />}
      </Guard>
    </FeatureGate>
  );
}

function AnimalScheduleContent({ lang, id }: { lang: Locale; id: string }) {
  const t = animalsCopy[lang];
  const ct = checkoutCopy[lang];
  const router = useRouter();
  const request = useBff();
  const queryClient = useQueryClient();
  const walletEnabled = useFeature("wallet") === true;
  const validId = isUuid(id);

  const animalQuery = useQuery<ReservedAnimal>({
    queryKey: ["animals", "detail", id],
    enabled: validId,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/animals/{id}", "get", { id, signal }),
  });

  const animal = animalQuery.data;
  const canSchedule = animal?.status === "deposit_paid";

  // If an existing schedule order is pending_payment, poll after expiresAt so the animal becomes schedulable without refresh.
  const expiryRetriesRef = useRef(0);
  useEffect(() => {
    if (
      animal?.status !== "scheduled" ||
      animal.order?.status !== "pending_payment" ||
      !animal.order.expiresAt
    ) {
      expiryRetriesRef.current = 0;
      return;
    }
    const deadlineMs = Date.parse(animal.order.expiresAt);
    if (Number.isNaN(deadlineMs)) return;

    const now = Date.now();
    if (now < deadlineMs) {
      expiryRetriesRef.current = 0;
      const timer = setTimeout(() => {
        void animalQuery.refetch();
      }, deadlineMs - now + 1000);
      return () => clearTimeout(timer);
    }

    if (expiryRetriesRef.current >= EXPIRY_BACKOFF_MS.length) return;
    const delay = EXPIRY_BACKOFF_MS[expiryRetriesRef.current];
    const timer = setTimeout(() => {
      expiryRetriesRef.current += 1;
      void animalQuery.refetch();
    }, delay);
    return () => clearTimeout(timer);
  }, [animal, animalQuery]);

  const optionsQuery = useQuery<AnimalOptions>({
    queryKey: ["animals", "options", id],
    enabled: validId && canSchedule,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/animals/{id}/options", "get", { id, signal }),
  });

  const addressesQuery = useQuery<{ items: Address[] }>({
    queryKey: ["addresses"],
    enabled: validId && canSchedule,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/addresses", "get", { signal }),
  });

  const options = optionsQuery.data;
  const addresses = useMemo(
    () => addressesQuery.data?.items ?? [],
    [addressesQuery.data],
  );
  const coveredAddresses = useMemo(
    () => addresses.filter((a) => a.isCovered),
    [addresses],
  );

  // User selections
  const [method, setMethod] = useState<Fulfilment | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [cuttingStyleId, setCuttingStyleId] = useState<string | null>(null);
  const [packaging, setPackaging] = useState<ProductPackaging | null>(null);
  const [exclusionIds, setExclusionIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [useWallet, setUseWallet] = useState(false);
  const [selectedPayment, setSelectedPayment] =
    useState<CheckoutPaymentMethod | null>(null);
  const [addAddressOpen, setAddAddressOpen] = useState(false);

  // Initialize defaults once options load
  const initializedOptionsRef = useRef(false);
  useEffect(() => {
    if (!options || initializedOptionsRef.current) return;
    initializedOptionsRef.current = true;
    setCuttingStyleId(defaultCuttingStyleId(options));
    setPackaging(defaultPackaging(options));
    if (options.fulfilmentMethods.length > 0) {
      setMethod(options.fulfilmentMethods[0]);
    }
  }, [options]);

  // Default to the first covered address (preferring default address)
  useEffect(() => {
    if (method !== "delivery" || selectedAddress) return;
    const def =
      coveredAddresses.find((a) => a.isDefault) ?? coveredAddresses[0] ?? null;
    if (def) setSelectedAddress(def.id);
  }, [method, selectedAddress, coveredAddresses]);

  const canFetchDays =
    validId &&
    canSchedule &&
    !!method &&
    (method === "pickup" || !!selectedAddress);

  const daysQuery = useQuery<{ items: CheckoutDay[] }>({
    queryKey: ["animals", "days", id, method, selectedAddress],
    enabled: canFetchDays,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ method: method! });
      if (method === "delivery" && selectedAddress) {
        params.set("deliveryAddressId", selectedAddress);
      }
      return request("/v1/customer/animals/{id}/days", "get", {
        id,
        signal,
        query: params,
      });
    },
  });

  const days = useMemo(() => daysQuery.data?.items ?? [], [daysQuery.data]);

  // Clear selectedDate if it's no longer in the days list
  useEffect(() => {
    if (selectedDate && days.length > 0 && !days.some((d) => d.date === selectedDate)) {
      setSelectedDate(null);
    }
  }, [days, selectedDate]);

  // Quote state with sequence guard to drop late responses
  const [quote, setQuote] = useState<AnimalQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<unknown>(null);
  const [quoteFresh, setQuoteFresh] = useState(false);
  const quoteSeqRef = useRef(0);
  const quoteAbortRef = useRef<AbortController | null>(null);

  const quoteReadyToFetch =
    validId &&
    canSchedule &&
    !!method &&
    (method === "pickup" || !!selectedAddress) &&
    !!selectedDate;

  const fetchQuote = useCallback(async () => {
    if (!quoteReadyToFetch || !method || !selectedDate) {
      setQuote(null);
      setQuoteFresh(false);
      setQuoteError(null);
      return;
    }
    quoteAbortRef.current?.abort();
    const controller = new AbortController();
    quoteAbortRef.current = controller;
    const seq = ++quoteSeqRef.current;

    setQuoteLoading(true);
    setQuoteFresh(false);
    setQuoteError(null);

    try {
      const res = await request("/v1/customer/animals/{id}/quote", "post", {
        id,
        signal: controller.signal,
        body: {
          fulfilment: {
            method,
            ...(method === "delivery" && selectedAddress
              ? { addressId: selectedAddress }
              : {}),
            date: selectedDate,
          },
          cuttingStyleId,
          packaging,
          exclusionItemIds: exclusionIds,
          notes: notes.trim() || null,
        },
      });
      if (seq !== quoteSeqRef.current) return; // Drop late answer
      setQuote(res);
      setQuoteFresh(true);
    } catch (err) {
      if (controller.signal.aborted || seq !== quoteSeqRef.current) return;
      setQuoteError(err);
      setQuote(null);
      setQuoteFresh(false);
    } finally {
      if (seq === quoteSeqRef.current) {
        setQuoteLoading(false);
      }
    }
  }, [
    quoteReadyToFetch,
    method,
    selectedAddress,
    selectedDate,
    cuttingStyleId,
    packaging,
    exclusionIds,
    notes,
    id,
    request,
  ]);

  useEffect(() => {
    void fetchQuote();
    return () => {
      quoteAbortRef.current?.abort();
    };
  }, [fetchQuote]);

  // Payment methods & totals from quote
  const totals = useMemo(() => {
    const dueNow = quote?.totalHalalas ?? 0;
    const walletBal = quote?.paymentMethods.walletBalanceHalalas ?? 0;
    return calculateCheckoutTotals({
      subtotalHalalas: dueNow,
      discountHalalas: 0,
      deliveryFeeHalalas: 0,
      loyaltyEnabled: false,
      usePoints: false,
      walletEnabled,
      walletBalanceHalalas: walletBal,
      useWallet,
      selectedPaymentMethod: selectedPayment,
    });
  }, [quote, walletEnabled, useWallet, selectedPayment]);

  const paymentRows: MethodRow[] = useMemo(() => {
    const items = quote?.paymentMethods.items ?? [];
    const walletBal = quote?.paymentMethods.walletBalanceHalalas ?? 0;
    return items
      .filter((item) => item.method !== "applepay")
      .filter((item) => walletEnabled || item.method !== "wallet")
      .map((item) => {
        const m = item.method as CheckoutPaymentMethod;
        const available =
          m === "wallet"
            ? item.isAvailable && totals.walletCanCoverAll
            : item.isAvailable;
        const reason = !available
          ? item.reason === "INSUFFICIENT_BALANCE"
            ? t.deposit.walletInsufficient
            : t.errors.paymentMethodNotAvailable
          : undefined;
        return {
          method: m,
          label: paymentMethodLabel(lang, m),
          available,
          reason,
          detail:
            m === "wallet"
              ? `${t.deposit.walletBalance}: ${formatMoney(walletBal, lang)}`
              : undefined,
        };
      });
  }, [quote, walletEnabled, totals.walletCanCoverAll, lang, t]);

  const chosenRow = useMemo(() => {
    if (totals.walletCoversAll) {
      return paymentRows.find((r) => r.method === "wallet") ?? null;
    }
    const active = paymentRows.find(
      (r) => r.method === selectedPayment && r.available,
    );
    if (active) return active;
    return paymentRows.find((r) => r.available && r.method !== "wallet") ??
      paymentRows.find((r) => r.available) ??
      null;
  }, [totals.walletCoversAll, paymentRows, selectedPayment]);

  // Schedule submission state
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const submitLockRef = useRef(false);

  useEffect(() => {
    const onPageShow = () => {
      submitLockRef.current = false;
      setSubmitting(false);
      setRedirecting(false);
      void animalQuery.refetch();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [animalQuery]);

  async function handleSchedule() {
    if (
      submitLockRef.current ||
      submitting ||
      redirecting ||
      !quote ||
      !quoteFresh ||
      !quote.isAvailable ||
      !method ||
      !selectedDate
    ) {
      return;
    }
    const finalPaymentMethod: CheckoutPaymentMethod =
      quote.totalHalalas === 0
        ? (chosenRow?.method ?? "mada")
        : (totals.effectivePaymentMethod ?? chosenRow?.method ?? "mada");

    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError("");

    const body = {
      fulfilment: {
        method,
        ...(method === "delivery" && selectedAddress
          ? { addressId: selectedAddress }
          : {}),
        date: selectedDate,
      },
      cuttingStyleId,
      packaging,
      exclusionItemIds: exclusionIds,
      notes: notes.trim() || null,
      paymentMethod: finalPaymentMethod,
      ...(totals.walletAmountHalalas > 0
        ? { walletAmountHalalas: totals.walletAmountHalalas }
        : {}),
      channel: "web" as const,
      locale: lang,
    };

    try {
      const idemp = await attempt("animal-schedule", { id, ...body });
      const res = await request("/v1/customer/animals/{id}/schedule", "post", {
        id,
        body,
        idempotencyKey: idemp.key,
      });
      idemp.complete();
      void queryClient.invalidateQueries({ queryKey: ["animals"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });

      if (res.payment === null) {
        toastNext(t.schedule.zeroSuccessToast);
        router.replace(url(lang, `orders/${res.order.id}/`));
        return;
      }

      const redirectUrl = res.payment.nextAction?.redirectUrl;
      if (redirectUrl) {
        setRedirecting(true);
        window.location.assign(redirectUrl);
        return;
      }

      router.replace(url(lang, `orders/${res.order.id}/`));
    } catch (err) {
      setSubmitError(animalErrorMessage(lang, err));
      void animalQuery.refetch();
      void daysQuery.refetch();
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  if (!validId || isNotFound(animalQuery.error)) {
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

  if (animalQuery.isPending) {
    return (
      <div className="space-y-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (animalQuery.isError && !animal) {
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
            animalQuery.error,
          )}
          action={
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void animalQuery.refetch()}
            >
              {t.list.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (!animal) return null;

  if (!canSchedule) {
    const orderPending =
      animal.status === "scheduled" &&
      animal.order?.status === "pending_payment";
    return (
      <Card>
        <div className="space-y-s16">
          <h2 className="display text-web-xl text-ink">
            {orderPending
              ? t.schedule.orderPaymentPendingTitle
              : t.schedule.notReadyTitle}
          </h2>
          <p className="text-web-sm text-ink-2">
            {orderPending
              ? t.schedule.orderPaymentPendingBody
              : t.schedule.notReadyBody}
          </p>
          <div className="flex flex-wrap gap-s12">
            {orderPending && animal.order && (
              <Link
                href={url(lang, `orders/${animal.order.id}/`)}
                className={BUTTON}
              >
                {t.detail.viewOrder}
              </Link>
            )}
            <Link
              href={url(lang, `animals/${animal.id}/`)}
              className={BUTTON_QUIET}
            >
              {t.nav.backToAnimal}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (optionsQuery.isPending) {
    return (
      <div className="space-y-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (optionsQuery.isError && !options) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.schedule.errorOptionsTitle}
          description={animalErrorMessage(lang, optionsQuery.error)}
          action={
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void optionsQuery.refetch()}
            >
              {t.list.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (!options) return null;

  const isZeroTotal = !!quote && quoteFresh && quote.totalHalalas === 0;
  const canConfirm =
    !!quote &&
    quoteFresh &&
    quote.isAvailable &&
    !quoteLoading &&
    !submitting &&
    !redirecting &&
    (isZeroTotal || !!chosenRow);

  const busy = submitting || redirecting;

  return (
    <div className="space-y-s20">
      <div>
        <Link
          href={url(lang, `animals/${animal.id}/`)}
          className="inline-flex min-h-touch items-center text-web-sm text-primary hover:underline"
        >
          {t.nav.backToAnimal}
        </Link>
      </div>

      {/* Animal banner */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-s12">
          <div>
            <p className="text-web-xs text-ink-2">
              {animal.number} · {bilingualName(animal.vendor, lang)}
            </p>
            <h2 className="display text-web-xl text-ink">
              <bdi>
                {bilingualName(animal.product, lang)} ·{" "}
                {bilingualName(animal.size, lang)}
              </bdi>
            </h2>
          </div>
          <span className="text-web-sm font-semibold text-ink-2">
            {t.detail.tagLabel}: <bdi className="text-ink">{animal.tagNumber}</bdi>
          </span>
        </div>
      </Card>

      {/* Cutting, packaging & exclusions */}
      <Card>
        <div className="space-y-s20">
          <h3 className="display text-web-xl text-ink">
            {t.schedule.optionsHeading}
          </h3>

          {options.cuttingStyles.length > 0 && (
            <div className="space-y-s10">
              <p className="font-semibold text-ink">{t.schedule.cuttingLabel}</p>
              <RadioGroup
                label={t.schedule.cuttingLabel}
                labelHidden
                hiddenReason="The label above names the cutting styles"
                disabled={busy}
              >
                <div className="grid gap-s8 sm:grid-cols-2">
                  {options.cuttingStyles.map((cut) => (
                    <RadioCard
                      key={cut.id}
                      name="animal-cutting"
                      value={cut.id}
                      label={bilingualName(cut, lang)}
                      checked={cuttingStyleId === cut.id}
                      disabled={busy}
                      onChange={() => setCuttingStyleId(cut.id)}
                    />
                  ))}
                </div>
              </RadioGroup>
            </div>
          )}

          {options.packagings.length > 0 && (
            <div className="space-y-s10">
              <p className="font-semibold text-ink">
                {t.schedule.packagingLabel}
              </p>
              <RadioGroup
                label={t.schedule.packagingLabel}
                labelHidden
                hiddenReason="The label above names the packaging choices"
                disabled={busy}
              >
                <div className="grid gap-s8 sm:grid-cols-2">
                  {options.packagings.map((pack) => (
                    <RadioCard
                      key={pack.packaging}
                      name="animal-packaging"
                      value={pack.packaging}
                      label={bilingualName(pack, lang)}
                      detail={
                        pack.priceHalalas > 0
                          ? formatMoney(pack.priceHalalas, lang)
                          : t.schedule.packagingFree
                      }
                      checked={packaging === pack.packaging}
                      disabled={busy}
                      onChange={() => setPackaging(pack.packaging)}
                    />
                  ))}
                </div>
              </RadioGroup>
            </div>
          )}

          {options.exclusionItems.length > 0 && (
            <div className="space-y-s10">
              <p className="font-semibold text-ink">
                {t.schedule.exclusionsLabel}
              </p>
              <div className="grid gap-s8 sm:grid-cols-2">
                {options.exclusionItems.map((ex) => {
                  const checked = exclusionIds.includes(ex.id);
                  return (
                    <Switch
                      key={ex.id}
                      label={bilingualName(ex, lang)}
                      checked={checked}
                      disabled={busy}
                      onChange={(on) => {
                        setExclusionIds((prev) =>
                          on
                            ? prev.includes(ex.id)
                              ? prev
                              : [...prev, ex.id]
                            : prev.filter((x) => x !== ex.id),
                        );
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <Textarea
            label={t.schedule.notesLabel}
            placeholder={t.schedule.notesPlaceholder}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={busy}
          />
        </div>
      </Card>

      {/* Step 1: Fulfilment (reused from checkout) */}
      <FulfilmentSection
        lang={lang}
        offered={options.fulfilmentMethods}
        method={method}
        onMethodChange={(next) => {
          setMethod(next);
          setSelectedDate(null);
        }}
        addresses={addresses}
        coveredCount={coveredAddresses.length}
        addressesPending={addressesQuery.isPending}
        addressesError={addressesQuery.isError}
        onRetryAddresses={() => void addressesQuery.refetch()}
        selectedAddress={selectedAddress}
        onSelectAddress={(addrId) => {
          setSelectedAddress(addrId);
          setSelectedDate(null);
        }}
        onAddAddress={() => setAddAddressOpen(true)}
        pickupPoint={options.pickupPoint}
        disabled={busy}
      />

      {/* Step 2: Slaughter Day (reused from checkout) */}
      <DaySection
        lang={lang}
        method={method}
        selectedAddress={selectedAddress}
        days={days}
        activeDate={selectedDate}
        canPickDays={canFetchDays}
        isPending={daysQuery.isPending && canFetchDays}
        error={daysQuery.error}
        onRetry={() => void daysQuery.refetch()}
        patchBusy={false}
        patchError={null}
        placing={busy}
        onChooseDay={(date) => setSelectedDate(date)}
      />

      {/* Step 3: Payment (reused from checkout; no points, no coupon; hidden when total is 0) */}
      {quote && quoteFresh && quote.isAvailable && !isZeroTotal && (
        <PaymentSection
          lang={lang}
          isPending={quoteLoading}
          error={quoteError}
          onRetry={() => void fetchQuote()}
          rows={paymentRows}
          chosen={chosenRow}
          onSelectPayment={(m) => {
            setSelectedPayment(m);
            if (m === "wallet") setUseWallet(true);
          }}
          walletEnabled={walletEnabled}
          tender={quote.paymentMethods.walletBalanceHalalas}
          useWallet={useWallet}
          onToggleWallet={(on) => setUseWallet(on)}
          loyaltyEnabled={false}
          pointsPending={false}
          pointsError={null}
          onRetryPoints={() => {}}
          pointsData={undefined}
          totals={totals}
          usePoints={false}
          pointsInput=""
          pointsInputError={null}
          onTogglePoints={() => {}}
          onChangePoints={() => {}}
          onBlurPoints={() => {}}
          disabled={busy}
        />
      )}

      {/* Quote summary & confirm */}
      <Card>
        <div className="space-y-s16">
          <h3 className="display text-web-xl text-ink">
            {t.schedule.summaryHeading}
          </h3>

          {!quoteReadyToFetch ? (
            <p className="text-web-sm text-ink-2">{t.schedule.quotePrompt}</p>
          ) : quoteLoading ? (
            <div className="space-y-s8" aria-busy="true">
              <p className="text-web-sm text-ink-2">{t.schedule.quoteLoading}</p>
              <Skeleton />
            </div>
          ) : quoteError ? (
            <div role="alert" className="space-y-s10">
              <p className="text-web-sm text-danger">
                {animalErrorMessage(lang, quoteError)}
              </p>
              <Button
                type="button"
                className={BUTTON_QUIET}
                onClick={() => void fetchQuote()}
              >
                {t.list.retry}
              </Button>
            </div>
          ) : quote ? (
            <>
              {!quote.isAvailable && (
                <p role="alert" className="text-web-sm font-medium text-danger">
                  {t.schedule.dayUnavailablePrefix}
                  {quote.reason ? `: ${dayReason(lang, quote.reason)}` : ""}
                </p>
              )}

              <dl className="grid grid-cols-1 gap-s8 text-web-sm">
                <div className="flex justify-between gap-s8">
                  <dt className="text-ink-2">{t.schedule.agreedPrice}</dt>
                  <dd className="font-semibold text-ink">
                    <PriceTag lang={lang} halalas={quote.agreedPriceHalalas} />
                  </dd>
                </div>
                {quote.packagingHalalas > 0 && (
                  <div className="flex justify-between gap-s8">
                    <dt className="text-ink-2">{t.schedule.packagingFee}</dt>
                    <dd className="font-semibold text-ink">
                      <PriceTag lang={lang} halalas={quote.packagingHalalas} />
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-s8">
                  <dt className="text-ink-2">{t.schedule.deliveryFee}</dt>
                  <dd className="font-semibold text-ink">
                    {quote.deliveryFeeHalalas > 0 ? (
                      <PriceTag lang={lang} halalas={quote.deliveryFeeHalalas} />
                    ) : (
                      t.schedule.free
                    )}
                  </dd>
                </div>
                {quote.depositHalalas > 0 && (
                  <div className="flex justify-between gap-s8">
                    <dt className="text-ink-2">{t.schedule.depositPaid}</dt>
                    <dd className="font-semibold text-success">
                      -<PriceTag lang={lang} halalas={quote.depositHalalas} />
                    </dd>
                  </div>
                )}
                {quote.visitFeeCreditHalalas > 0 && (
                  <div className="flex justify-between gap-s8">
                    <dt className="text-ink-2">{t.schedule.visitFeeCredit}</dt>
                    <dd className="font-semibold text-success">
                      -
                      <PriceTag
                        lang={lang}
                        halalas={quote.visitFeeCreditHalalas}
                      />
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-s8 border-t border-border pt-s8 font-bold text-ink">
                  <dt>{t.schedule.totalDue}</dt>
                  <dd>
                    <PriceTag lang={lang} halalas={quote.totalHalalas} />
                  </dd>
                </div>
              </dl>

              <p className="text-web-xs text-ink-2">
                {t.schedule.vatNote} (
                <PriceTag lang={lang} halalas={quote.vatHalalas} />)
              </p>

              {isZeroTotal && quote.isAvailable && (
                <p
                  role="status"
                  className="rounded-control bg-surface px-s12 py-s10 text-web-sm text-ink"
                >
                  {t.schedule.zeroTotalNote}
                </p>
              )}
            </>
          ) : null}

          {submitError && (
            <p role="alert" className="text-web-sm text-danger">
              {submitError}
            </p>
          )}

          {quote && quoteFresh && quote.isAvailable && (
            <div>
              <Button
                type="button"
                className={BUTTON}
                disabled={!canConfirm}
                onClick={() => void handleSchedule()}
              >
                {redirecting
                  ? t.schedule.redirecting
                  : submitting
                    ? t.schedule.submitting
                    : isZeroTotal
                      ? t.schedule.confirmZeroAction
                      : t.schedule.confirmAction}
              </Button>
            </div>
          )}
        </div>
      </Card>

      {addAddressOpen && (
        <Sheet
          label={ct.fulfilment.add}
          close={customer[lang].cancel}
          onDismiss={() => setAddAddressOpen(false)}
        >
          <AddressForm
            address={null}
            t={customer[lang]}
            inSheet
            close={(saved) => {
              setAddAddressOpen(false);
              if (saved) {
                void queryClient.invalidateQueries({ queryKey: ["addresses"] });
              }
            }}
          />
        </Sheet>
      )}
    </div>
  );
}
