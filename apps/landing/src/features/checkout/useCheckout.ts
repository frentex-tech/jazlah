"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import { sar as formatMoney } from "@jazlah/ui/format";
import { BffError, useBff } from "@/client";
import { toastNext } from "@/components/toast";
import { checkoutCopy } from "@/content/checkout";
import { useCart } from "@/features/cart/useCart";
import { useClientSettings } from "@/features/settings/useFeatures";
import { url, type Locale } from "@/site";
import {
  attempt,
  EMPTY_CART,
  errorText,
  paymentMethodLabel,
  paymentReason,
  type OrderWithPayment,
  type PaymentMethods,
} from "./helpers";

export type PaymentMethod = components["schemas"]["PaymentMethod"];
export type Fulfilment = components["schemas"]["FulfilmentMethod"];

export type MethodRow = {
  method: PaymentMethod;
  label: string;
  detail?: string;
  available: boolean;
  reason?: string;
  badge?: string;
};

export function errorCode(error: unknown) {
  return error instanceof BffError ? error.code : null;
}

export function useCheckout(lang: Locale) {
  const t = checkoutCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();
  const { serverCart, cartLoading, cartError, refreshCart } = useCart();
  const cart = serverCart;
  const leftRef = useRef(false);

  const settingsQuery = useClientSettings({ staleTime: 0 });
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

  return {
    cart,
    cartLoading,
    cartError,
    refreshCart,
    settingsQuery,
    addressesQuery,
    addresses,
    covered,
    offered,
    method,
    setPickedMethod,
    selectedAddress,
    setPickedAddressId,
    activeDaysQuery,
    days,
    activeDate,
    canPickDays,
    patchBusy,
    patchError,
    chooseDay,
    addingAddress,
    setAddingAddress,
    handleAddressSaved,
    paymentMethodsQuery,
    rows,
    chosen,
    setPickedPayment,
    tender,
    useWallet,
    methodsTotal,
    updateWalletContribution,
    paused,
    pausedMessage,
    hasUnavailable,
    minShortfall,
    missing,
    ready,
    placing,
    redirecting,
    placeError,
    placeOrder,
  };
}
