import type { components } from "@jazlah/api-client";
import { BffError } from "@/client";
import { adhaCopy } from "@/content/adha";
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

// Persist only an opaque request fingerprint and a random key, never the tender or order data.
export async function attempt(scope: string, identity: unknown) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(identity)),
  );
  const name =
    "jazla:web:" +
    scope +
    ":" +
    Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  const key = sessionStorage.getItem(name) ?? crypto.randomUUID();
  sessionStorage.setItem(name, key);
  return { key, complete: () => sessionStorage.removeItem(name) };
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

/** The same day in two short lines, for the narrow day tiles. */
export function dayParts(lang: Locale, date: string) {
  const d = calendarDate(date);
  if (!d) return { weekday: date, date: "" };
  const locale = lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(d);
  return {
    weekday: part({ weekday: "long" }),
    date: part({ day: "numeric", month: "long" }),
  };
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

const ADHA_ONLY_REASONS = new Set([
  "CUT_NOT_ALLOWED",
  "COOKING_NOT_ALLOWED",
  "NOT_SEASON_DAY",
]);

const ADHA_ONLY_ERRORS = new Set([
  "ADHA_SLOT_REQUIRED",
  "ADHA_CUT_NOT_ALLOWED",
  "ADHA_COOKING_NOT_ALLOWED",
]);

export function dayReason(lang: Locale, reason: string | null, isAdha = false) {
  const adhaReasons = adhaCopy[lang].dayReasons as Record<string, string>;
  if (reason && (isAdha || ADHA_ONLY_REASONS.has(reason)) && adhaReasons[reason]) {
    return adhaReasons[reason];
  }
  const reasons = checkoutCopy[lang].day.reasons as Record<string, string>;
  return reasons[reason ?? ""] ?? reasons.UNAVAILABLE;
}

export function errorText(lang: Locale, error: unknown, isAdha = false) {
  const t = checkoutCopy[lang].errors as unknown as Record<
    string,
    string | ((value: string) => string)
  >;
  const at = adhaCopy[lang].errors as Record<string, string>;
  if (error instanceof BffError) {
    if (error.status === 429 || error.code === "RATE_LIMITED") {
      const fn = t.rateLimited;
      const seconds = error.retryAfter || "60";
      return typeof fn === "function" ? fn(seconds) : seconds;
    }
    if ((isAdha || ADHA_ONLY_ERRORS.has(error.code)) && at[error.code]) {
      return at[error.code];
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
