import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildOrderTimeline,
  isFinalOrderStatus,
  notificationsPollInterval,
  orderPollInterval,
  statusBadgeTone,
  statusLabel,
} from "../src/features/orders/status";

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

test("statusLabel returns localized AR and EN labels", () => {
  assert.equal(statusLabel("ar", "confirmed"), "تم التأكيد");
  assert.equal(statusLabel("en", "confirmed"), "Confirmed");
  assert.equal(statusLabel("ar", "delivered"), "تم التسليم");
  assert.equal(statusLabel("en", "cancelled"), "Cancelled");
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
