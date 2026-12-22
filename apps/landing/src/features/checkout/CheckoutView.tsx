"use client";

import { toastNext } from "@/components/toast";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import {
  Badge,
  Button,
  Card,
  Link,
  PriceTag,
  RadioCard,
  RadioGroup,
  Skeleton,
  StickyActionBar,
  Switch,
  Sheet,
} from "@jazlah/ui";
import { weight, sar as formatMoney } from "@jazlah/ui/format";
import { StorefrontIcon, TruckIcon, WarningCircleIcon } from "@jazlah/icons";
import { BffError, useBff } from "@/client";
import { checkoutCopy } from "@/content/checkout";
import { customer } from "@/content/customer";
import { products } from "@/content/products";
import { text } from "@/catalog";
import { url, type Locale } from "@/site";
import { useCart } from "@/features/cart/useCart";
import { Guard } from "@/features/customer/session";
import { AddressForm } from "@/features/customer/Addresses";
import { ProductImage } from "@/components/catalog/ProductImage";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import {
  addressLine,
  addressPlace,
  attempt,
  dayReason,
  EMPTY_CART,
  errorText,
  formatDay,
  formatWindow,
  paymentMethodLabel,
  paymentReason,
  type Address,
  type OrderWithPayment,
  type PaymentMethods,
} from "./helpers";

type PaymentMethod = components["schemas"]["PaymentMethod"];
type Fulfilment = components["schemas"]["FulfilmentMethod"];

type MethodRow = {
  method: PaymentMethod;
  label: string;
  detail?: string;
  available: boolean;
  reason?: string;
  badge?: string;
};

function errorCode(error: unknown) {
  return error instanceof BffError ? error.code : null;
}

export function CheckoutView({ lang }: { lang: Locale }) {
  return (
    <div className="wrap py-s24 pb-s112 md:py-s40 md:pb-s40">
      <Guard lang={lang}>{() => <CheckoutFlow lang={lang} />}</Guard>
    </div>
  );
}

