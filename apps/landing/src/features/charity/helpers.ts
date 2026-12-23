import type { components } from "@jazlah/api-client";
import { BffError } from "@/client";
import { charityCopy } from "@/content/charity";
import type { Locale } from "@/site";

type Schema = components["schemas"];
export type CharityStats = Schema["CharityStatsResponseDto"];
export type CharitySacrifice = Schema["CharitySacrificeResponseDto"];
export type CharitySacrificePage = Schema["CharitySacrificePageResponseDto"];
export type CharityProof = Schema["CharityProofResponseDto"];
export type CharityContribution = Schema["CharityContributionResponseDto"];
export type CharityContributionWithPayment =
  Schema["CharityContributionWithPaymentResponseDto"];
export type CharityContributionPage =
  Schema["CharityContributionPageResponseDto"];
export type CreateCharityContributionBody =
  Schema["CreateCharityContributionDto"];
export type CharityAnimal = Schema["CharityAnimal"];
export type CharitySacrificeStatus = Schema["CharitySacrificeStatus"];
export type CharityIntention = Schema["CharityIntention"];
export type CharityContributionStatus = Schema["CharityContributionStatus"];
export type CharityPaymentMethod = "mada" | "card" | "wallet";

export const CHARITY_PAYMENT_METHODS: readonly CharityPaymentMethod[] = [
  "mada",
  "card",
  "wallet",
] as const;

export function hasMonthlyStats(stats: CharityStats | undefined): boolean {
  if (!stats) return false;
  return (
    stats.sharesCount > 0 ||
    stats.sacrificesExecuted > 0 ||
    stats.familiesServed > 0
  );
}

export function maxBuyableShares(
  sacrifice: Pick<
    CharitySacrifice,
    "status" | "remainingShares" | "maxSharesPerContribution"
  >,
): number {
  if (sacrifice.status !== "open") return 0;
  return Math.max(
    0,
    Math.min(sacrifice.remainingShares, sacrifice.maxSharesPerContribution),
  );
}

export function takenShares(
  sacrifice: Pick<CharitySacrifice, "totalShares" | "remainingShares">,
): number {
  return Math.max(0, sacrifice.totalShares - sacrifice.remainingShares);
}

export function sanitizeText(value: string): string {
  return value.replace(/\u0000/g, "").trim();
}

export function isValidOnBehalfName(value: string): boolean {
  const cleaned = sanitizeText(value);
  return cleaned.length >= 2 && cleaned.length <= 100;
}

export function buildContributionBody(input: {
  sacrificeId: string;
  shares: number;
  intention: CharityIntention;
  onBehalfOf?: string;
  paymentMethod: CharityPaymentMethod;
  lang: Locale;
}): CreateCharityContributionBody {
  const base: CreateCharityContributionBody = {
    sacrificeId: input.sacrificeId,
    shares: input.shares,
    intention: input.intention,
    paymentMethod: input.paymentMethod,
    channel: "web",
    locale: input.lang,
  };
  if (input.intention === "on_behalf") {
    base.onBehalfOf = sanitizeText(input.onBehalfOf ?? "");
  }
  return base;
}

export function isSafeHttpsUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const DATE_LOCALE: Record<Locale, string> = {
  ar: "ar-SA-u-ca-gregory-nu-latn",
  en: "en-GB",
};

/** Formats a Riyadh calendar day (`yyyy-MM-dd`) without timezone shifting. */
export function formatSlaughterDate(lang: Locale, ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  return new Intl.DateTimeFormat(DATE_LOCALE[lang], {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function charityBatchTitle(
  lang: Locale,
  sacrifice: Pick<CharitySacrifice, "animal" | "number">,
): string {
  const t = charityCopy[lang];
  return t.batchLabel(t.animals[sacrifice.animal], sacrifice.number);
}

export function charityErrorMessage(lang: Locale, error: unknown): string {
  const t = charityCopy[lang].errors;
  if (error instanceof BffError) {
    if (error.status === 429 || error.code === "RATE_LIMITED") {
      return t.rateLimited(error.retryAfter || "60");
    }
    switch (error.code) {
      case "CHARITY_SHARES_UNAVAILABLE": {
        const remaining =
          typeof error.details?.remainingShares === "number"
            ? error.details.remainingShares
            : 0;
        return t.sharesUnavailable(remaining);
      }
      case "WALLET_INSUFFICIENT":
        return t.walletInsufficient;
      case "PAYMENT_METHOD_NOT_AVAILABLE":
        return t.methodUnavailable;
      case "PAYMENT_IN_PROGRESS":
        return t.paymentInProgress;
      case "SERVICE_UNAVAILABLE":
        return t.serviceUnavailable;
      case "TRANSACTION_CONFLICT":
        return t.transactionConflict;
      case "VALIDATION_FAILED":
        return t.validationFailed;
      default:
        return t.generic;
    }
  }
  return t.generic;
}

export type CharityDraft = {
  shares: number;
  intention: CharityIntention;
  onBehalfOf: string;
  paymentMethod: CharityPaymentMethod;
};

function draftKey(sacrificeId: string): string {
  return `jazla:web:charity-draft:${sacrificeId}`;
}

export function saveCharityDraft(
  sacrificeId: string,
  draft: CharityDraft,
): boolean {
  if (typeof sessionStorage === "undefined") return false;
  try {
    sessionStorage.setItem(draftKey(sacrificeId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function loadCharityDraft(sacrificeId: string): CharityDraft | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(draftKey(sacrificeId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    const shares =
      typeof obj.shares === "number" &&
      Number.isInteger(obj.shares) &&
      obj.shares >= 1
        ? obj.shares
        : 1;
    const intention: CharityIntention =
      obj.intention === "on_behalf" ? "on_behalf" : "self";
    const onBehalfOf = typeof obj.onBehalfOf === "string" ? obj.onBehalfOf : "";
    const paymentMethod: CharityPaymentMethod =
      obj.paymentMethod === "card" || obj.paymentMethod === "wallet"
        ? obj.paymentMethod
        : "mada";
    return { shares, intention, onBehalfOf, paymentMethod };
  } catch {
    return null;
  }
}

export function clearCharityDraft(sacrificeId: string): boolean {
  if (typeof sessionStorage === "undefined") return false;
  try {
    sessionStorage.removeItem(draftKey(sacrificeId));
    return true;
  } catch {
    return false;
  }
}
