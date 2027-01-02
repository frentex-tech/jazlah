import type { components } from "@jazlah/api-client";
import { BffError } from "@/client";
import { animalsCopy } from "@/content/animals";
import { formatDay } from "@/features/checkout/helpers";
import type { Locale } from "@/site";

type Schema = components["schemas"];
export type ReservedAnimal = Schema["ReservedAnimalResponseDto"];
export type ReservedAnimalPage = Schema["ReservedAnimalPageResponseDto"];
export type ReservedAnimalStatus = Schema["ReservedAnimalStatus"];
export type ReservedAnimalAction = Schema["ReservedAnimalCustomerAction"];
export type AnimalDepositMethod = Schema["AnimalDepositMethod"];
export type AnimalWithPayment = Schema["AnimalWithPaymentResponseDto"];
export type AnimalOptions = Schema["AnimalOptionsResponseDto"];
export type AnimalQuote = Schema["AnimalQuoteResponseDto"];
export type AnimalQuoteRequest = Schema["AnimalQuoteRequestDto"];
export type ScheduleAnimalBody = Schema["ScheduleAnimalDto"];
export type ProductPackaging = Schema["ProductPackaging"];

export function animalStatusTone(
  status: ReservedAnimalStatus,
): "info" | "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "reserved":
      return "warning";
    case "deposit_paid":
      return "info";
    case "scheduled":
    case "linked_occasion":
    case "slaughtered":
      return "success";
    case "cancelled":
      return "danger";
  }
}

export function animalStatusLabel(
  lang: Locale,
  status: ReservedAnimalStatus,
  fulfilmentDate?: string | null,
): string {
  const s = animalsCopy[lang].statuses;
  if (status === "scheduled") {
    return fulfilmentDate ? s.scheduled(formatDay(lang, fulfilmentDate)) : s.scheduledPlain;
  }
  return s[status];
}

export function bilingualName(
  item: { nameAr: string; nameEn: string },
  lang: Locale,
): string {
  return lang === "ar" ? item.nameAr || item.nameEn : item.nameEn || item.nameAr;
}

function arabicCount(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  return `${n} ${n >= 3 && n <= 10 ? few : many}`;
}

/**
 * Formats remaining time until a deadline (e.g. `47h 30m` / `47 ساعة و30 دقيقة` or `12:34`),
 * or null once expired.
 */
export function formatTimeRemaining(
  lang: Locale,
  iso: string | null | undefined,
  now = Date.now(),
): string | null {
  if (!iso) return null;
  const target = Date.parse(iso);
  if (Number.isNaN(target)) return null;
  const diffSec = Math.floor((target - now) / 1000);
  if (diffSec <= 0) return null;
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hours >= 1) {
    return lang === "ar"
      ? `${arabicCount(hours, "ساعة واحدة", "ساعتان", "ساعات", "ساعة")}${mins ? ` و${arabicCount(mins, "دقيقة واحدة", "دقيقتان", "دقائق", "دقيقة")}` : ""}`
      : `${hours}h ${mins}m`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function animalErrorMessage(lang: Locale, error: unknown): string {
  const e = animalsCopy[lang].errors;
  if (error instanceof BffError) {
    if (error.status === 429 || error.code === "RATE_LIMITED") {
      return e.rateLimited(error.retryAfter || "60");
    }
    const details = error.details;
    switch (error.code) {
      case "ANIMAL_STATUS_CONFLICT":
        return e.statusConflict;
      case "ANIMAL_DEPOSIT_EXPIRED":
        return e.depositExpired;
      case "ANIMAL_OCCASION_COOKED":
        return e.occasionCooked;
      case "ANIMAL_NOT_LINKABLE": {
        const reason = typeof details?.reason === "string" ? details.reason : "";
        if (reason === "vendor_not_platform") return e.notLinkableVendor;
        if (reason === "occasion_not_open") return e.notLinkableNotOpen;
        if (reason === "occasion_has_animal") return e.notLinkableHasAnimal;
        return e.notLinkableGeneric;
      }
      case "PRODUCT_UNAVAILABLE":
        return e.productUnavailable;
      case "DAY_FULL":
        return e.dayFull;
      case "DAY_NOT_AVAILABLE":
        return e.dayNotAvailable;
      case "ADDRESS_NOT_COVERED":
        return e.addressNotCovered;
      case "OPTION_REQUIRED":
        return e.optionRequired;
      case "OPTION_NOT_IN_PRODUCT":
        return e.optionNotInProduct;
      case "INCOMPATIBLE_CUTTING_PACKAGING":
        return e.incompatibleCuttingPackaging;
      case "WALLET_INSUFFICIENT":
        return e.walletInsufficient;
      case "PAYMENT_METHOD_NOT_AVAILABLE":
        return e.paymentMethodNotAvailable;
      case "ORDERING_PAUSED":
        return e.orderingPaused;
      case "IDEMPOTENCY_KEY_REUSED":
        return e.idempotencyReused;
      case "FEATURE_DISABLED":
        return e.featureDisabled;
    }
  }
  return e.generic;
}

/** Cancelling now loses a deposit: paid, or its payment is still being confirmed. */
export function depositAtStake(
  animal: Pick<ReservedAnimal, "status" | "depositHalalas" | "paymentPending">,
): boolean {
  return (
    animal.depositHalalas > 0 &&
    (animal.status === "deposit_paid" || animal.paymentPending)
  );
}

/** Picks the default cutting style id from options, or null if none exist. */
export function defaultCuttingStyleId(options: AnimalOptions): string | null {
  const def = options.cuttingStyles.find((c) => c.isDefault);
  return def?.id ?? options.cuttingStyles[0]?.id ?? null;
}

/** Picks the default packaging from options, or null if none exist. */
export function defaultPackaging(options: AnimalOptions): ProductPackaging | null {
  const def = options.packagings.find((p) => p.isDefault);
  return def?.packaging ?? options.packagings[0]?.packaging ?? null;
}

/** Filters occasion list items to those eligible to be linked to an animal (`needs_quote` and not `hasCooking`). */
export function eligibleOccasionsForAnimal<
  T extends { status: string; hasCooking?: boolean },
>(items: readonly T[]): T[] {
  return items.filter(
    (item) => item.status === "needs_quote" && item.hasCooking !== true,
  );
}