function CheckoutFlow({ lang }: { lang: Locale }) {
  const t = checkoutCopy[lang];
  const ct = customer[lang];
  const pt = products[lang];
  const request = useBff();
  const queryClient = useQueryClient();
  const { serverCart, cartLoading, cartError, refreshCart } = useCart();
  const cart = serverCart;
  const leftRef = useRef(false);

  const settingsQuery = useQuery({
    queryKey: ["client-settings"],
    queryFn: ({ signal }) =>
      request("/v1/public/settings/client", "get", { signal }),
    staleTime: 0,
    retry: false,
  });
  const settings = settingsQuery.data;

  const addressesQuery = useQuery({
    queryKey: ["addresses"],
    queryFn: ({ signal }) =>
      request("/v1/customer/addresses", "get", { signal }),
    retry: false,
  });
  const addresses = addressesQuery.data?.items ?? [];
  const covered = addresses.filter((a) => a.isCovered);

  const [pickedMethod, setPickedMethod] = useState<Fulfilment | null>(null);
  const [pickedAddressId, setPickedAddressId] = useState<string | null>(null);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [patchBusy, setPatchBusy] = useState(false);
  const [patchError, setPatchError] = useState<string | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [pickedPayment, setPickedPayment] = useState<string | null>(null);
  const [useWalletFlag, setUseWalletFlag] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const hasCart = !!cart && cart.lines.length > 0;
  const daysBase = { enabled: hasCart };

  const deliveryDaysQuery = useQuery({
    queryKey: ["checkout-days", "delivery", pickedAddressId, pickedMethod],
    queryFn: ({ signal }) =>
      request("/v1/customer/checkout/days", "get", {
        query: new URLSearchParams({ method: "delivery" }),
        signal,
      }),
    ...daysBase,
    retry: false,
  });
  const pickupDaysQuery = useQuery({
    queryKey: ["checkout-days", "pickup", pickedMethod],
    queryFn: ({ signal }) =>
      request("/v1/customer/checkout/days", "get", {
        query: new URLSearchParams({ method: "pickup" }),
        signal,
      }),
    ...daysBase,
    retry: false,
  });

  const deliveryUnsupported =
    errorCode(deliveryDaysQuery.error) === "FULFILMENT_NOT_SUPPORTED";
  const pickupUnsupported =
    errorCode(pickupDaysQuery.error) === "FULFILMENT_NOT_SUPPORTED";
  const offered: Fulfilment[] = [];
  if (!deliveryUnsupported) offered.push("delivery");
  if (!pickupUnsupported) offered.push("pickup");
  const savedMethod = cart?.fulfilment?.method ?? null;
  const method: Fulfilment | null =
    pickedMethod && offered.includes(pickedMethod)
      ? pickedMethod
      : savedMethod && offered.includes(savedMethod)
        ? savedMethod
        : (offered[0] ?? null);

  useEffect(() => {
    if (!addressesQuery.data) return;
    const items = addressesQuery.data.items;
    const coveredItems = items.filter((a) => a.isCovered);
    const saved =
      cart?.fulfilment?.method === "delivery"
        ? cart.fulfilment.addressId
        : null;
    setPickedAddressId((prev) => {
      if (prev && coveredItems.some((a) => a.id === prev)) return prev;
      const savedMatch = coveredItems.find((a) => a.id === saved);
      if (savedMatch) return savedMatch.id;
      return (
        coveredItems.find((a) => a.isDefault)?.id ?? coveredItems[0]?.id ?? null
      );
    });
  }, [
    addressesQuery.data,
    cart?.fulfilment?.method,
    cart?.fulfilment?.addressId,
  ]);

  const selectedAddress =
    pickedAddressId && covered.some((a) => a.id === pickedAddressId)
      ? pickedAddressId
      : null;

  const activeDaysQuery =
    method === "pickup" ? pickupDaysQuery : deliveryDaysQuery;
  const days = activeDaysQuery.data?.items ?? [];

  useEffect(() => {
    setPickedDate(null);
    setPatchError(null);
  }, [method, selectedAddress]);

  const savedMatches =
    !!cart?.fulfilment &&
    cart.fulfilment.method === method &&
    (method === "pickup" || cart.fulfilment.addressId === selectedAddress);
  const savedDate = savedMatches ? (cart?.fulfilment?.date ?? null) : null;
  const availableDates = new Set(
    days.filter((d) => d.isAvailable).map((d) => d.date),
  );
  const activeDate =
    pickedDate && availableDates.has(pickedDate)
      ? pickedDate
      : savedDate && availableDates.has(savedDate)
        ? savedDate
        : null;
  const activeDay = days.find((d) => d.date === activeDate) ?? null;
  const fulfilmentSynced =
    savedMatches && !!activeDate && savedDate === activeDate;
  const canPickDays = method === "pickup" || !!selectedAddress;

  const cartTotal = cart?.totalHalalas ?? 0;
  const paymentMethodsQuery = useQuery({
    queryKey: [
      "payment-methods",
      "cart",
      cartTotal,
      cart?.fulfilment?.method ?? "",
      cart?.fulfilment?.addressId ?? "",
      cart?.fulfilment?.date ?? "",
    ],
    queryFn: ({ signal }) =>
      request("/v1/customer/checkout/payment-methods", "get", { signal }),
    enabled: hasCart,
    retry: false,
  });
  const methods: PaymentMethods | undefined = paymentMethodsQuery.data;

  useEffect(() => {
    if (!leftRef.current && !cartLoading && cart && cart.lines.length === 0) {
      leftRef.current = true;
      window.location.replace(url(lang, "cart/"));
    }
  }, [cart, cartLoading, lang]);

  function updateWalletContribution(on: boolean) {
    setUseWalletFlag(on);
    if (on && pickedPayment === "wallet") setPickedPayment(null);
  }

  async function chooseDay(date: string) {
    if (placing || patchBusy || !cart || !method) return;
    const day = days.find((d) => d.date === date);
    if (!day?.isAvailable) return;
    setPickedDate(date);
    setPatchError(null);
    setPatchBusy(true);
    try {
      const updated = await request("/v1/customer/cart/fulfilment", "patch", {
        body: {
          method,
          date,
          ...(method === "delivery"
            ? { addressId: selectedAddress ?? undefined }
            : {}),
        },
      });
      queryClient.setQueryData(["cart"], updated);
    } catch (error) {
      setPickedDate(null);
      setPatchError(errorText(lang, error));
      const code = errorCode(error);
      if (code === "ORDERING_PAUSED") void settingsQuery.refetch();
      if (code === "ADDRESS_NOT_COVERED" || code === "NOT_FOUND") {
        void addressesQuery.refetch();
      }
      if (
        code === "DAY_FULL" ||
        code === "DAY_NOT_AVAILABLE" ||
        code === "FULFILMENT_NOT_SUPPORTED" ||
        code === "FULFILMENT_REQUIRED"
      ) {
        void activeDaysQuery.refetch();
      }
    } finally {
      setPatchBusy(false);
    }
  }

  async function handleAddressSaved() {
    const before = new Set(addresses.map((a) => a.id));
    try {
      const result = await addressesQuery.refetch();
      const added = result.data?.items.find(
        (a) => a.isCovered && !before.has(a.id),
      );
      if (added) setPickedAddressId(added.id);
    } catch {
      /* the address panel shows the reload error */
    }
  }

  const balance = methods?.walletBalanceHalalas ?? 0;
  const methodsTotal = methods?.totalHalalas ?? cartTotal;
  const tender = balance > 0 && balance < methodsTotal ? balance : null;
  const useWallet = useWalletFlag && tender !== null;

  const codItem = methods?.items.find((m) => m.method === "cod");
  const codMaxBlocked =
    !!settings &&
    settings.codMaxOrderHalalas !== null &&
    cartTotal > settings.codMaxOrderHalalas;
  const codDisabledBySettings = !!settings && !settings.codEnabled;
  const codAvailable =
    !!codItem &&
    codItem.isAvailable &&
    !codMaxBlocked &&
    !codDisabledBySettings;
  const codReason = codDisabledBySettings
    ? t.payment.codDisabled
    : codMaxBlocked && settings?.codMaxOrderHalalas != null
      ? t.payment.codMax(formatMoney(settings.codMaxOrderHalalas, lang))
      : codItem?.reason
        ? paymentReason(lang, codItem.reason)
        : t.payment.codUnavailable;
  const codRow: MethodRow = {
    method: "cod",
    label: t.payment.cod,
    detail: t.payment.codDetail,
    available: codAvailable,
    reason: codAvailable ? undefined : codReason,
    badge: codAvailable ? undefined : t.payment.unavailableBadge,
  };
  const otherRows: MethodRow[] = (methods?.items ?? [])
    .filter((m) => m.method !== "cod")
    .filter((m) => !(useWallet && m.method === "wallet"))
    .map((m) => {
      const online = m.method !== "wallet";
      return {
        method: m.method,
        label: paymentMethodLabel(lang, m.method),
        detail: online ? t.payment.geideaDetail : undefined,
        available: m.isAvailable,
        reason: m.isAvailable ? undefined : paymentReason(lang, m.reason),
        badge: !m.isAvailable
          ? t.payment.unavailableBadge
          : online
            ? t.payment.onlineBadge
            : undefined,
      };
    });
  const rows = [codRow, ...otherRows];
  const chosen =
    rows.find((r) => r.method === pickedPayment && r.available) ?? null;

  const paused = !!settings?.paused.isPaused;
  const pausedMessage =
    (lang === "ar" ? settings?.paused.messageAr : settings?.paused.messageEn) ||
    t.paused.fallback;
  const hasUnavailable = (cart?.issues ?? []).some(
    (i) => i.code === "ITEM_UNAVAILABLE",
  );
  const minShortfall = cart?.minOrderRemainingHalalas ?? 0;

  let missing: string | null = null;
  if (!settings || settingsQuery.error)
    missing = settingsQuery.error
      ? errorText(lang, settingsQuery.error)
      : t.loading;
  else if (paused) missing = pausedMessage;
  else if (!cart) missing = t.loading;
  else if (hasUnavailable) missing = t.action.missing.cartIssue;
  else if (minShortfall > 0)
    missing = t.action.missing.minOrder(formatMoney(minShortfall, lang));
  else if (!method) missing = t.action.missing.noFulfilment;
  else if (method === "delivery" && addressesQuery.isPending)
    missing = t.loading;
  else if (method === "delivery" && !selectedAddress)
    missing = t.action.missing.noAddress;
  else if (!activeDaysQuery.data && activeDaysQuery.isPending)
    missing = t.day.loading;
  else if (patchBusy) missing = t.action.missing.savingDay;
  else if (!activeDate || !activeDay?.isAvailable)
    missing = t.action.missing.noDay;
  else if (!fulfilmentSynced) missing = t.action.missing.noDay;
  else if (paymentMethodsQuery.isPending)
    missing = t.action.missing.paymentLoading;
  else if (paymentMethodsQuery.error) missing = t.action.missing.paymentError;
  else if (cart.issues.some((i) => i.code === "PRICE_CHANGED"))
    missing = t.errors.PRICE_CHANGED;
  else if (!cart.canCheckout) missing = t.action.missing.cartIssue;
  else if (!chosen) missing = t.action.missing.choosePayment;

  const ready = missing === null && !placing && !redirecting;

  async function placeOrder() {
    if (leftRef.current || !ready || !cart || !chosen || !method || !activeDate)
      return;
    const walletAmount =
      chosen.method !== "wallet" && useWallet && tender !== null ? tender : 0;

    leftRef.current = true;
    setPlacing(true);
    setPlaceError(null);
    try {
      const body = {
        paymentMethod: chosen.method,
        channel: "web" as const,
        locale: lang,
        ...(walletAmount > 0 ? { walletAmountHalalas: walletAmount } : {}),
      };
      const version = await attempt("checkout", [
        cart.vendor?.id,
        cart.lines.map(
          ({
            id,
            productId,
            size,
            cutting,
            packaging,
            exclusions,
            notes,
            quantity,
            unitPriceHalalas,
          }) => [
            id,
            productId,
            size.id,
            cutting?.id,
            packaging,
            exclusions.map((e) => e.id),
            notes,
            quantity,
            unitPriceHalalas,
          ],
        ),
        cart.fulfilment?.method,
        cart.fulfilment?.date,
        cart.fulfilment?.addressId,
        cart.coupon?.code,
        cart.totalHalalas,
        body,
      ]);
      const placed: OrderWithPayment = await request(
        "/v1/customer/orders",
        "post",
        { idempotencyKey: version.key, body },
      );
      version.complete();
      leftRef.current = true;
      queryClient.setQueryData(["cart"], EMPTY_CART);
      const redirectUrl = placed.payment?.nextAction?.redirectUrl;
      if (redirectUrl && /^https?:\/\//i.test(redirectUrl)) {
        setRedirecting(true);
        window.location.assign(redirectUrl);
        return;
      }
      if (placed.order.status === "pending_payment") {
        window.location.replace(
          url(lang, "checkout/result/") +
            "?orderId=" +
            encodeURIComponent(placed.order.id),
        );
        return;
      }
      toastNext(checkoutCopy[lang].placed.title);
      window.location.assign(url(lang, `orders/${placed.order.id}/placed/`));
    } catch (error) {
      leftRef.current = false;
      setPlacing(false);
      setPlaceError(errorText(lang, error));
      const code = errorCode(error);
      if (code === "ORDERING_PAUSED") void settingsQuery.refetch();
      if (code === "WALLET_INSUFFICIENT") {
        setUseWalletFlag(false);
        void paymentMethodsQuery.refetch();
      }
      if (code === "PAYMENT_METHOD_NOT_AVAILABLE") {
        setPickedPayment(null);
        void paymentMethodsQuery.refetch();
      }
      if (code === "ADDRESS_NOT_COVERED" || code === "NOT_FOUND") {
        void addressesQuery.refetch();
      }
      if (
        code === "DAY_FULL" ||
        code === "DAY_NOT_AVAILABLE" ||
        code === "FULFILMENT_REQUIRED"
      ) {
        void activeDaysQuery.refetch();
      }
      if (
        code === "CART_EMPTY" ||
        code === "PRICE_CHANGED" ||
        code === "ITEM_UNAVAILABLE" ||
        code === "MIN_ORDER_NOT_MET" ||
        code?.startsWith("COUPON_")
      ) {
        void queryClient.invalidateQueries({ queryKey: ["cart"] });
      }
    }
  }

  if (cartError || settingsQuery.error) {
    return (
      <>
        <CheckoutHeading lang={lang} />
        <Card>
          <div role="alert" className="text-center">
            <WarningCircleIcon
              aria-hidden
              size={40}
              className="mx-auto text-danger"
            />
            <h2 className="display mt-s12 text-web-2xl text-ink">
              {errorText(lang, cartError || settingsQuery.error)}
            </h2>

            <Button
              type="button"
              className={`${BUTTON_QUIET} mt-s16`}
              onClick={() =>
                void (cartError ? refreshCart() : settingsQuery.refetch())
              }
            >
              {checkoutCopy[lang].retry}
            </Button>
          </div>
        </Card>
      </>
    );
  }

  if (cartLoading || !cart) {
    return (
      <>
        <CheckoutHeading lang={lang} />
        <div className="grid gap-s16" aria-busy="true">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      </>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <>
        <CheckoutHeading lang={lang} />
        <Skeleton />
      </>
    );
  }

  const vendorName = text(cart.vendor?.name, lang);
  const pickupPoint =
    cart.fulfilment?.method === "pickup" ? cart.fulfilment.pickupPoint : null;
  const showDesktopMissing = missing && !placing && !redirecting;
  const stickyStatus = placing
    ? t.action.placing
    : redirecting
      ? t.action.redirecting
      : missing;

  return (
    <>
      <CheckoutHeading lang={lang} vendorName={vendorName} />
      <div className="grid items-start gap-s20 lg:grid-cols-detail">
        <div className="grid gap-s16">
          {paused && (
            <div
              role="alert"
              className="flex items-start gap-s12 rounded-card border-s-4 border-primary bg-surface-muted p-s16 text-ink"
            >
              <WarningCircleIcon
                aria-hidden
                size={24}
                className="mt-s4 shrink-0"
              />
              <div>
                <h2 className="display text-web-xl">{t.paused.title}</h2>
                <p className="mt-s4 text-web-sm">{pausedMessage}</p>
              </div>
            </div>
          )}

          <Card>
            <h2 className="display text-web-2xl text-ink">
              <span aria-hidden="true" className="me-s8 text-primary">1.</span>
              {t.fulfilment.title}
            </h2>
            {offered.length === 0 ? (
              <p role="alert" className="mt-s12 text-web-sm text-danger">
                {t.fulfilment.addressUnavailable}
              </p>
            ) : (
              <div className="mt-s12">
                <RadioGroup
                  label={t.fulfilment.legend}
                  labelHidden
                  hiddenReason="The section heading names the fulfilment group"
                  disabled={placing || patchBusy}
                >
                  <div
                    className={
                      offered.length > 1
                        ? "grid gap-s8 sm:grid-cols-2"
                        : "grid gap-s8"
                    }
                  >
                    {offered.map((m) => (
                      <RadioCard
                        key={m}
                        name="checkout-method"
                        value={m}
                        label={
                          m === "delivery"
                            ? t.fulfilment.delivery
                            : t.fulfilment.pickup
                        }
                        detail={
                          m === "delivery"
                            ? t.fulfilment.deliveryDetail
                            : t.fulfilment.pickupDetail
                        }
                        checked={method === m}
                        disabled={placing || patchBusy}
                        onChange={() => setPickedMethod(m)}
                        trailing={
                          m === "delivery" ? (
                            <TruckIcon aria-hidden size={20} />
                          ) : (
                            <StorefrontIcon aria-hidden size={20} />
                          )
                        }
                      />
                    ))}
                  </div>
                </RadioGroup>
              </div>
            )}

            {method === "delivery" && offered.length > 0 && (
              <div className="mt-s20 border-t border-border pt-s16">
                <div className="flex flex-wrap items-center justify-between gap-s8">
                  <h3 className="font-bold text-ink">
                    {t.fulfilment.addressTitle}
                  </h3>
                  <Button
                    type="button"
                    className={`${BUTTON_QUIET} px-s16 py-s8 text-web-sm`}
                    onClick={() => setAddingAddress(true)}
                  >
                    {t.fulfilment.add}
                  </Button>
                </div>
                {addressesQuery.isPending ? (
                  <div className="mt-s12 grid gap-s8" aria-busy="true">
                    <Skeleton />
                    <Skeleton />
                  </div>
                ) : addressesQuery.error ? (
                  <div
                    role="alert"
                    className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-danger"
                  >
                    <p className="font-medium">
                      {t.fulfilment.addressErrorTitle}
                    </p>
                    <p className="mt-s4 text-web-sm">
                      {t.fulfilment.addressErrorBody}
                    </p>
                    <Button
                      type="button"
                      className={`${BUTTON_QUIET} mt-s8 px-s16 py-s8 text-web-sm`}
                      onClick={() => void addressesQuery.refetch()}
                    >
                      {t.retry}
                    </Button>
                  </div>
                ) : addresses.length === 0 ? (
                  <div
                    role="status"
                    className="mt-s12 rounded-card bg-surface-muted p-s16 text-center"
                  >
                    <StorefrontIcon
                      aria-hidden
                      size={32}
                      className="mx-auto text-ink"
                    />
                    <p className="mt-s8 font-medium text-ink">
                      {t.fulfilment.emptyTitle}
                    </p>
                    <p className="mt-s4 text-web-sm text-ink-2">
                      {t.fulfilment.emptyBody}
                    </p>
                  </div>
                ) : (
                  <>
                    {covered.length === 0 && (
                      <p
                        role="alert"
                        className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-web-sm text-danger"
                      >
                        {t.fulfilment.noCoveredTitle}.{" "}
                        {t.fulfilment.noCoveredBody}
                      </p>
                    )}
                    <div className="mt-s12">
                      <RadioGroup
                        label={t.fulfilment.addressLegend}
                        labelHidden
                        hiddenReason="The address heading names the group"
                        disabled={placing || patchBusy}
                      >
                        <div className="grid gap-s8">
                          {addresses.map((a) => (
                            <AddressOption
                              key={a.id}
                              address={a}
                              lang={lang}
                              checked={selectedAddress === a.id}
                              disabled={placing || patchBusy || !a.isCovered}
                              onChoose={() => setPickedAddressId(a.id)}
                            />
                          ))}
                        </div>
                      </RadioGroup>
                    </div>
                  </>
                )}
              </div>
            )}

            {method === "pickup" && offered.length > 0 && (
              <div className="mt-s20 border-t border-border pt-s16">
                <h3 className="font-bold text-ink">
                  {t.fulfilment.pickupTitle}
                </h3>
                {pickupPoint ? (
                  <div className="mt-s8 grid gap-s4 text-web-sm">
                    <p className="font-medium text-ink">
                      {text(pickupPoint.name, lang)}
                    </p>
                    {pickupPoint.address && (
                      <p className="text-ink-2">
                        {text(pickupPoint.address, lang)}
                      </p>
                    )}
                    {pickupPoint.phone && (
                      <p className="text-ink-2" dir="ltr">
                        {pickupPoint.phone}
                      </p>
                    )}
                    {pickupPoint.hours && (
                      <p className="text-ink-2">
                        {formatWindow(lang, pickupPoint.hours)}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-s8 text-web-sm text-ink-2">
                    {t.fulfilment.pickupHint}
                  </p>
                )}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="display text-web-2xl text-ink">
              <span aria-hidden="true" className="me-s8 text-primary">2.</span>
              {method === "pickup" ? t.day.pickupTitle : t.day.deliveryTitle}
            </h2>
            {method === "delivery" && !selectedAddress && (
              <p className="mt-s8 text-web-sm text-ink-2">
                {t.day.chooseAddressFirst}
              </p>
            )}
            {activeDaysQuery.isPending && !activeDaysQuery.error ? (
              <div className="mt-s12 grid gap-s8" aria-busy="true">
                <Skeleton />
                <Skeleton />
                <Skeleton />
              </div>
            ) : activeDaysQuery.error ? (
              <div
                role="alert"
                className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-danger"
              >
                {errorCode(activeDaysQuery.error) === "ORDERING_PAUSED" ? (
                  <p className="text-web-sm">{t.day.paused}</p>
                ) : errorCode(activeDaysQuery.error) ===
                  "FULFILMENT_NOT_SUPPORTED" ? (
                  <p className="text-web-sm">
                    {t.errors.FULFILMENT_NOT_SUPPORTED}
                  </p>
                ) : (
                  <>
                    <p className="font-medium">{t.day.errorTitle}</p>
                    <p className="mt-s4 text-web-sm">
                      {errorText(lang, activeDaysQuery.error)}
                    </p>
                    <Button
                      type="button"
                      className={`${BUTTON_QUIET} mt-s8 px-s16 py-s8 text-web-sm`}
                      onClick={() => void activeDaysQuery.refetch()}
                    >
                      {t.retry}
                    </Button>
                  </>
                )}
              </div>
            ) : days.length === 0 ? (
              <p className="mt-s12 text-web-sm text-ink-2">{t.day.empty}</p>
            ) : (
              <div className="mt-s12">
                <RadioGroup
                  label={t.day.legend}
                  labelHidden
                  hiddenReason="The day heading names the group"
                  disabled={placing || patchBusy || !canPickDays}
                  loading={patchBusy}
                >
                  <div className="grid gap-s8">
                    {days.map((d) => (
                      <RadioCard
                        key={d.date}
                        name="checkout-day"
                        value={d.date}
                        label={formatDay(lang, d.date)}
                        detail={
                          d.window ? formatWindow(lang, d.window) : undefined
                        }
                        hint={
                          !d.isAvailable ? dayReason(lang, d.reason) : undefined
                        }
                        checked={activeDate === d.date}
                        disabled={!d.isAvailable || patchBusy || !canPickDays}
                        onChange={() => void chooseDay(d.date)}
                        trailing={
                          !d.isAvailable ? (
                            <Badge>{t.payment.unavailableBadge}</Badge>
                          ) : activeDate === d.date ? (
                            <Badge>{t.day.selected}</Badge>
                          ) : undefined
                        }
                      />
                    ))}
                  </div>
                </RadioGroup>
                {patchBusy && (
                  <p role="status" className="mt-s8 text-web-sm text-ink-2">
                    {t.day.saving}
                  </p>
                )}
                {patchError && (
                  <p role="alert" className="mt-s8 text-web-sm text-danger">
                    {patchError}
                  </p>
                )}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="display text-web-2xl text-ink">
              <span aria-hidden="true" className="me-s8 text-primary">3.</span>
              {t.payment.title}
            </h2>
            {paymentMethodsQuery.isPending && !paymentMethodsQuery.error ? (
              <div className="mt-s12 grid gap-s8" aria-busy="true">
                <Skeleton />
                <Skeleton />
              </div>
            ) : paymentMethodsQuery.error ? (
              <div
                role="alert"
                className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-danger"
              >
                <p className="font-medium">{t.payment.errorTitle}</p>
                <p className="mt-s4 text-web-sm">
                  {errorText(lang, paymentMethodsQuery.error)}
                </p>
                <Button
                  type="button"
                  className={`${BUTTON_QUIET} mt-s8 px-s16 py-s8 text-web-sm`}
                  onClick={() => void paymentMethodsQuery.refetch()}
                >
                  {t.retry}
                </Button>
              </div>
            ) : rows.length === 0 ? (
              <p className="mt-s12 text-web-sm text-ink-2">{t.payment.empty}</p>
            ) : (
              <div className="mt-s12">
                <RadioGroup
                  label={t.payment.legend}
                  labelHidden
                  hiddenReason="The payment heading names the group"
                  disabled={placing || redirecting}
                >
                  <div className="grid gap-s8">
                    {rows.map((r) => (
                      <RadioCard
                        key={r.method}
                        name="checkout-payment"
                        value={r.method}
                        label={r.label}
                        detail={r.detail}
                        hint={r.reason}
                        checked={chosen?.method === r.method}
                        disabled={!r.available || placing || redirecting}
                        onChange={() => setPickedPayment(r.method)}
                        trailing={
                          r.badge ? <Badge>{r.badge}</Badge> : undefined
                        }
                      />
                    ))}
                  </div>
                </RadioGroup>
                {tender !== null && (
                  <div className="mt-s12 rounded-card bg-surface-muted p-s12">
                    <Switch
                      label={t.payment.useWallet(formatMoney(tender, lang))}
                      hint={t.payment.walletHint}
                      checked={useWallet}
                      disabled={placing || redirecting}
                      onChange={(e) =>
                        updateWalletContribution(e.target.checked)
                      }
                    />
                    {useWallet && (
                      <p
                        role="status"
                        className="mt-s8 text-web-sm font-medium text-ink"
                      >
                        {t.payment.walletRemaining(
                          formatMoney(methodsTotal - tender, lang),
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        <div className="grid gap-s16 lg:sticky lg:top-s112">
          <Card>
            <h2 className="display text-web-2xl text-ink">
              <span aria-hidden="true" className="me-s8 text-primary">4.</span>
              {t.review.title}
            </h2>
            <ul className="mt-s12 grid gap-s12 border-b border-border pb-s16">
              {cart.lines.map((line) => {
                const name = text(line.name, lang);
                const sizeText = [
                  text(line.size.tag, lang),
                  line.size.approxWeightGrams
                    ? weight(line.size.approxWeightGrams, pt)
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ");
                const cutText = line.cutting
                  ? text(line.cutting.name, lang)
                  : null;
                const packText = line.packaging
                  ? pt.packaging[line.packaging]
                  : null;
                const exclusions = line.exclusions
                  .map((e) => text(e.name, lang))
                  .join(lang === "ar" ? "، " : ", ");
                return (
                  <li key={line.id} className="flex gap-s12">
                    <div className="h-s64 w-s64 shrink-0 overflow-hidden rounded-control bg-surface-muted">
                      <ProductImage src={line.imageUrl} alt={name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-s8">
                        <p className="font-medium text-ink">
                          {name}{" "}
                          <span className="text-web-sm text-ink-2">
                            × {line.quantity}
                          </span>
                        </p>
                        <p className="shrink-0 text-web-sm font-medium text-ink">
                          <PriceTag halalas={line.totalHalalas} lang={lang} />
                        </p>
                      </div>
                      {(sizeText || cutText || packText) && (
                        <p className="mt-s4 text-web-xs text-ink-2">
                          {[sizeText, cutText, packText]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      {exclusions && (
                        <p className="mt-s4 text-web-xs text-ink-2">
                          {t.review.without}: {exclusions}
                        </p>
                      )}
                      {line.notes && (
                        <p className="mt-s4 text-web-xs text-ink-2">
                          {t.review.note}: {line.notes}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-s16 grid gap-s8 text-web-sm">
              <div className="flex items-center justify-between gap-s12">
                <dt className="text-ink-2">{t.review.subtotal}</dt>
                <dd
                  className="font-medium text-ink"
                  data-testid="checkout-subtotal"
                >
                  <PriceTag halalas={cart.subtotalHalalas} lang={lang} />
                </dd>
              </div>
              {cart.discountHalalas > 0 && (
                <div className="flex items-center justify-between gap-s12 text-ink">
                  <dt className="flex items-center gap-s8">
                    {t.review.discount}
                    {cart.coupon && <Badge>{cart.coupon.code}</Badge>}
                  </dt>
                  <dd className="font-medium">
                    − <PriceTag halalas={cart.discountHalalas} lang={lang} />
                  </dd>
                </div>
              )}
              {cart.deliveryFeeHalalas > 0 && (
                <div className="flex items-center justify-between gap-s12">
                  <dt className="text-ink-2">{t.review.deliveryFee}</dt>
                  <dd
                    className="font-medium text-ink"
                    data-testid="checkout-delivery-fee"
                  >
                    <PriceTag halalas={cart.deliveryFeeHalalas} lang={lang} />
                  </dd>
                </div>
              )}
              {useWallet && tender !== null && (
                <>
                  <div className="flex items-center justify-between gap-s12">
                    <dt className="text-ink-2">{t.review.walletLine}</dt>
                    <dd className="font-medium text-ink">
                      − {formatMoney(tender, lang)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-s12">
                    <dt className="text-ink-2">{t.review.remainingLine}</dt>
                    <dd className="font-medium text-ink">
                      {formatMoney(methodsTotal - tender, lang)}
                    </dd>
                  </div>
                </>
              )}
              <div className="flex items-baseline justify-between gap-s12 border-t border-border pt-s12">
                <dt className="font-bold text-ink">{t.review.total}</dt>
                <dd
                  className="display text-web-2xl text-ink"
                  data-testid="checkout-total"
                >
                  <PriceTag halalas={cart.totalHalalas} lang={lang} />
                </dd>
              </div>
            </dl>
            <p className="mt-s8 text-web-xs text-ink-2">
              {t.review.vatNote(formatMoney(cart.vatHalalas, lang))}
            </p>
            {minShortfall > 0 && (
              <p
                role="status"
                className="mt-s12 rounded-control bg-surface-muted p-s12 text-web-sm font-medium text-ink"
              >
                {t.review.minShortfall(formatMoney(minShortfall, lang))}
              </p>
            )}
            {hasUnavailable && (
              <p
                role="alert"
                className="mt-s12 text-web-sm font-medium text-danger"
              >
                {t.review.unavailable}
              </p>
            )}
            {placeError && (
              <p
                role="alert"
                className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-web-sm text-danger"
              >
                {placeError}
              </p>
            )}
            <div className="mt-s20 hidden md:block">
              {showDesktopMissing && (
                <p
                  id="checkout-missing-desktop"
                  className="mb-s8 text-web-sm font-medium text-danger"
                >
                  {missing}
                </p>
              )}
              <Button
                type="button"
                loading={placing || redirecting}
                disabled={!ready}
                aria-describedby={
                  showDesktopMissing ? "checkout-missing-desktop" : undefined
                }
                className={`${BUTTON} w-full py-s12 text-center text-web-lg`}
                onClick={() => void placeOrder()}
              >
                {redirecting ? t.action.redirecting : t.action.place}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <div data-sticky-bar className="fixed inset-x-0 bottom-0 z-20 md:hidden">
        <StickyActionBar>
          <div className="flex items-center justify-between gap-s12">
            <div className="min-w-0">
              <p className="text-web-xs text-ink-2">{t.action.total}</p>
              <p
                className="display text-web-xl text-ink"
                data-testid="checkout-sticky-total"
              >
                <PriceTag halalas={cart.totalHalalas} lang={lang} />
              </p>
              {stickyStatus && (
                <p
                  id="checkout-missing-mobile"
                  className={
                    placing || redirecting
                      ? "text-web-xs text-ink-2"
                      : "text-web-xs font-medium text-danger"
                  }
                >
                  {stickyStatus}
                </p>
              )}
            </div>
            <Button
              type="button"
              loading={placing || redirecting}
              disabled={!ready}
              aria-describedby={
                stickyStatus ? "checkout-missing-mobile" : undefined
              }
              className={`${BUTTON} shrink-0 px-s20 py-s10`}
              onClick={() => void placeOrder()}
            >
              {redirecting ? t.action.redirecting : t.action.place}
            </Button>
          </div>
        </StickyActionBar>
      </div>

      {addingAddress && (
        <Sheet
          label={t.fulfilment.add}
          close={ct.cancel}
          onDismiss={() => setAddingAddress(false)}
        >
          <AddressForm
            address={null}
            t={ct}
            inSheet
            close={(saved) => {
              setAddingAddress(false);
              if (saved) void handleAddressSaved();
            }}
          />
        </Sheet>
      )}
    </>
  );
}

function CheckoutHeading({
  lang,
  vendorName,
}: {
  lang: Locale;
  vendorName?: string;
}) {
  const t = checkoutCopy[lang];
  return (
    <div className="mb-s24 flex flex-wrap items-end justify-between gap-s12">
      <div>
        <h1 className="display text-web-4xl text-ink">{t.title}</h1>
        <p className="mt-s8 text-ink-2">{t.subtitle}</p>
        {vendorName && (
          <p className="mt-s4 text-web-sm font-medium text-ink-2">
            {t.vendor(vendorName)}
          </p>
        )}
      </div>
      <Link href={url(lang, "cart/")} className={BUTTON_QUIET}>
        {t.backToCart}
      </Link>
    </div>
  );
}

function AddressOption({
  address,
  lang,
  checked,
  disabled,
  onChoose,
}: {
  address: Address;
  lang: Locale;
  checked: boolean;
  disabled: boolean;
  onChoose: () => void;
}) {
  const t = checkoutCopy[lang];
  const line = addressLine(address, lang);
  return (
    <RadioCard
      name="checkout-address"
      value={address.id}
      label={address.label}
      detail={line || addressPlace(address, lang)}
      error={!address.isCovered ? t.fulfilment.outsideReason : undefined}
      checked={checked}
      disabled={disabled}
      onChange={onChoose}
      trailing={
        !address.isCovered ? (
          <Badge>{t.fulfilment.outside}</Badge>
        ) : address.isDefault ? (
          <Badge>{t.fulfilment.default}</Badge>
        ) : undefined
      }
    />
  );
}
