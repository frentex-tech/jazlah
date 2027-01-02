import type { components } from "@jazlah/api-client";
import { catalog } from "@/catalog";
import { BffError } from "@/client";
import { visitsCopy } from "@/content/visits";
import type { Locale } from "@/site";

type Schema = components["schemas"];
export type VisitVendor = Schema["VisitVendorResponseDto"];
export type VisitVendorPage = Schema["VisitVendorPageResponseDto"];
export type PublicVisitSlots = Schema["PublicVisitSlotsResponseDto"];
export type VisitSlotDay = Schema["VisitSlotDayResponseDto"];
export type VisitDaySlot = Schema["VisitDaySlotResponseDto"];
export type VisitBooking = Schema["VisitBookingResponseDto"];
export type VisitBookingPage = Schema["VisitBookingPageResponseDto"];
export type VisitBookingStatus = Schema["VisitBookingStatus"];
export type VisitCustomerAction = Schema["VisitBookingCustomerAction"];
export type VisitPaymentChoice = "mada" | "card" | "wallet";
export type VisitListTab = "upcoming" | "past";

export type DayAvailability = "closed" | "no_slots" | "full" | "open";

export function classifyVisitDay(day: VisitSlotDay): DayAvailability {
  if (day.closed) return "closed";
  if (day.slots.length === 0) return "no_slots";
  if (day.slots.every((slot) => !slot.available || slot.remaining <= 0)) {
    return "full";
  }
  return "open";
}

export function canFitVisitors(slot: VisitDaySlot, visitors: number): boolean {
  return slot.available && slot.remaining >= visitors;
}

/**
 * Show remaining seats only when they matter for the chosen number of visitors:
 * when the slot cannot fit the chosen group, or when remaining seats are close to it.
 */
export function shouldShowRemainingSeats(
  slot: VisitDaySlot,
  visitors: number,
): boolean {
  if (!slot.available || slot.remaining <= 0) return false;
  if (slot.remaining < visitors) return true;
  return slot.remaining <= Math.max(visitors + 2, 5);
}

/** True when `now <= freeCancelUntil` (exact 24h contract rule). */
export function isFreeCancelActive(
  freeCancelUntil: string,
  now = Date.now(),
): boolean {
  const deadline = Date.parse(freeCancelUntil);
  if (Number.isNaN(deadline)) return false;
  return now <= deadline;
}

/** True when a Riyadh date + HH:mm slot starts in less than 24 hours from now. */
export function isSlotLessThan24hAway(
  date: string,
  start: string,
  now = Date.now(),
): boolean {
  const startsAt = Date.parse(`${date}T${start}:00+03:00`);
  if (Number.isNaN(startsAt)) return false;
  return startsAt - now < 24 * 60 * 60 * 1000;
}

