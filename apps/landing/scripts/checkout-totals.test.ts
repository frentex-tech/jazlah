import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateCheckoutTotals,
  type PointsRules,
} from "../src/features/checkout/totals";
import { deliverTo } from "../src/features/customer/deliverTo";

const defaultPoints: PointsRules = {
  balancePoints: 10000,
  halalasPerPoint: 1,
  minimumRedeemPoints: 500,
  maxRedeemPercent: 50,
};

test("coupon only: subtracts coupon from items and keeps delivery fee", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 20000,
    discountHalalas: 2500,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: false,
    points: null,
    usePoints: false,
    walletEnabled: false,
    walletBalanceHalalas: 0,
    useWallet: false,
    selectedPaymentMethod: "card",
  });

  assert.equal(res.itemsAfterCouponHalalas, 17500);
  assert.equal(res.cartTotalHalalas, 19000);
  assert.equal(res.pointsToRedeem, 0);
  assert.equal(res.pointsDiscountHalalas, 0);
  assert.equal(res.totalAfterPointsHalalas, 19000);
  assert.equal(res.walletPaidHalalas, 0);
  assert.equal(res.walletAmountHalalas, 0);
  assert.equal(res.remainingHalalas, 19000);
  assert.equal(res.effectivePaymentMethod, "card");
});

test("points only: caps at maxRedeemPercent of items (never delivery fee) and rounds down", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 19999,
    discountHalalas: 0,
    deliveryFeeHalalas: 2000,
    loyaltyEnabled: true,
    points: {
      balancePoints: 50000,
      halalasPerPoint: 3,
      minimumRedeemPoints: 500,
      maxRedeemPercent: 33,
    },
    usePoints: true,
    walletEnabled: false,
    walletBalanceHalalas: 0,
    useWallet: false,
    selectedPaymentMethod: "mada",
  });

  // floor(19999 * 33 / 100) = 6599; floor(6599 / 3) = 2199
  assert.equal(res.orderMaxPoints, 2199);
  assert.equal(res.maxPoints, 2199);
  assert.equal(res.pointsToRedeem, 2199);
  assert.equal(res.pointsDiscountHalalas, 6597);
  // 19999 + 2000 - 6597 = 15402
  assert.equal(res.totalAfterPointsHalalas, 15402);
  assert.equal(res.remainingHalalas, 15402);
  assert.equal(res.walletAmountHalalas, 0);
  assert.equal(res.effectivePaymentMethod, "mada");
});

test("wallet only (partial): deducts wallet balance from total", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 20000,
    discountHalalas: 0,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: false,
    points: null,
    usePoints: false,
    walletEnabled: true,
    walletBalanceHalalas: 5000,
    useWallet: true,
    selectedPaymentMethod: "card",
  });

  assert.equal(res.totalAfterPointsHalalas, 21500);
  assert.equal(res.walletCanCoverAll, false);
  assert.equal(res.walletCoversAll, false);
  assert.equal(res.walletPaidHalalas, 5000);
  assert.equal(res.walletAmountHalalas, 5000);
  assert.equal(res.remainingHalalas, 16500);
  assert.equal(res.effectivePaymentMethod, "card");
});

test("all three with card: coupon -> points -> wallet -> card", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 20000,
    discountHalalas: 2000,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: true,
    points: {
      ...defaultPoints,
      balancePoints: 5000,
    },
    usePoints: true,
    walletEnabled: true,
    walletBalanceHalalas: 4500,
    useWallet: true,
    selectedPaymentMethod: "card",
  });

  // itemsAfterCoupon = 18000, orderMaxPoints = 9000, maxPoints = min(5000, 9000) = 5000
  assert.equal(res.itemsAfterCouponHalalas, 18000);
  assert.equal(res.cartTotalHalalas, 19500);
  assert.equal(res.pointsToRedeem, 5000);
  assert.equal(res.pointsDiscountHalalas, 5000);
  assert.equal(res.totalAfterPointsHalalas, 14500);
  assert.equal(res.walletPaidHalalas, 4500);
  assert.equal(res.walletAmountHalalas, 4500);
  assert.equal(res.remainingHalalas, 10000);
  assert.equal(res.effectivePaymentMethod, "card");
});

test("all three with cash (cod): coupon -> points -> wallet -> cod", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 20000,
    discountHalalas: 2000,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: true,
    points: {
      ...defaultPoints,
      balancePoints: 5000,
    },
    usePoints: true,
    requestedPoints: 2000,
    walletEnabled: true,
    walletBalanceHalalas: 3500,
    useWallet: true,
    selectedPaymentMethod: "cod",
  });

  assert.equal(res.pointsToRedeem, 2000);
  assert.equal(res.pointsDiscountHalalas, 2000);
  assert.equal(res.totalAfterPointsHalalas, 17500);
  assert.equal(res.walletPaidHalalas, 3500);
  assert.equal(res.walletAmountHalalas, 3500);
  assert.equal(res.remainingHalalas, 14000);
  assert.equal(res.effectivePaymentMethod, "cod");
});

