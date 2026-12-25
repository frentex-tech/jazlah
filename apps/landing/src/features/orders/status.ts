import type { BadgeTone, TimelineStep } from "@jazlah/ui";
import { sar } from "@jazlah/ui/format";
import type { components } from "@jazlah/api-client";
import {
  ordersCopy,
  type OrderStatusKey,
  type RefundDestinationKey,
  type RefundStatusKey,
} from "@/content/orders";
import { formatRiyadhDateTime } from "@/features/shared/display";
import type { Locale } from "@/site";

type ApiTimelineEntry = components["schemas"]["OrderTimelineEntryResponseDto"];

export const FINAL_ORDER_STATUSES: ReadonlySet<OrderStatusKey> = new Set([
  "delivered",
  "collected",
  "cancelled",
  "returned",
]);

export const ERROR_ORDER_STATUSES: ReadonlySet<OrderStatusKey> = new Set([
  "cancelled",
  "delivery_failed",
  "returned",
]);

const ERROR_TIMELINE_KINDS: ReadonlySet<string> = new Set([
  "payment_failed",
  "complaint_rejected",
]);

// How far along the line of five stops an order is. A stopped order has no place on it.
const STAGES: Partial<Record<OrderStatusKey, number>> = {
  pending_payment: 0,
  new: 1,
  confirmed: 2,
  preparing: 3,
  ready: 3,
  picked_up: 4,
  out_for_delivery: 4,
  delivered: 5,
  collected: 5,
};

/** The stop for a status. Ready for pickup is the fourth stop, as nobody brings it. */
export function trackStage(status: string, pickup = false): number | undefined {
  if (pickup && status === "ready") return 4;
  return STAGES[status as OrderStatusKey];
}

export function isFinalOrderStatus(status: string): boolean {
  return FINAL_ORDER_STATUSES.has(status as OrderStatusKey);
}

/** 30s live polling interval while visible and order is not final; false stops polling. */
export function orderPollInterval(
  status: string | undefined,
  visible: boolean,
): number | false {
  if (!visible || !status) return false;
  return isFinalOrderStatus(status) ? false : 30_000;
}

/** 60s unread count polling while authenticated and visible. */
export function notificationsPollInterval(
  authenticated: boolean,
  visible: boolean,
): number | false {
  return authenticated && visible ? 60_000 : false;
}

export function statusBadgeTone(status: string): BadgeTone {
  switch (status as OrderStatusKey) {
    case "pending_payment":
    case "preparing":
      return "warning";
    case "new":
      return "neutral";
    case "confirmed":
    case "ready":
    case "picked_up":
    case "out_for_delivery":
      return "info";
    case "delivered":
    case "collected":
      return "success";
    case "cancelled":
    case "delivery_failed":
    case "returned":
      return "danger";
    default:
      return "neutral";
  }
}

export function statusLabel(lang: Locale, status: string): string {
  const map = ordersCopy[lang].statuses as Record<string, string>;
  return map[status] ?? status;
}

export function refundStatusBadgeTone(status: string): BadgeTone {
  switch (status as RefundStatusKey) {
    case "pending":
      return "warning";
    case "succeeded":
      return "success";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

export function refundStatusLabel(lang: Locale, status: string): string {
  const map = ordersCopy[lang].refunds.statuses as Record<string, string>;
  return map[status] ?? status;
}

export function refundDestinationLabel(
  lang: Locale,
  destination: string,
): string {
  const map = ordersCopy[lang].refunds.destinations as Record<string, string>;
  return map[destination as RefundDestinationKey] ?? destination;
}

/** The payment's state. The API sends null when nothing is charged online: cash on delivery, or all from the wallet. */
export function paymentStatusLabel(
  lang: Locale,
  method: string,
  status: string | null,
): string {
  const map = ordersCopy[lang].paymentStatuses as Record<string, string>;
  if (status !== null) return map[status] ?? status;
  return method === "wallet" ? map.wallet : map.cod;
}

export function buildApiOrderTimeline(
  lang: Locale,
  entries: readonly ApiTimelineEntry[],
  orderStatus: string,
): { steps: TimelineStep[]; current: number } {
  const sorted = [...entries].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );
  const steps: TimelineStep[] = sorted.map((entry, idx) => {
    const baseLabel = lang === "ar" ? entry.labelAr : entry.labelEn;
    const title =
      entry.amountHalalas !== null && entry.amountHalalas > 0
        ? `${baseLabel} · ${sar(entry.amountHalalas, lang)}`
        : baseLabel;
    const isLast = idx === sorted.length - 1;
    const isError =
      ERROR_TIMELINE_KINDS.has(entry.kind) ||
      (isLast &&
        entry.kind === "status_changed" &&
        ERROR_ORDER_STATUSES.has(orderStatus as OrderStatusKey));
    const state: TimelineStep["state"] = isError
      ? "error"
      : isLast && !isFinalOrderStatus(orderStatus)
        ? "current"
        : "done";
    return {
      title,
      time: formatRiyadhDateTime(lang, entry.at),
      state,
    };
  });
  return { steps, current: Math.max(0, steps.length - 1) };
}

export function buildOrderTimeline(
  lang: Locale,
  order: {
    status: string;
    fulfilment: "delivery" | "pickup";
    history: { to: string; at: string }[];
  },
): { steps: TimelineStep[]; current: number } {
  const delivery = order.fulfilment === "delivery";
  const labels = ordersCopy[lang].timelineLabels;
  const labelOf = (s: string): string => {
    if (s === "ready") return delivery ? labels.readyDelivery : labels.readyPickup;
    return (labels as Record<string, string>)[s] ?? statusLabel(lang, s);
  };

  const sorted = [...order.history].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );
  const steps: TimelineStep[] = sorted.map((h) => ({
    title: labelOf(h.to),
    time: formatRiyadhDateTime(lang, h.at),
    state: ERROR_ORDER_STATUSES.has(h.to as OrderStatusKey) ? "error" : "done",
  }));

  if (sorted.length === 0 || sorted[sorted.length - 1].to !== order.status) {
    steps.push({
      title: labelOf(order.status),
      state: ERROR_ORDER_STATUSES.has(order.status as OrderStatusKey)
        ? "error"
        : "current",
    });
  } else if (steps.length > 0) {
    const last = steps[steps.length - 1];
    if (last.state !== "error" && !isFinalOrderStatus(order.status)) {
      last.state = "current";
    }
  }

  const current = Math.max(0, steps.length - 1);
  const happyPath: OrderStatusKey[] = [
    "pending_payment",
    "new",
    "confirmed",
    "preparing",
    "ready",
    ...(delivery
      ? (["picked_up", "out_for_delivery", "delivered"] as const)
      : (["collected"] as const)),
  ];
  const idx = happyPath.indexOf(order.status as OrderStatusKey);
  if (idx >= 0) {
    for (const nextStatus of happyPath.slice(idx + 1)) {
      steps.push({
        title: labelOf(nextStatus),
        state: "upcoming",
      });
    }
  }

  return { steps, current };
}

/** Why an order was cancelled, in words: a store writes its own, everyone else sends a code. */
export function cancelReasonText(lang: Locale, reason: string | null): string | null {
  if (!reason) return null;
  const t = ordersCopy[lang];
  if (reason === "payment_expired") return t.paymentExpired;
  if (reason in t.cancel.reasons) return t.cancel.reasons[reason as keyof typeof t.cancel.reasons];
  return /^[a-z_]+$/.test(reason) ? null : reason;
}
