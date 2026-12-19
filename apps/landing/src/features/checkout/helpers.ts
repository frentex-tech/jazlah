import type { components } from "@jazlah/api-client";
import { BffError } from "@/client";
import { checkoutCopy } from "@/content/checkout";
import type { Locale } from "@/site";

type Schema = components["schemas"];
export type Cart = Schema["CartResponseDto"];
export type Address = Schema["CustomerAddressResponseDto"];
export type CheckoutDay = Schema["CheckoutDayResponseDto"];
export type PaymentMethods = Schema["PaymentMethodListResponseDto"];
export type PaymentOption = Schema["PaymentMethodOptionResponseDto"];
export type Order = Schema["OrderResponseDto"];
export type OrderWithPayment = Schema["OrderWithPaymentResponseDto"];
export type ClientSettings = Schema["ClientSettingsResponseDto"];
export type TimeWindow = Schema["TimeWindowDto"];

export const EMPTY_CART: Cart = {
  vendor: null,
  lines: [],
  coupon: null,
  fulfilment: null,
  subtotalHalalas: 0,
  discountHalalas: 0,
  deliveryFeeHalalas: 0,
  totalHalalas: 0,
  vatHalalas: 0,
  minOrderHalalas: 0,
  minOrderRemainingHalalas: 0,
  issues: [],
  canCheckout: false,
};

const PLACEMENT_PREFIX = "jazla:web:checkout:key:";
const PAYMENT_PREFIX = "jazla:web:payment:key:";

function session(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function newIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** One key per distinct checkout attempt: cart contents, saved fulfilment and the chosen tender. */
export function cartVersion(cart: Cart, method: string, walletAmount: number) {
  const lines = cart.lines
    .map(
      (l) =>
        `${l.id}:${l.productId}:${l.size.id}:${l.quantity}:${l.unitPriceHalalas}:${l.totalHalalas}`,
    )
    .join(",");
  const f = cart.fulfilment;
  return [
    cart.vendor?.id ?? "",
    lines,
    f ? `${f.method}:${f.addressId ?? ""}:${f.date}` : "",
    cart.subtotalHalalas,
    cart.discountHalalas,
    cart.deliveryFeeHalalas,
    cart.totalHalalas,
    cart.coupon?.code ?? "",
    method,
    walletAmount,
  ].join("|");
}

export function placementKey(version: string) {
  const store = session();
  const name = PLACEMENT_PREFIX + version;
  const existing = store?.getItem(name);
  if (existing) return existing;
  const key = newIdempotencyKey();
  store?.setItem(name, key);
  return key;
}

export function clearPlacementKey(version: string) {
  session()?.removeItem(PLACEMENT_PREFIX + version);
}

export function paymentKey(orderId: string, method: string) {
  const store = session();
  const name = `${PAYMENT_PREFIX}${orderId}:${method}`;
  const existing = store?.getItem(name);
  if (existing) return existing;
  const key = newIdempotencyKey();
  store?.setItem(name, key);
  return key;
}

export function clearPaymentKey(orderId: string, method: string) {
  session()?.removeItem(`${PAYMENT_PREFIX}${orderId}:${method}`);
}

export function clearOrderLocalState(orderId?: string) {
  const store = session();
  if (!store) return;
  const remove: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const name = store.key(i);
    if (!name) continue;
    if (name.startsWith(PLACEMENT_PREFIX)) remove.push(name);
    if (orderId && name.startsWith(`${PAYMENT_PREFIX}${orderId}:`))
      remove.push(name);
  }
  remove.forEach((name) => store.removeItem(name));
}

function calendarDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDay(lang: Locale, date: string) {
  const d = calendarDate(date);
  if (!d) return date;
  const locale = lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(d);
}

function clock(time: string, period: boolean, lang: Locale) {
  const [h, m] = time.split(":");
  const hour = Number(h);
  if (!Number.isFinite(hour)) return time;
  const value = `${hour % 12 === 0 ? 12 : hour % 12}:${(m ?? "00").padStart(2, "0")}`;
  if (!period) return value;
  const suffix =
    hour >= 12 ? checkoutCopy[lang].clock.pm : checkoutCopy[lang].clock.am;
  return `${value} ${suffix}`;
}

export function formatWindow(lang: Locale, window: TimeWindow) {
  const startHour = Number(window.start.split(":")[0]);
  const endHour = Number(window.end.split(":")[0]);
  const startPeriod = startHour >= 12 !== endHour >= 12;
  return `${clock(window.start, startPeriod, lang)} – ${clock(window.end, true, lang)}`;
}

export function joinPlace(lang: Locale, parts: (string | null | undefined)[]) {
  return parts
    .map((p) => p?.trim())
    .filter((p): p is string => !!p)
    .join(lang === "ar" ? "، " : ", ");
}

export function addressPlace(a: Address, lang: Locale) {
  const place = joinPlace(lang, [a.district, a.city]);
  return place || a.label;
}

export function addressLine(a: Address, lang: Locale) {
  return joinPlace(lang, [a.district, a.city, a.street, a.building]);
}

export function orderAddressLine(
  a: NonNullable<Order["address"]>,
  lang: Locale,
) {
  return joinPlace(lang, [
    a.district,
    a.city,
    a.street,
    a.building,
    a.shortNationalAddress,
  ]);
}

export function paymentMethodLabel(
  lang: Locale,
  method: string,
  cardLast4?: string | null,
) {
  const t = checkoutCopy[lang].payment;
  const name =
    method === "mada"
      ? t.mada
      : method === "card"
        ? t.card
        : method === "applepay"
          ? t.applepay
          : method === "cod"
            ? t.cod
            : method === "wallet"
              ? t.wallet
              : method;
  return cardLast4 ? `${name} · ${t.endingIn(cardLast4)}` : name;
}

export function paymentReason(lang: Locale, reason?: string | null) {
  if (reason === "INSUFFICIENT_BALANCE")
    return checkoutCopy[lang].payment.reasonInsufficient;
  return checkoutCopy[lang].payment.reasonUnavailable;
}

export function dayReason(lang: Locale, reason: string | null) {
  const reasons = checkoutCopy[lang].day.reasons as Record<string, string>;
  return reasons[reason ?? ""] ?? reasons.UNAVAILABLE;
}

export function errorText(lang: Locale, error: unknown) {
  const t = checkoutCopy[lang].errors as unknown as Record<
    string,
    string | ((value: string) => string)
  >;
  if (error instanceof BffError) {
    if (error.status === 429 || error.code === "RATE_LIMITED") {
      const fn = t.rateLimited;
      const seconds = error.retryAfter || "60";
      return typeof fn === "function" ? fn(seconds) : seconds;
    }
    const value = t[error.code];
    if (typeof value === "string") return value;
  }
  if (error instanceof Error && error.name === "AbortError")
    return t.generic as string;
  return t.generic as string;
}

export function isNotFound(error: unknown) {
  return (
    error instanceof BffError &&
    (error.status === 404 || error.code === "NOT_FOUND" || error.status === 403)
  );
}

export function isUuid(value: string | null | undefined) {
  return !!value && /^[\da-f-]{36}$/i.test(value);
}
