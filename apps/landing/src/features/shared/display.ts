import { CatalogError } from "@/catalog";
import { BffError } from "@/client";
import type { Locale } from "@/site";

const DATE_LOCALE: Record<Locale, string> = {
  ar: "ar-SA-u-ca-gregory-nu-latn",
  en: "en-GB",
};

function riyadh(
  lang: Locale,
  iso: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(DATE_LOCALE[lang], {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Riyadh",
    ...options,
  }).format(date);
}

/** A UTC instant as a Gregorian day in Riyadh. */
export function formatRiyadhDate(
  lang: Locale,
  iso: string,
  month: "short" | "long" = "short",
): string {
  return riyadh(lang, iso, { month });
}

/** A UTC instant as a Gregorian day and time in Riyadh. */
export function formatRiyadhDateTime(lang: Locale, iso: string): string {
  return riyadh(lang, iso, { hour: "2-digit", minute: "2-digit" });
}

/** The hour of a UTC instant in Riyadh. */
export function formatRiyadhTime(lang: Locale, iso: string): string {
  return riyadh(lang, iso, {
    day: undefined,
    month: undefined,
    year: undefined,
    hour: "numeric",
    minute: "2-digit",
  });
}

/** How many days ago in Riyadh: 0 today, 1 yesterday. */
export function riyadhDaysAgo(iso: string, now = Date.now()): number {
  // Riyadh keeps UTC+3 all year.
  const day = (ms: number) => Math.floor((ms + 3 * 36e5) / 864e5);
  return day(now) - day(Date.parse(iso));
}

/** The text of a failed load: how long to wait when rate limited, else the general one. */
export function loadErrorText(
  copy: { description: string; rateLimited: (seconds: string) => string },
  error: unknown,
): string {
  return (error instanceof BffError || error instanceof CatalogError) &&
    (error.status === 429 || error.code === "RATE_LIMITED")
    ? copy.rateLimited(error.retryAfter || "60")
    : copy.description;
}
