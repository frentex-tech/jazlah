import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildApiOrderTimeline,
  buildOrderTimeline,
  cancelReasonText,
  isFinalOrderStatus,
  notificationsPollInterval,
  orderPollInterval,
  paymentStatusLabel,
  refundDestinationLabel,
  refundStatusBadgeTone,
  refundStatusLabel,
  statusBadgeTone,
  statusLabel,
  trackStage,
} from "../src/features/orders/status";
import {
  complaintRefundDestinationLabel,
  complaintStatusBadgeTone,
  complaintStatusLabel,
  complaintTypeLabel,
} from "../src/features/complaints/status";
import type { OrderStatusKey, RefundStatusKey } from "../src/content/orders";
import type {
  ComplaintStatusKey,
  ComplaintTypeKey,
} from "../src/content/complaints";

const ALL_ORDER_STATUSES: readonly OrderStatusKey[] = [
  "pending_payment",
  "new",
  "confirmed",
  "preparing",
  "ready",
  "picked_up",
  "out_for_delivery",
  "delivered",
  "collected",
  "cancelled",
  "delivery_failed",
  "returned",
];

const ALL_REFUND_STATUSES: readonly RefundStatusKey[] = [
  "pending",
  "succeeded",
  "failed",
];

const ALL_COMPLAINT_STATUSES: readonly ComplaintStatusKey[] = [
  "open",
  "in_review",
  "resolved",
  "rejected",
];

const ALL_COMPLAINT_TYPES: readonly ComplaintTypeKey[] = [
  "product_quality",
  "missing_items",
  "late_delivery",
  "other",
];

test("statusBadgeTone maps every OrderStatus to the expected token tone", () => {
  assert.equal(statusBadgeTone("pending_payment"), "warning");
  assert.equal(statusBadgeTone("new"), "neutral");
  assert.equal(statusBadgeTone("confirmed"), "info");
  assert.equal(statusBadgeTone("preparing"), "warning");
  assert.equal(statusBadgeTone("ready"), "info");
  assert.equal(statusBadgeTone("picked_up"), "info");
  assert.equal(statusBadgeTone("out_for_delivery"), "info");
  assert.equal(statusBadgeTone("delivered"), "success");
  assert.equal(statusBadgeTone("collected"), "success");
  assert.equal(statusBadgeTone("cancelled"), "danger");
  assert.equal(statusBadgeTone("delivery_failed"), "danger");
  assert.equal(statusBadgeTone("returned"), "danger");
  assert.equal(statusBadgeTone("unknown_status"), "neutral");
});

test("every OrderStatus has a localized AR and EN label", () => {
  for (const status of ALL_ORDER_STATUSES) {
    const ar = statusLabel("ar", status);
    const en = statusLabel("en", status);
    assert.ok(ar.length > 0 && ar !== status, `Missing AR label for ${status}`);
    assert.ok(en.length > 0 && en !== status, `Missing EN label for ${status}`);
  }
  assert.equal(statusLabel("ar", "confirmed"), "تم التأكيد");
  assert.equal(statusLabel("en", "confirmed"), "Confirmed");
  assert.equal(statusLabel("ar", "delivered"), "تم التسليم");
  assert.equal(statusLabel("en", "cancelled"), "Cancelled");
});

test("every RefundStatus and destination has a localized AR and EN label and badge tone", () => {
  assert.equal(refundStatusBadgeTone("pending"), "warning");
  assert.equal(refundStatusBadgeTone("succeeded"), "success");
  assert.equal(refundStatusBadgeTone("failed"), "danger");
  assert.equal(refundStatusBadgeTone("other"), "neutral");

  for (const status of ALL_REFUND_STATUSES) {
    const ar = refundStatusLabel("ar", status);
    const en = refundStatusLabel("en", status);
    assert.ok(ar.length > 0 && ar !== status, `Missing AR refund label for ${status}`);
    assert.ok(en.length > 0 && en !== status, `Missing EN refund label for ${status}`);
  }

  for (const dest of ["wallet", "original"] as const) {
    assert.notEqual(refundDestinationLabel("ar", dest), dest);
    assert.notEqual(refundDestinationLabel("en", dest), dest);
  }
});

test("every ComplaintStatus, type and refund destination has a localized AR and EN label and badge tone", () => {
  assert.equal(complaintStatusBadgeTone("open"), "warning");
  assert.equal(complaintStatusBadgeTone("in_review"), "info");
  assert.equal(complaintStatusBadgeTone("resolved"), "success");
  assert.equal(complaintStatusBadgeTone("rejected"), "danger");
  assert.equal(complaintStatusBadgeTone("other"), "neutral");

  for (const status of ALL_COMPLAINT_STATUSES) {
    const ar = complaintStatusLabel("ar", status);
    const en = complaintStatusLabel("en", status);
    assert.ok(ar.length > 0 && ar !== status, `Missing AR complaint status for ${status}`);
    assert.ok(en.length > 0 && en !== status, `Missing EN complaint status for ${status}`);
  }

  for (const type of ALL_COMPLAINT_TYPES) {
    const ar = complaintTypeLabel("ar", type);
    const en = complaintTypeLabel("en", type);
    assert.ok(ar.length > 0 && ar !== type, `Missing AR complaint type for ${type}`);
    assert.ok(en.length > 0 && en !== type, `Missing EN complaint type for ${type}`);
  }

  for (const dest of ["card", "wallet"] as const) {
    assert.notEqual(complaintRefundDestinationLabel("ar", dest), dest);
    assert.notEqual(complaintRefundDestinationLabel("en", dest), dest);
  }
});

