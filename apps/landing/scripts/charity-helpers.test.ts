import { test } from "node:test";
import assert from "node:assert/strict";
import { charityCopy } from "../src/content/charity";
import { BffError } from "../src/client";
import {
  buildContributionBody,
  charityErrorMessage,
  hasMonthlyStats,
  isSafeHttpsUrl,
  isValidOnBehalfName,
  maxBuyableShares,
  sanitizeText,
  takenShares,
} from "../src/features/charity/helpers";
import { notificationTargetHref } from "../src/features/notifications/target";

test("hasMonthlyStats returns false when all figures are zero", () => {
  assert.equal(hasMonthlyStats(undefined), false);
  assert.equal(
    hasMonthlyStats({
      month: "2026-12",
      sharesCount: 0,
      sacrificesExecuted: 0,
      familiesServed: 0,
    }),
    false,
  );
  assert.equal(
    hasMonthlyStats({
      month: "2026-12",
      sharesCount: 5,
      sacrificesExecuted: 0,
      familiesServed: 0,
    }),
    true,
  );
});

test("maxBuyableShares caps at the smaller of remainingShares and maxSharesPerContribution", () => {
  assert.equal(
    maxBuyableShares({
      status: "open",
      remainingShares: 3,
      maxSharesPerContribution: 7,
    }),
    3,
  );
  assert.equal(
    maxBuyableShares({
      status: "open",
      remainingShares: 7,
      maxSharesPerContribution: 2,
    }),
    2,
  );
  assert.equal(
    maxBuyableShares({
      status: "full",
      remainingShares: 0,
      maxSharesPerContribution: 7,
    }),
    0,
  );
  assert.equal(
    maxBuyableShares({
      status: "executed",
      remainingShares: 0,
      maxSharesPerContribution: 7,
    }),
    0,
  );
});

test("takenShares never goes negative", () => {
  assert.equal(takenShares({ totalShares: 7, remainingShares: 3 }), 4);
  assert.equal(takenShares({ totalShares: 1, remainingShares: 2 }), 0);
});

test("buildContributionBody omits onBehalfOf for self and includes trimmed name for on_behalf", () => {
  const selfBody = buildContributionBody({
    sacrificeId: "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8",
    shares: 2,
    intention: "self",
    onBehalfOf: "should not be sent",
    paymentMethod: "mada",
    lang: "ar",
  });
  assert.equal("onBehalfOf" in selfBody, false);
  assert.equal(selfBody.channel, "web");
  assert.equal(selfBody.locale, "ar");

  const behalfBody = buildContributionBody({
    sacrificeId: "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8",
    shares: 1,
    intention: "on_behalf",
    onBehalfOf: "  والدي\u0000 رحمه الله  ",
    paymentMethod: "wallet",
    lang: "en",
  });
  assert.equal(behalfBody.onBehalfOf, "والدي رحمه الله");
  assert.equal(behalfBody.channel, "web");
  assert.equal(behalfBody.locale, "en");
});

test("sanitizeText and isValidOnBehalfName enforce 2..100 characters without NUL", () => {
  assert.equal(sanitizeText("  abc\u0000  "), "abc");
  assert.equal(isValidOnBehalfName(" "), false);
  assert.equal(isValidOnBehalfName("أ"), false);
  assert.equal(isValidOnBehalfName("أب"), true);
  assert.equal(isValidOnBehalfName("a".repeat(100)), true);
  assert.equal(isValidOnBehalfName("a".repeat(101)), false);
});

test("isSafeHttpsUrl allows only https URLs", () => {
  assert.equal(isSafeHttpsUrl("https://pay.example.com/session/1"), true);
  assert.equal(isSafeHttpsUrl("http://pay.example.com/session/1"), false);
  assert.equal(isSafeHttpsUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpsUrl(null), false);
});

test("charityErrorMessage maps charity-specific and rate-limit errors", () => {
  const sharesErr = new BffError("CHARITY_SHARES_UNAVAILABLE", 409, null, [], {
    remainingShares: 2,
  });
  assert.match(charityErrorMessage("en", sharesErr), /2 shares/);
  assert.match(charityErrorMessage("ar", sharesErr), /سهمان/);

  const zeroSharesErr = new BffError(
    "CHARITY_SHARES_UNAVAILABLE",
    409,
    null,
    [],
    { remainingShares: 0 },
  );
  assert.match(charityErrorMessage("en", zeroSharesErr), /No shares are available/);

  const rateErr = new BffError("RATE_LIMITED", 429, "45");
  assert.match(charityErrorMessage("en", rateErr), /45/);
  assert.match(charityErrorMessage("ar", rateErr), /45/);

  const methodErr = new BffError("PAYMENT_METHOD_NOT_AVAILABLE", 422, null);
  assert.match(charityErrorMessage("en", methodErr), /not available/i);
});

test("notificationTargetHref routes order and charity (when enabled) and returns null for campaign", () => {
  const id = "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8";
  assert.equal(
    notificationTargetHref("ar", { route: "order", id }, { charity: false }),
    `/ar/orders/${id}/`,
  );
  assert.equal(
    notificationTargetHref("en", { route: "charity", id }, { charity: true }),
    `/en/charity/${id}/`,
  );
  assert.equal(
    notificationTargetHref("en", { route: "charity", id }, { charity: false }),
    null,
  );
  assert.equal(
    notificationTargetHref("ar", { route: "campaign", id }, { charity: true }),
    null,
  );
  assert.equal(
    notificationTargetHref(
      "ar",
      { route: "charity", id: "../evil" },
      { charity: true },
    ),
    null,
  );
});

test("share counts follow Arabic number agreement", () => {
  const { sharesHint } = charityCopy.ar.detail;
  assert.match(sharesHint(1), /سهم واحد/);
  assert.match(sharesHint(2), /سهمان/);
  assert.match(sharesHint(5), /5 أسهم/);
  assert.match(sharesHint(12), /12 سهمًا/);
});
