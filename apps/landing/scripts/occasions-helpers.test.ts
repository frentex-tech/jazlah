import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BffError } from "../src/client";
import {
  formatCarcassesCount,
  formatGuestsCount,
} from "../src/content/occasions";
import {
  derivePaymentReturnStateForPart,
  formatCountdown,
  hasAnyCooking,
  hasMixedCooking,
  isDaySelectable,
  isIncompatiblePair,
  isSafePaymentRedirectUrl,
  mapSubmitErrorToStep,
  occasionErrorMessage,
  onlinePaymentMethods,
  statusTone,
  totalCarcasses,
} from "../src/features/occasions/helpers";
import { contentLink } from "../src/features/shared/contentLink";
import { notificationTargetHref } from "../src/features/notifications/target";

describe("occasions helpers", () => {
  it("formats Arabic and English carcass and guest counts", () => {
    assert.equal(formatCarcassesCount("ar", 1), "ذبيحة واحدة");
    assert.equal(formatCarcassesCount("ar", 2), "ذبيحتان");
    assert.equal(formatCarcassesCount("ar", 3), "3 ذبائح");
    assert.equal(formatCarcassesCount("ar", 10), "10 ذبائح");
    assert.equal(formatCarcassesCount("ar", 11), "11 ذبيحة");
    assert.equal(formatCarcassesCount("en", 1), "1 carcass");
    assert.equal(formatCarcassesCount("en", 5), "5 carcasses");

    assert.equal(formatGuestsCount("ar", 1), "ضيف واحد");
    assert.equal(formatGuestsCount("ar", 2), "ضيفان");
    assert.equal(formatGuestsCount("ar", 6), "6 ضيوف");
    assert.equal(formatGuestsCount("ar", 60), "60 ضيف");
    assert.equal(formatGuestsCount("en", 1), "1 guest");
    assert.equal(formatGuestsCount("en", 60), "60 guests");
  });

  it("detects mixed cooking and any cooking", () => {
    assert.equal(hasAnyCooking([{ cookDishId: null }]), false);
    assert.equal(hasAnyCooking([{ cookDishId: "dish-1" }]), true);
    assert.equal(
      hasMixedCooking([{ cookDishId: "dish-1" }, { cookDishId: "dish-2" }]),
      false,
    );
    assert.equal(
      hasMixedCooking([{ cookDishId: null }, { cookDishId: null }]),
      false,
    );
    assert.equal(
      hasMixedCooking([{ cookDishId: "dish-1" }, { cookDishId: null }]),
      true,
    );
  });

  it("checks day selectability against needed carcasses", () => {
    assert.equal(totalCarcasses([{ quantity: 2 }, { quantity: 3 }]), 5);
    assert.equal(
      isDaySelectable({ date: "2027-01-11", status: "available", remaining: 5 }, 5),
      true,
    );
    assert.equal(
      isDaySelectable({ date: "2027-01-11", status: "available", remaining: 4 }, 5),
      false,
    );
    assert.equal(
      isDaySelectable({ date: "2027-01-12", status: "full", remaining: 0 }, 1),
      false,
    );
    assert.equal(
      isDaySelectable({ date: "2027-01-15", status: "closed", remaining: 0 }, 1),
      false,
    );
  });

  it("checks incompatible cutting and packaging pairs", () => {
    const product = {
      incompatiblePairs: [{ cuttingStyleId: "cut-1", packaging: "vacuum" as const }],
    };
    assert.equal(isIncompatiblePair(product, "cut-1", "vacuum"), true);
    assert.equal(isIncompatiblePair(product, "cut-1", "box"), false);
    assert.equal(isIncompatiblePair(product, null, "vacuum"), false);
  });

  it("validates payment redirect URLs", () => {
    assert.equal(isSafePaymentRedirectUrl("https://pay.example.test/s/1", false), true);
    assert.equal(isSafePaymentRedirectUrl("http://localhost:3000/pay", true), true);
    assert.equal(isSafePaymentRedirectUrl("http://localhost:3000/pay", false), false);
    assert.equal(isSafePaymentRedirectUrl("javascript:alert(1)", true), false);
    assert.equal(isSafePaymentRedirectUrl("http://evil.example/pay", true), false);
  });

  it("maps submit errors to the right step and field", () => {
    assert.deepEqual(
      mapSubmitErrorToStep(
        new BffError("OCCASION_COOKING_MIXED", 409, null, [], {
          lineIndex: 1,
        } as Record<string, unknown>),
      ),
      { step: 1, lineIndex: 1 },
    );
    assert.deepEqual(
      mapSubmitErrorToStep(new BffError("ADDRESS_NOT_COVERED", 422, null)),
      { step: 2, field: "addressId" },
    );
    assert.deepEqual(
      mapSubmitErrorToStep(new BffError("DAY_FULL", 409, null)),
      { step: 2, field: "eventDate" },
    );
    assert.deepEqual(
      mapSubmitErrorToStep(
        new BffError("VALIDATION_FAILED", 400, null, ["hostName"]),
      ),
      { step: 0, field: "hostName" },
    );
    assert.deepEqual(
      mapSubmitErrorToStep(
        new BffError("VALIDATION_FAILED", 400, null, ["lines.2.quantity"]),
      ),
      { step: 1, field: "lines.2.quantity", lineIndex: 2 },
    );
  });

  it("formats DAY_FULL differently for payment vs form", () => {
    const err = new BffError("DAY_FULL", 409, null);
    const payMsg = occasionErrorMessage("en", err, "payment");
    const formMsg = occasionErrorMessage("en", err, "form");
    assert.match(payMsg, /nothing was charged/i);
    assert.notEqual(payMsg, formMsg);
  });

  it("derives payment return state accurately for deposit, balance, and full", () => {
    assert.equal(
      derivePaymentReturnStateForPart(
        {
          status: "deposit_paid",
          payments: [
            {
              part: "deposit",
              status: "paid",
              amountHalalas: 90750,
              refundedHalalas: 0,
              method: "mada",
              paidAt: "2027-01-04T09:06:10.000Z",
              opensAt: null,
            },
            {
              part: "balance",
              status: "due",
              amountHalalas: 211750,
              refundedHalalas: 0,
              method: null,
              paidAt: null,
              opensAt: "2027-01-04T09:06:10.000Z",
            },
          ],
          allowedActions: ["pay_balance", "choose_cod_balance", "cancel"],
        },
        true,
        "balance",
      ),
      "failed",
    );

    assert.equal(
      derivePaymentReturnStateForPart(
        {
          status: "deposit_paid",
          payments: [
            {
              part: "deposit",
              status: "paid",
              amountHalalas: 90750,
              refundedHalalas: 0,
              method: "mada",
              paidAt: "2027-01-04T09:06:10.000Z",
              opensAt: null,
            },
            {
              part: "balance",
              status: "pending",
              amountHalalas: 211750,
              refundedHalalas: 0,
              method: "card",
              paidAt: null,
              opensAt: "2027-01-04T09:06:10.000Z",
            },
          ],
          allowedActions: ["cancel"],
        },
        true,
        "balance",
      ),
      "pending",
    );

    assert.equal(
      derivePaymentReturnStateForPart(
        {
          status: "scheduled",
          payments: [
            {
              part: "deposit",
              status: "paid",
              amountHalalas: 90750,
              refundedHalalas: 0,
              method: "mada",
              paidAt: "2027-01-04T09:06:10.000Z",
              opensAt: null,
            },
            {
              part: "balance",
              status: "paid",
              amountHalalas: 211750,
              refundedHalalas: 0,
              method: "card",
              paidAt: "2027-01-05T10:00:00.000Z",
              opensAt: "2027-01-04T09:06:10.000Z",
            },
          ],
          allowedActions: ["cancel"],
        },
        true,
        "balance",
      ),
      "paid",
    );
  });

  it("resolves online payment methods, countdown, status tones, CMS links, and notification targets", () => {
    assert.deepEqual(onlinePaymentMethods(["mada", "card", "cod"]), ["mada", "card"]);
    assert.equal(formatCountdown(3661_000), "01:01:01");
    assert.equal(statusTone("scheduled"), "success");
    assert.equal(statusTone("expired"), "danger");

    assert.deepEqual(
      contentLink("ar", { kind: "occasions", id: null, url: null }, { occasions: true }),
      { href: "/ar/occasions/", external: false },
    );
    assert.equal(
      contentLink("ar", { kind: "occasions", id: null, url: null }, { occasions: false }),
      null,
    );

    assert.equal(
      notificationTargetHref(
        "ar",
        { route: "occasion", id: "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b" },
        { charity: false, occasions: true },
      ),
      "/ar/occasions/0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b/",
    );
    assert.equal(
      notificationTargetHref(
        "ar",
        { route: "occasion", id: "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b" },
        { charity: false, occasions: false },
      ),
      null,
    );
  });
});
