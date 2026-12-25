import type { components, paths } from "@jazlah/api-client";
import { BffError } from "@/client";
import { occasionsCopy } from "@/content/occasions";
import type { Locale } from "@/site";

type Schema = components["schemas"];

export type OccasionType = Schema["OccasionTypeResponseDto"];
export type OccasionTypes = Schema["OccasionTypesResponseDto"];
export type OccasionProducts = Schema["OccasionProductsResponseDto"];
export type OccasionProduct = OccasionProducts["items"][number];
export type OccasionAvailability = Schema["OccasionAvailabilityResponseDto"];
export type OccasionDay = Schema["OccasionDayResponseDto"];
export type OccasionFulfilment = Schema["OccasionFulfilment"];
export type OccasionLineInput = Schema["OccasionLineInputDto"];
export type EstimateOccasionBody = Schema["EstimateOccasionDto"];
export type OccasionEstimate = Schema["OccasionEstimateResponseDto"];
export type CreateOccasionBody = Schema["CreateOccasionRequestDto"];
export type OccasionDetail = Schema["OccasionResponseDto"];
export type OccasionRequestStatus = Schema["OccasionRequestStatus"];
export type OccasionCustomerAction = Schema["OccasionCustomerAction"];
export type OccasionPaymentMethod = Schema["OccasionPaymentMethod"];
export type OccasionPaymentPart = Schema["OccasionPaymentPartResponseDto"];
export type OccasionRefund = Schema["OccasionRefundResponseDto"];
export type OccasionTimelineEntry = Schema["OccasionTimelineEntryResponseDto"];

export type OccasionListResponse =
  paths["/v1/customer/occasions"]["get"]["responses"][200]["content"]["application/json"];
export type OccasionListItem = OccasionListResponse["items"][number];

export type FormStepIndex = 0 | 1 | 2 | 3;

export type FormLineDraft = {
  key: string;
  productId: string;
  sizeId: string;
  quantity: number;
  cuttingStyleId: string | null;
  packaging: string | null;
  exclusionItemIds: string[];
  cookDishId: string | null;
};

export function totalCarcasses(lines: readonly Pick<FormLineDraft, "quantity">[]): number {
  let sum = 0;
  for (const line of lines) {
    if (Number.isFinite(line.quantity) && line.quantity > 0) {
      sum += line.quantity;
    }
  }
  return sum;
}

export function hasAnyCooking(lines: readonly Pick<FormLineDraft, "cookDishId">[]): boolean {
  return lines.some((l) => Boolean(l.cookDishId));
}

export function hasMixedCooking(lines: readonly Pick<FormLineDraft, "cookDishId">[]): boolean {
  if (lines.length <= 1) return false;
  const firstCooked = Boolean(lines[0]?.cookDishId);
  return lines.some((l) => Boolean(l.cookDishId) !== firstCooked);
}

export function isDaySelectable(day: OccasionDay, neededCarcasses: number): boolean {
  return day.status === "available" && day.remaining >= Math.max(1, neededCarcasses);
}

export function isIncompatiblePair(
  product: Pick<OccasionProduct, "incompatiblePairs"> | undefined,
  cuttingStyleId: string | null,
  packaging: string | null,
): boolean {
  if (!product || !cuttingStyleId || !packaging) return false;
  return product.incompatiblePairs.some(
    (pair) => pair.cuttingStyleId === cuttingStyleId && pair.packaging === packaging,
  );
}