/** Returns YYYY-MM-DD in Asia/Riyadh (UTC+3 year-round) for `now + offsetDays`. */
export function riyadhIsoDate(offsetDays = 0, now = Date.now()): string {
  const riyadhMs = now + 3 * 3600 * 1000 + offsetDays * 86400 * 1000;
  const d = new Date(riyadhMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Returns `{ from, to }` in Riyadh dates covering up to 31 days (inclusive). */
export function riyadhSlotRange(days = 31, now = Date.now()): {
  from: string;
  to: string;
} {
  const clamped = Math.max(1, Math.min(31, days));
  return {
    from: riyadhIsoDate(0, now),
    to: riyadhIsoDate(clamped - 1, now),
  };
}

/** Formats remaining payment window as `mm:ss`, or null when expired. */
export function formatCountdown(
  expiresAt: string | null | undefined,
  now = Date.now(),
): string | null {
  if (!expiresAt) return null;
  const end = Date.parse(expiresAt);
  if (Number.isNaN(end)) return null;
  const remainingSec = Math.floor((end - now) / 1000);
  if (remainingSec <= 0) return null;
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function statusBadgeTone(
  status: VisitBookingStatus,
): "info" | "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "pending_payment":
      return "warning";
    case "booked":
    case "checked_in":
    case "completed":
      return "success";
    case "cancelled":
    case "no_show":
    case "expired":
      return "danger";
  }
}

export function visitErrorMessage(lang: Locale, error: unknown): string {
  const e = visitsCopy[lang].errors;
  if (error instanceof BffError) {
    if (error.status === 429 || error.code === "RATE_LIMITED") {
      return e.rateLimited(error.retryAfter || "60");
    }
    const details = error.details;
    switch (error.code) {
      case "SLOT_FULL":
        return e.slotFull(
          typeof details?.remaining === "number" ? details.remaining : undefined,
        );
      case "VISIT_SLOT_NOT_AVAILABLE": {
        const reason =
          typeof details?.reason === "string" ? details.reason : "";
        const map = e.slotNotAvailable as Record<string, string>;
        return map[reason] ?? e.slotNotAvailable.fallback;
      }
      case "VISIT_ALREADY_BOOKED":
        return e.alreadyBooked;
      case "VISIT_VISITORS_LIMIT":
        return e.visitorsLimit(
          typeof details?.max === "number" ? details.max : undefined,
        );
      case "VISIT_ACTION_NOT_ALLOWED":
        return e.actionNotAllowed;
      case "PAYMENT_IN_PROGRESS":
        return e.paymentInProgress;
      case "PAYMENT_METHOD_NOT_AVAILABLE":
        return e.paymentMethodNotAvailable;
      case "WALLET_INSUFFICIENT":
        return e.walletInsufficient;
      case "IDEMPOTENCY_KEY_REUSED":
        return e.idempotencyReused;
      case "FEATURE_DISABLED":
        return e.featureDisabled;
    }
  }
  return e.generic;
}

export function existingBookingIdFromError(error: unknown): string | null {
  if (
    error instanceof BffError &&
    error.code === "VISIT_ALREADY_BOOKED" &&
    typeof error.details?.bookingId === "string"
  ) {
    return error.details.bookingId;
  }
  return null;
}

/**
 * There is no single-vendor visits route. Walk the public visit-vendors list
 * in one place to find a vendor by id.
 */
export async function findVisitVendorById(
  vendorId: string,
  signal?: AbortSignal,
): Promise<VisitVendor | null> {
  let cursor: string | null = null;
  const seen = new Set<string>();
  for (let page = 0; page < 20; page++) {
    const qs = new URLSearchParams({ limit: "50" });
    if (cursor) qs.set("cursor", cursor);
    const res = await catalog<VisitVendorPage>(
      `/visit-vendors/?${qs.toString()}`,
      signal,
    );
    const match = res.items.find((item) => item.id === vendorId);
    if (match) return match;
    if (!res.nextCursor || seen.has(res.nextCursor)) return null;
    seen.add(res.nextCursor);
    cursor = res.nextCursor;
  }
  return null;
}

export type VisitDraft = {
  vendorId: string;
  date: string;
  start: string;
  visitors: number;
};

const DRAFT_KEY_PREFIX = "jazla:web:visit-draft:";

export function saveVisitDraft(draft: VisitDraft): void {
  try {
    sessionStorage.setItem(
      `${DRAFT_KEY_PREFIX}${draft.vendorId}`,
      JSON.stringify(draft),
    );
  } catch {
    // Ignore storage unavailability in private browsing.
  }
}

export function readVisitDraft(vendorId: string): VisitDraft | null {
  try {
    const raw = sessionStorage.getItem(`${DRAFT_KEY_PREFIX}${vendorId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VisitDraft>;
    if (
      parsed.vendorId === vendorId &&
      typeof parsed.date === "string" &&
      typeof parsed.start === "string" &&
      typeof parsed.visitors === "number" &&
      Number.isInteger(parsed.visitors) &&
      parsed.visitors >= 1
    ) {
      return {
        vendorId: parsed.vendorId,
        date: parsed.date,
        start: parsed.start,
        visitors: parsed.visitors,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearVisitDraft(vendorId: string): void {
  try {
    sessionStorage.removeItem(`${DRAFT_KEY_PREFIX}${vendorId}`);
  } catch {
    // Ignore storage unavailability.
  }
}

const PENDING_KEY_PREFIX = "jazla:web:visit-pending:";

export function savePendingVisitBooking(
  vendorId: string,
  bookingId: string,
): void {
  try {
    sessionStorage.setItem(`${PENDING_KEY_PREFIX}${vendorId}`, bookingId);
  } catch {
    // Ignore storage unavailability.
  }
}

export function readPendingVisitBooking(vendorId: string): string | null {
  try {
    return sessionStorage.getItem(`${PENDING_KEY_PREFIX}${vendorId}`);
  } catch {
    return null;
  }
}

export function clearPendingVisitBooking(vendorId: string): void {
  try {
    sessionStorage.removeItem(`${PENDING_KEY_PREFIX}${vendorId}`);
  } catch {
    // Ignore storage unavailability.
  }
}