test("wallet covering everything: uses paymentMethod wallet with no walletAmountHalalas", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 20000,
    discountHalalas: 2000,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: true,
    points: {
      ...defaultPoints,
      balancePoints: 5000,
    },
    usePoints: true,
    walletEnabled: true,
    walletBalanceHalalas: 15000,
    useWallet: true,
    selectedPaymentMethod: "card",
  });

  // totalAfterPoints = 19500 - 5000 = 14500 <= walletBalance 15000
  assert.equal(res.totalAfterPointsHalalas, 14500);
  assert.equal(res.walletCanCoverAll, true);
  assert.equal(res.walletCoversAll, true);
  assert.equal(res.walletPaidHalalas, 14500);
  assert.equal(res.walletAmountHalalas, 0);
  assert.equal(res.remainingHalalas, 0);
  assert.equal(res.effectivePaymentMethod, "wallet");
});

test("wallet covering everything directly via wallet method without points", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 10000,
    discountHalalas: 0,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: false,
    points: null,
    usePoints: false,
    walletEnabled: true,
    walletBalanceHalalas: 11500,
    useWallet: false,
    selectedPaymentMethod: "wallet",
  });

  assert.equal(res.walletCanCoverAll, true);
  assert.equal(res.walletCoversAll, true);
  assert.equal(res.walletPaidHalalas, 11500);
  assert.equal(res.walletAmountHalalas, 0);
  assert.equal(res.remainingHalalas, 0);
  assert.equal(res.effectivePaymentMethod, "wallet");
});

test("points ineligible reasons distinguish balance vs order cap", () => {
  const lowBalance = calculateCheckoutTotals({
    subtotalHalalas: 20000,
    discountHalalas: 0,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: true,
    points: { ...defaultPoints, balancePoints: 300 },
    usePoints: true,
    walletEnabled: false,
    walletBalanceHalalas: 0,
    useWallet: false,
  });
  assert.equal(lowBalance.canUsePoints, false);
  assert.equal(lowBalance.pointsIneligibleReason, "balance_below_minimum");
  assert.equal(lowBalance.pointsToRedeem, 0);

  const lowOrder = calculateCheckoutTotals({
    subtotalHalalas: 800,
    discountHalalas: 0,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: true,
    points: { ...defaultPoints, balancePoints: 10000 },
    usePoints: true,
    walletEnabled: false,
    walletBalanceHalalas: 0,
    useWallet: false,
  });
  // orderMaxPoints = floor(800 * 50 / 100) = 400 < 500
  assert.equal(lowOrder.canUsePoints, false);
  assert.equal(lowOrder.pointsIneligibleReason, "order_below_minimum");
  assert.equal(lowOrder.pointsToRedeem, 0);
});

test("flags off disable points and wallet completely", () => {
  const res = calculateCheckoutTotals({
    subtotalHalalas: 20000,
    discountHalalas: 0,
    deliveryFeeHalalas: 1500,
    loyaltyEnabled: false,
    points: defaultPoints,
    usePoints: true,
    requestedPoints: 5000,
    walletEnabled: false,
    walletBalanceHalalas: 50000,
    useWallet: true,
    selectedPaymentMethod: "wallet",
  });

  assert.equal(res.canUsePoints, false);
  assert.equal(res.pointsToRedeem, 0);
  assert.equal(res.pointsDiscountHalalas, 0);
  assert.equal(res.walletCanCoverAll, false);
  assert.equal(res.walletCoversAll, false);
  assert.equal(res.walletPaidHalalas, 0);
  assert.equal(res.walletAmountHalalas, 0);
  assert.equal(res.remainingHalalas, 21500);
  assert.equal(res.effectivePaymentMethod, null);
});

test("checkout delivers to the chosen address, then the default, and never outside coverage", () => {
  const home = { id: "home", isCovered: true, isDefault: true };
  const work = { id: "work", isCovered: true, isDefault: false };
  const far = { id: "far", isCovered: false, isDefault: false };
  assert.equal(deliverTo([home, work], "work", "home")?.id, "work");
  assert.equal(deliverTo([work, home], "", null)?.id, "home");
  assert.equal(deliverTo([home, work, far], "far", "work")?.id, "work");
  assert.equal(deliverTo([far], "far"), null);
});