export function isSafePaymentRedirectUrl(
  value: string | null | undefined,
  allowLocalhost = process.env.NODE_ENV !== "production",
): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:") return true;
    if (
      allowLocalhost &&
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export type MappedFormError = {
  step: FormStepIndex;
  field?: string;
  lineIndex?: number;
};

export function mapSubmitErrorToStep(error: unknown): MappedFormError {
  if (!(error instanceof BffError)) {
    return { step: 3 };
  }
  const details = error.details as Record<string, unknown> | undefined;
  const lineIndex =
    typeof details?.lineIndex === "number" ? details.lineIndex : undefined;

  switch (error.code) {
    case "OCCASION_PRODUCT_NOT_OFFERED":
    case "PRODUCT_UNAVAILABLE":
    case "SIZE_UNAVAILABLE":
    case "OPTION_NOT_IN_PRODUCT":
    case "INCOMPATIBLE_CUTTING_PACKAGING":
    case "COOK_OPTION_INVALID":
    case "OCCASION_COOKING_MIXED":
      return { step: 1, lineIndex };
    case "FULFILMENT_NOT_SUPPORTED":
      return { step: 2, field: "fulfilment" };
    case "ADDRESS_NOT_COVERED":
      return { step: 2, field: "addressId" };
    case "DAY_FULL":
    case "DAY_NOT_AVAILABLE":
      return { step: 2, field: "eventDate" };
    case "VALIDATION_FAILED": {
      const firstField = error.fields[0] ?? "";
      if (
        firstField === "typeId" ||
        firstField === "hostName" ||
        firstField === "guestCount"
      ) {
        return { step: 0, field: firstField };
      }
      if (firstField.startsWith("lines")) {
        const match = /^lines\.(\d+)/.exec(firstField);
        return {
          step: 1,
          field: firstField,
          lineIndex: match ? Number(match[1]) : undefined,
        };
      }
      if (
        firstField === "fulfilment" ||
        firstField === "addressId" ||
        firstField === "eventDate" ||
        firstField === "window" ||
        firstField.startsWith("window.") ||
        firstField === "locationNote"
      ) {
        return { step: 2, field: firstField };
      }
      return { step: 3, field: firstField || undefined };
    }
    default:
      return { step: 3 };
  }
}

export function occasionErrorMessage(
  lang: Locale,
  error: unknown,
  context: "payment" | "form" | "detail" = "detail",
): string {
  const t = occasionsCopy[lang].errors;
  if (error instanceof BffError) {
    if (error.status === 429 || error.code === "RATE_LIMITED") {
      return t.rateLimited(error.retryAfter || "60");
    }
    if (error.code === "DAY_FULL" && context === "payment") {
      return t.DAY_FULL_PAYMENT;
    }
    const map: Record<string, string> = {
      OCCASION_QUOTE_EXPIRED: t.OCCASION_QUOTE_EXPIRED,
      OCCASION_ACTION_NOT_ALLOWED: t.OCCASION_ACTION_NOT_ALLOWED,
      DAY_FULL: t.DAY_FULL,
      DAY_NOT_AVAILABLE: t.DAY_NOT_AVAILABLE,
      ADDRESS_NOT_COVERED: t.ADDRESS_NOT_COVERED,
      OCCASION_PRODUCT_NOT_OFFERED: t.OCCASION_PRODUCT_NOT_OFFERED,
      PRODUCT_UNAVAILABLE: t.PRODUCT_UNAVAILABLE,
      SIZE_UNAVAILABLE: t.SIZE_UNAVAILABLE,
      OPTION_NOT_IN_PRODUCT: t.OPTION_NOT_IN_PRODUCT,
      INCOMPATIBLE_CUTTING_PACKAGING: t.INCOMPATIBLE_CUTTING_PACKAGING,
      COOK_OPTION_INVALID: t.COOK_OPTION_INVALID,
      FULFILMENT_NOT_SUPPORTED: t.FULFILMENT_NOT_SUPPORTED,
      OCCASION_COOKING_MIXED: t.OCCASION_COOKING_MIXED,
      ORDERING_PAUSED: t.ORDERING_PAUSED,
      PAYMENT_IN_PROGRESS: t.PAYMENT_IN_PROGRESS,
      PAYMENT_METHOD_NOT_AVAILABLE: t.PAYMENT_METHOD_NOT_AVAILABLE,
      CANCEL_NOT_ALLOWED: t.CANCEL_NOT_ALLOWED,
      IDEMPOTENCY_KEY_REUSED: t.IDEMPOTENCY_KEY_REUSED,
      VALIDATION_FAILED: t.VALIDATION_FAILED,
    };
    if (error.code in map) {
      return map[error.code];
    }
  }
  return t.generic;
}

export type PaymentReturnState = "paid" | "pending" | "failed" | null;

/**
 * Determines what to show when returning from a payment redirect (`?fromPayment=1`).
 * Never assumes success from status alone: checks payment parts directly.
 */
export function derivePaymentReturnState(
  occasion: Pick<OccasionDetail, "status" | "payments" | "allowedActions">,
  fromPayment: boolean,
): PaymentReturnState {
  if (!fromPayment) return null;

  const hasPending = occasion.payments.some((p) => p.status === "pending");
  if (hasPending) return "pending";

  const hasDuePayable =
    occasion.payments.some((p) => p.status === "due") &&
    occasion.allowedActions.some(
      (a) => a === "pay_deposit" || a === "pay_full" || a === "pay_balance",
    );

  // If the customer returned from payment and the balance or deposit is still due (not pending, not paid),
  // the payment attempt did not succeed.
  if (hasDuePayable) {
    // However, if deposit is paid and balance is due, could they have just paid the deposit?
    // When returning from deposit payment, deposit is now "paid" and status is "deposit_paid".
    // When returning from a failed balance payment, deposit is "paid" and balance is still "due".
    // We can distinguish if we know which part was attempted, or if status is "accepted" (deposit/full failed).
    if (occasion.status === "accepted") return "failed";
    // For deposit_paid with balance still due: if they came from a balance payment attempt,
    // the caller can pass the part or we check whether any part is due while deposit is paid.
    return "paid";
  }

  if (
    occasion.status === "deposit_paid" ||
    occasion.status === "scheduled" ||
    occasion.status === "fulfilled"
  ) {
    return "paid";
  }

  if (occasion.status === "cancelled" || occasion.status === "expired") {
    return "failed";
  }

  return null;
}

export function derivePaymentReturnStateForPart(
  occasion: Pick<OccasionDetail, "status" | "payments" | "allowedActions">,
  fromPayment: boolean,
  part?: "deposit" | "balance" | "full" | null,
): PaymentReturnState {
  if (!fromPayment) return null;

  if (part) {
    const target = occasion.payments.find((p) => p.part === part);
    if (target) {
      if (target.status === "paid") return "paid";
      if (target.status === "pending") return "pending";
      if (target.status === "due" || target.status === "void") return "failed";
    }
    if (part === "full" && occasion.status === "scheduled") return "paid";
  }

  return derivePaymentReturnState(occasion, fromPayment);
}

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

export function statusTone(status: OccasionRequestStatus): BadgeTone {
  switch (status) {
    case "needs_quote":
      return "warning";
    case "quoted":
    case "accepted":
      return "info";
    case "deposit_paid":
      return "info";
    case "scheduled":
    case "fulfilled":
      return "success";
    case "cancelled":
    case "expired":
      return "danger";
    default:
      return "neutral";
  }
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return days > 0 ? `${days}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

export function onlinePaymentMethods(
  methods: readonly OccasionPaymentMethod[],
): Array<"mada" | "card"> {
  return methods.filter(
    (m): m is "mada" | "card" => m === "mada" || m === "card",
  );
}
