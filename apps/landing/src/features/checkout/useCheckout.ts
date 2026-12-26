"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import { formatNumber, sar as formatMoney } from "@jazlah/ui/format";
import { BffError, useBff } from "@/client";
import { toastNext } from "@/components/toast";
import { checkoutCopy } from "@/content/checkout";
import { adhaCartCarcasses, loadAdhaChoice, saveAdhaChoice, slotHasRoom } from "@/features/adha/helpers";
import { useCart } from "@/features/cart/useCart";
import { deliverTo } from "@/features/customer/deliverTo";
import { useAddresses, useDeliveryChoice } from "@/features/customer/deliveryChoice";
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
import { calculateCheckoutTotals, type PointsRules } from "./totals";

export type PaymentMethod = components["schemas"]["PaymentMethod"];
export type Fulfilment = components["schemas"]["FulfilmentMethod"];
export type PointsSummary = components["schemas"]["PointsResponseDto"];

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
  const autoSavedAdhaRef = useRef(false);
  const chooseDayRef = useRef<(date: string, slotId?: string) => Promise<void>>(
    async () => {},
  );

  const settingsQuery = useClientSettings({ staleTime: 0 });
  const settings = settingsQuery.data;
  const walletEnabled = settings?.features?.wallet === true;
  const loyaltyEnabled = settings?.features?.loyalty === true;

  const addressesQuery = useAddresses();
  const addresses = addressesQuery.data?.items ?? [];
  const covered = addresses.filter((a) => a.isCovered);

  const [pickedMethod, setPickedMethod] = useState<Fulfilment | null>(null);
  // The place chosen here or in the header, then the one this basket was saved with.
  const { value: chosenPlace, choose: chooseAddress } = useDeliveryChoice();
  const selectedAddress =
    deliverTo(
      addresses,
      chosenPlace,
      cart?.fulfilment?.method === "delivery" ? cart.fulfilment.addressId : null,
    )?.id ?? null;
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [pickedSlotId, setPickedSlotId] = useState<string | null>(null);
  const [patchBusy, setPatchBusy] = useState(false);
  const [patchError, setPatchError] = useState<string | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [pickedPayment, setPickedPayment] = useState<PaymentMethod | null>(
    null,
  );
  const [useWalletFlag, setUseWalletFlag] = useState(false);
  const [usePointsFlag, setUsePointsFlag] = useState(false);
  const [pointsInput, setPointsInput] = useState("");
  const [pointsBoundsOverride, setPointsBoundsOverride] = useState<{
    min: number;
    max: number;
  } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const hasCart = !!cart && cart.lines.length > 0;
  const isCookedCart = cart?.orderType === "cooked";
  const isAdhaCart = cart?.orderType === "adha";
  const adhaCarcasses = isAdhaCart && cart ? adhaCartCarcasses(cart.lines) : 0;

  const deliveryDaysQuery = useQuery({
    queryKey: ["checkout-days", "delivery", selectedAddress, pickedMethod],
    queryFn: ({ signal }) =>
      request("/v1/customer/checkout/days", "get", {
        query: new URLSearchParams({
          method: "delivery",
          ...(selectedAddress ? { deliveryAddressId: selectedAddress } : {}),
        }),
        signal,
      }),
    enabled: hasCart && !addressesQuery.isPending,
    retry: false,
  });
  const pickupDaysQuery = useQuery({
    queryKey: ["checkout-days", "pickup", pickedMethod],
    queryFn: ({ signal }) =>
      request("/v1/customer/checkout/days", "get", {
        query: new URLSearchParams({ method: "pickup" }),
        signal,
      }),
    enabled: hasCart && !isCookedCart,
    retry: false,
  });

  const deliveryUnsupported =
    errorCode(deliveryDaysQuery.error) === "FULFILMENT_NOT_SUPPORTED";
  const pickupUnsupported =
    isCookedCart ||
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

  const activeDaysQuery =
    method === "pickup" ? pickupDaysQuery : deliveryDaysQuery;
  const days = activeDaysQuery.data?.items ?? [];

  useEffect(() => {
    setPickedDate(null);
    setPickedSlotId(null);
    setPatchError(null);
  }, [method, selectedAddress]);

  const savedMatches =
    !!cart?.fulfilment &&
    cart.fulfilment.method === method &&
    (method === "pickup" || cart.fulfilment.addressId === selectedAddress);
  const savedDate = savedMatches ? (cart?.fulfilment?.date ?? null) : null;
  const savedSlotId = savedMatches ? (cart?.fulfilment?.slot?.id ?? null) : null;

  const isDaySlotValid = (date: string | null, slotId: string | null) => {
    if (!date) return false;
    const day = days.find((d) => d.date === date);
    if (!day?.isAvailable) return false;
    if (!isAdhaCart) return true;
    if (!slotId) return false;
    const slot = day.slots?.find((s) => s.id === slotId);
    return !!slot && slotHasRoom(slot, adhaCarcasses);
  };

  let activeDate: string | null = null;
  let activeSlotId: string | null = null;
  if (isDaySlotValid(pickedDate, pickedSlotId)) {
    activeDate = pickedDate;
    activeSlotId = isAdhaCart ? pickedSlotId : null;
  } else if (isDaySlotValid(savedDate, savedSlotId)) {
    activeDate = savedDate;
    activeSlotId = isAdhaCart ? savedSlotId : null;
  }

  const activeDay = days.find((d) => d.date === activeDate) ?? null;
  const fulfilmentSynced =
    savedMatches &&
    !!activeDate &&
    savedDate === activeDate &&
    (!isAdhaCart || (!!activeSlotId && savedSlotId === activeSlotId));
  const canPickDays = method === "pickup" || !!selectedAddress;

  // Carry the Adha slot chosen on the product page into checkout once, if still valid and no fulfilment is saved.
  useEffect(() => {
    if (
      !isAdhaCart ||
      !cart ||
      !method ||
      !canPickDays ||
      savedMatches ||
      pickedDate ||
      patchBusy ||
      autoSavedAdhaRef.current ||
      activeDaysQuery.isPending ||
      days.length === 0
    ) {
      return;
    }
    const stored = loadAdhaChoice();
    if (
      !stored ||
      stored.vendorId !== cart.vendor?.id ||
      !cart.lines.some((l) => l.productId === stored.productId)
    ) {
      return;
    }
    const day = days.find((d) => d.date === stored.date);
    const slot = day?.isAvailable ? day.slots?.find((s) => s.id === stored.slotId) : undefined;
    if (!slot || !slotHasRoom(slot, adhaCarcasses)) return;
    autoSavedAdhaRef.current = true;
    void chooseDayRef.current(stored.date, stored.slotId);
  }, [isAdhaCart, cart, method, canPickDays, savedMatches, pickedDate, patchBusy, activeDaysQuery.isPending, days, adhaCarcasses]);

  const cartTotal = cart?.totalHalalas ?? 0;
  // The limits of a refused order hold for that cart only.
  useEffect(() => setPointsBoundsOverride(null), [cartTotal]);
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

  const pointsQuery = useQuery({
    queryKey: ["points"],
    queryFn: ({ signal }) => request("/v1/customer/points", "get", { signal }),
    enabled: hasCart && loyaltyEnabled,
    retry: false,
  });
  const pointsData: PointsSummary | undefined = pointsQuery.data;

  useEffect(() => {
    if (!leftRef.current && !cartLoading && cart && cart.lines.length === 0) {
      leftRef.current = true;
      window.location.replace(url(lang, "cart/"));
    }
  }, [cart, cartLoading, lang]);

  const pointsRules: PointsRules | null =
    loyaltyEnabled && pointsData
      ? {
          balancePoints:
            pointsBoundsOverride !== null
              ? Math.min(pointsData.balancePoints, pointsBoundsOverride.max)
              : pointsData.balancePoints,
          halalasPerPoint: pointsData.halalasPerPoint,
          minimumRedeemPoints:
            pointsBoundsOverride !== null
              ? pointsBoundsOverride.min
              : pointsData.minimumRedeemPoints,
          maxRedeemPercent: pointsData.maxRedeemPercent,
        }
      : null;

  const trimmedPoints = pointsInput.trim();
  const parsedPoints = /^\d+$/.test(trimmedPoints)
    ? Number(trimmedPoints)
    : null;

  const balance = walletEnabled ? (methods?.walletBalanceHalalas ?? 0) : 0;
  const methodsTotal = methods?.totalHalalas ?? cartTotal;

  const totals = calculateCheckoutTotals({
    subtotalHalalas: cart?.subtotalHalalas ?? 0,
    discountHalalas: cart?.discountHalalas ?? 0,
    deliveryFeeHalalas: cart?.deliveryFeeHalalas ?? 0,
    loyaltyEnabled,
    points: pointsRules,
    usePoints: usePointsFlag,
    requestedPoints: parsedPoints,
    walletEnabled,
    walletBalanceHalalas: balance,
    useWallet: useWalletFlag,
    selectedPaymentMethod: pickedPayment,
  });

  const pointsInputError =
    loyaltyEnabled && usePointsFlag && totals.canUsePoints
      ? parsedPoints === null ||
        parsedPoints < totals.minPoints ||
        parsedPoints > totals.maxPoints
        ? t.payment.pointsOutOfRangeInput(
            formatNumber(totals.minPoints),
            formatNumber(totals.maxPoints),
          )
        : null
      : null;

  function togglePoints(on: boolean) {
    setPlaceError(null);
    if (on) {
      setUsePointsFlag(true);
      setPointsInput(String(totals.maxPoints));
    } else {
      setUsePointsFlag(false);
    }
  }

  function changePointsInput(value: string) {
    setPlaceError(null);
    setPointsInput(value);
  }

  function blurPointsInput() {
    if (!usePointsFlag || !totals.canUsePoints) return;
    if (pointsInput.trim() === "") {
      setPointsInput(String(totals.maxPoints));
    }
  }

  function selectPayment(next: PaymentMethod) {
    setPickedPayment(next);
    if (next === "wallet" || totals.walletCanCoverAll) {
      setUseWalletFlag(false);
    }
  }

  function updateWalletContribution(on: boolean) {
    setUseWalletFlag(on);
    if (on && pickedPayment === "wallet") setPickedPayment(null);
  }

  async function chooseDay(date: string, slotId?: string) {
    if (placing || patchBusy || !cart || !method) return;
    const day = days.find((d) => d.date === date);
    if (!day?.isAvailable) return;
    if (isAdhaCart) {
      if (!slotId) return;
      const slot = day.slots?.find((s) => s.id === slotId);
      if (!slot || !slotHasRoom(slot, adhaCarcasses)) return;
    }
    setPickedDate(date);
    setPickedSlotId(slotId ?? null);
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
          ...(isAdhaCart && slotId ? { slotId } : {}),
        },
      });
      queryClient.setQueryData(["cart"], updated);
      if (isAdhaCart && slotId && cart.vendor?.id && cart.lines[0]?.productId) {
        saveAdhaChoice({
          vendorId: cart.vendor.id,
          productId: cart.lines[0].productId,
          date,
          slotId,
        });
      }
    } catch (error) {
      setPickedDate(null);
      setPickedSlotId(null);
      setPatchError(errorText(lang, error, isAdhaCart));
      const code = errorCode(error);
      if (code === "ORDERING_PAUSED") void settingsQuery.refetch();
      if (code === "ADDRESS_NOT_COVERED" || code === "NOT_FOUND") {
        void addressesQuery.refetch();
      }
      if (
        code === "DAY_FULL" ||
        code === "DAY_NOT_AVAILABLE" ||
        code === "FULFILMENT_NOT_SUPPORTED" ||
        code === "FULFILMENT_REQUIRED" ||
        code === "ADHA_SLOT_REQUIRED" ||
        code === "ADHA_CUT_NOT_ALLOWED" ||
        code === "ADHA_COOKING_NOT_ALLOWED"
      ) {
        void activeDaysQuery.refetch();
      }
    } finally {
      setPatchBusy(false);
    }
  }
  chooseDayRef.current = chooseDay;

  async function handleAddressSaved() {
    const before = new Set(addresses.map((a) => a.id));
    try {
      const result = await addressesQuery.refetch();
      const added = result.data?.items.find(
        (a) => a.isCovered && !before.has(a.id),
      );
      if (added) chooseAddress(added.id);
    } catch {
      /* the address panel shows the reload error */
    }
  }

  // Partial wallet switch appears only when wallet is enabled, balance > 0, and balance does not cover totalAfterPoints.
  const tender =
    walletEnabled && balance > 0 && !totals.walletCanCoverAll ? balance : null;
  const useWallet = walletEnabled && useWalletFlag && tender !== null;

  const codItem = methods?.items.find((m) => m.method === "cod");
  const cashToCollect = totals.remainingHalalas;
  const codMaxBlocked =
    !!settings &&
    settings.codMaxOrderHalalas !== null &&
    cashToCollect > settings.codMaxOrderHalalas;
  const codDisabledBySettings = !!settings && !settings.codEnabled;
  // GET /v1/customer/checkout/payment-methods omits COD when pre-points total exceeds codMaxOrderHalalas.
  // PlaceOrderUseCase checks codMaxOrderHalalas on cash collected after points and wallet.
  const codWasOmittedByPrePointsCap =
    !codItem &&
    !!settings &&
    settings.codEnabled &&
    settings.codMaxOrderHalalas !== null &&
    methodsTotal > settings.codMaxOrderHalalas;
  const codAvailable =
    !codDisabledBySettings &&
    !codMaxBlocked &&
    ((!!codItem && codItem.isAvailable) || codWasOmittedByPrePointsCap);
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
    .filter((m) => walletEnabled || m.method !== "wallet")
    .filter((m) => !(useWallet && m.method === "wallet"))
    .map((m) => {
      if (m.method === "wallet") {
        // Re-evaluate wallet availability against totalAfterPointsHalalas.
        const available = totals.walletCanCoverAll;
        return {
          method: m.method,
          label: paymentMethodLabel(lang, m.method),
          available,
          reason: available ? undefined : t.payment.reasonInsufficient,
          badge: available ? undefined : t.payment.unavailableBadge,
        };
      }
      return {
        method: m.method,
        label: paymentMethodLabel(lang, m.method),
        detail: t.payment.geideaDetail,
        available: m.isAvailable,
        reason: m.isAvailable ? undefined : paymentReason(lang, m.reason),
        badge: !m.isAvailable
          ? t.payment.unavailableBadge
          : t.payment.onlineBadge,
      };
    });
  const rows = isAdhaCart ? otherRows : [codRow, ...otherRows];
  const effectiveMethod = totals.walletCoversAll
    ? "wallet"
    : pickedPayment;
  const chosen =
    rows.find((r) => r.method === effectiveMethod && r.available) ?? null;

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
  else if (pointsInputError) missing = pointsInputError;
  else if (!chosen) missing = t.action.missing.choosePayment;

  const ready = missing === null && !placing && !redirecting;

  async function placeOrder() {
    if (leftRef.current || !ready || !cart || !chosen || !method || !activeDate)
      return;
    const pointsToRedeem = loyaltyEnabled ? totals.pointsToRedeem : 0;
    const walletAmount =
      walletEnabled && chosen.method !== "wallet"
        ? totals.walletAmountHalalas
        : 0;

    leftRef.current = true;
    setPlacing(true);
    setPlaceError(null);
    try {
      const body = {
        paymentMethod: chosen.method,
        channel: "web" as const,
        locale: lang,
        ...(walletAmount > 0 ? { walletAmountHalalas: walletAmount } : {}),
        ...(pointsToRedeem > 0 ? { pointsToRedeem } : {}),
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
            cook,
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
            cook?.id ?? null,
            notes,
            quantity,
            unitPriceHalalas,
          ],
        ),
        cart.fulfilment?.method,
        cart.fulfilment?.date,
        cart.fulfilment?.slot?.id ?? null,
        cart.fulfilment?.addressId,
        cart.coupon?.code,
        cart.totalHalalas,
        pointsToRedeem,
        body,
      ]);
      const placed: OrderWithPayment = await request(
        "/v1/customer/orders",
        "post",
        { idempotencyKey: version.key, body },
      );
      version.complete();
      leftRef.current = true;
      saveAdhaChoice(null);
      queryClient.setQueryData(["cart"], EMPTY_CART);
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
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
      const code = errorCode(error);
      let handledMessage: string | null = null;

      if (code === "ORDERING_PAUSED") void settingsQuery.refetch();
      if (code === "FEATURE_DISABLED") {
        void settingsQuery.refetch();
        const feature =
          error instanceof BffError ? error.details?.feature : undefined;
        if (feature === "loyalty") {
          setUsePointsFlag(false);
          setPointsInput("");
        }
        if (feature === "wallet") {
          setUseWalletFlag(false);
          if (pickedPayment === "wallet") setPickedPayment(null);
        }
      }
      if (code === "WALLET_INSUFFICIENT") {
        setUseWalletFlag(false);
        if (pickedPayment === "wallet") setPickedPayment(null);
        void paymentMethodsQuery.refetch();
        void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      }
      if (code === "POINTS_INSUFFICIENT") {
        handledMessage = t.errors.POINTS_INSUFFICIENT;
        setPointsBoundsOverride(null);
        void pointsQuery.refetch().then((fresh) => {
          const data = fresh.data;
          if (!data || !cart) {
            setUsePointsFlag(false);
            setPointsInput("");
            return;
          }
          const updated = calculateCheckoutTotals({
            subtotalHalalas: cart.subtotalHalalas,
            discountHalalas: cart.discountHalalas,
            deliveryFeeHalalas: cart.deliveryFeeHalalas,
            loyaltyEnabled: true,
            points: data,
            usePoints: true,
            walletEnabled,
            walletBalanceHalalas: balance,
            useWallet: useWalletFlag,
            selectedPaymentMethod: pickedPayment,
          });
          if (updated.canUsePoints) {
            setPointsInput(String(updated.maxPoints));
          } else {
            setUsePointsFlag(false);
            setPointsInput("");
          }
        });
      }
      if (code === "POINTS_REDEMPTION_OUT_OF_RANGE") {
        const details = error instanceof BffError ? error.details : undefined;
        const min = details?.minimumPoints;
        const max = details?.maximumPoints;
        if (typeof max === "number") {
          const effectiveMin =
            typeof min === "number" ? min : totals.minPoints;
          if (max === 0 || max < effectiveMin) {
            setUsePointsFlag(false);
            setPointsInput("");
            setPointsBoundsOverride(null);
            handledMessage = t.errors.pointsNoneAllowed;
          } else {
            setPointsBoundsOverride({ min: effectiveMin, max });
            const clamped = Math.min(
              Math.max(totals.pointsToRedeem, effectiveMin),
              max,
            );
            setPointsInput(String(clamped));
            handledMessage = t.errors.pointsOutOfRange(
              formatNumber(effectiveMin),
              formatNumber(max),
            );
          }
        } else {
          handledMessage = t.errors.POINTS_REDEMPTION_OUT_OF_RANGE;
        }
        void pointsQuery.refetch();
      }
      if (code === "PAYMENT_METHOD_NOT_AVAILABLE") {
        setPickedPayment(null);
        void paymentMethodsQuery.refetch();
      }
      if (code === "ADDRESS_NOT_COVERED" || code === "NOT_FOUND") {
        void addressesQuery.refetch();
      }
      let dayStepError = false;
      if (
        code === "DAY_FULL" ||
        code === "DAY_NOT_AVAILABLE" ||
        code === "FULFILMENT_REQUIRED" ||
        code === "ADHA_SLOT_REQUIRED" ||
        code === "ADHA_CUT_NOT_ALLOWED" ||
        code === "ADHA_COOKING_NOT_ALLOWED"
      ) {
        dayStepError = true;
        setPickedDate(null);
        setPickedSlotId(null);
        setPatchError(errorText(lang, error, isAdhaCart));
        void activeDaysQuery.refetch();
        document
          .getElementById("checkout-day-section")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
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
      setPlaceError(dayStepError ? null : (handledMessage ?? errorText(lang, error, isAdhaCart)));
    }
  }

  return {
    cart,
    cartLoading,
    cartError,
    refreshCart,
    settingsQuery,
    walletEnabled,
    loyaltyEnabled,
    addressesQuery,
    addresses,
    covered,
    offered,
    method,
    setPickedMethod,
    selectedAddress,
    chooseAddress,
    activeDaysQuery,
    days,
    activeDate,
    activeSlotId,
    isAdhaCart,
    adhaCarcasses,
    canPickDays,
    patchBusy,
    patchError,
    chooseDay,
    addingAddress,
    setAddingAddress,
    handleAddressSaved,
    paymentMethodsQuery,
    pointsQuery,
    pointsData,
    totals,
    usePointsFlag,
    pointsInput,
    pointsInputError,
    togglePoints,
    changePointsInput,
    blurPointsInput,
    rows,
    chosen,
    selectPayment,
    tender,
    useWallet,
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