test("an order with no online payment says how it is paid", () => {
  assert.equal(paymentStatusLabel("ar", "cod", null), "الدفع عند الاستلام");
  assert.equal(paymentStatusLabel("ar", "wallet", null), "من المحفظة بالكامل");
  assert.equal(paymentStatusLabel("en", "wallet", null), "Paid in full from wallet");
  assert.equal(paymentStatusLabel("en", "mada", "captured"), "Paid");
});

test("polling stops on final statuses or hidden tab", () => {
  assert.equal(isFinalOrderStatus("delivered"), true);
  assert.equal(isFinalOrderStatus("collected"), true);
  assert.equal(isFinalOrderStatus("cancelled"), true);
  assert.equal(isFinalOrderStatus("returned"), true);
  assert.equal(isFinalOrderStatus("preparing"), false);
  assert.equal(isFinalOrderStatus("out_for_delivery"), false);

  assert.equal(orderPollInterval("preparing", true), 30_000);
  assert.equal(orderPollInterval("preparing", false), false);
  assert.equal(orderPollInterval("delivered", true), false);
  assert.equal(orderPollInterval("cancelled", true), false);
  assert.equal(orderPollInterval(undefined, true), false);

  assert.equal(notificationsPollInterval(true, true), 60_000);
  assert.equal(notificationsPollInterval(true, false), false);
  assert.equal(notificationsPollInterval(false, true), false);
});

test("buildOrderTimeline builds done, current, and upcoming steps for delivery", () => {
  const { steps, current } = buildOrderTimeline("en", {
    status: "preparing",
    fulfilment: "delivery",
    history: [
      { to: "confirmed", at: "2026-12-21T08:00:00.000Z" },
      { to: "preparing", at: "2026-12-21T09:00:00.000Z" },
    ],
  });
  assert.equal(current, 1);
  assert.equal(steps[0].state, "done");
  assert.ok(steps[0].time);
  assert.equal(steps[1].state, "current");
  assert.equal(steps[2].state, "upcoming");
  assert.equal(steps[steps.length - 1].title, "Delivered");
});

test("buildOrderTimeline marks cancelled status as error and omits upcoming steps", () => {
  const { steps, current } = buildOrderTimeline("ar", {
    status: "cancelled",
    fulfilment: "pickup",
    history: [
      { to: "new", at: "2026-12-21T08:00:00.000Z" },
      { to: "cancelled", at: "2026-12-21T08:15:00.000Z" },
    ],
  });
  assert.equal(current, 1);
  assert.equal(steps.length, 2);
  assert.equal(steps[1].state, "error");
  assert.equal(steps[1].title, "تم الإلغاء");
});

test("buildApiOrderTimeline uses API labels in both languages and marks errors", () => {
  const entries = [
    {
      at: "2026-12-21T08:00:00.000Z",
      kind: "status_changed" as const,
      labelAr: "تم تأكيد الطلب",
      labelEn: "Order confirmed",
      amountHalalas: null,
      actorName: null,
    },
    {
      at: "2026-12-21T08:05:00.000Z",
      kind: "payment_failed" as const,
      labelAr: "فشل الدفع بالبطاقة",
      labelEn: "Card payment failed",
      amountHalalas: 147500,
      actorName: null,
    },
  ];

  const ar = buildApiOrderTimeline("ar", entries, "preparing");
  assert.equal(ar.steps.length, 2);
  assert.equal(ar.steps[0].title, "تم تأكيد الطلب");
  assert.equal(ar.steps[0].state, "done");
  assert.ok(ar.steps[1].title.includes("فشل الدفع بالبطاقة"));
  assert.equal(ar.steps[1].state, "error");

  const en = buildApiOrderTimeline("en", entries, "preparing");
  assert.equal(en.steps[0].title, "Order confirmed");
  assert.ok(en.steps[1].title.includes("Card payment failed"));
});

test("an order moves along five stops, and a stopped order has no place on them", () => {
  const stops = (["new", "confirmed", "preparing", "out_for_delivery", "delivered"] as const).map((s) => trackStage(s));
  assert.deepEqual(stops, [1, 2, 3, 4, 5]);
  assert.equal(trackStage("ready"), 3);
  assert.equal(trackStage("ready", true), 4);
  for (const status of ["cancelled", "delivery_failed", "returned"]) assert.equal(trackStage(status), undefined);
});

test("a cancelled order says why in words, never as a code", () => {
  assert.equal(cancelReasonText("ar", "changed_mind"), "غيّرت رأيي");
  assert.equal(cancelReasonText("en", "payment_expired"), "The payment window ended");
  assert.equal(cancelReasonText("ar", "المتجر لا يستطيع تنفيذ الطلب"), "المتجر لا يستطيع تنفيذ الطلب");
  assert.equal(cancelReasonText("ar", "some_new_code"), null);
  assert.equal(cancelReasonText("ar", null), null);
});
