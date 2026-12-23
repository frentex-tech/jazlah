export type CheckoutPaymentMethod =
  | "cod"
  | "mada"
  | "card"
  | "applepay"
  | "wallet";

export type PointsRules = {
  balancePoints: number;
  halalasPerPoint: number;
  minimumRedeemPoints: number;
  maxRedeemPercent: number;
};

export type PointsIneligibleReason =
  | "balance_below_minimum"
  | "order_below_minimum"
  | null;

export type CheckoutTotalsInput = {
  subtotalHalalas: number;
  discountHalalas: number;
  deliveryFeeHalalas: number;
  loyaltyEnabled: boolean;
  points?: PointsRules | null;
  usePoints: boolean;
  requestedPoints?: number | null;
  walletEnabled: boolean;
  walletBalanceHalalas: number;
  useWallet: boolean;
  selectedPaymentMethod?: CheckoutPaymentMethod | null;
};

export type CheckoutTotals = {
  subtotalHalalas: number;
  discountHalalas: number;
  itemsAfterCouponHalalas: number;
  deliveryFeeHalalas: number;
  cartTotalHalalas: number;
  orderMaxPoints: number;
  maxPoints: number;
  minPoints: number;
  canUsePoints: boolean;
  pointsIneligibleReason: PointsIneligibleReason;
  pointsToRedeem: number;
  pointsDiscountHalalas: number;
  totalAfterPointsHalalas: number;
  vatHalalas: number;
  walletCanCoverAll: boolean;
  walletCoversAll: boolean;
  walletPaidHalalas: number;
  walletAmountHalalas: number;
  remainingHalalas: number;
  effectivePaymentMethod: CheckoutPaymentMethod | null;
};

/**
 * Pure checkout totals calculation in exact server order:
 * 1. Coupon (on items subtotal, never on delivery fee)
 * 2. Loyalty points (on items after coupon, never on delivery fee)
 * 3. Wallet (on total after points; full payment uses method "wallet" with no walletAmountHalalas)
 * 4. Remaining by card or cash
 *
 * All money values are integer halalas.
 */
export function calculateCheckoutTotals(
  input: CheckoutTotalsInput,
): CheckoutTotals {
  const subtotalHalalas = Math.max(0, Math.trunc(input.subtotalHalalas));
  const discountHalalas = Math.max(
    0,
    Math.min(subtotalHalalas, Math.trunc(input.discountHalalas)),
  );
  const itemsAfterCouponHalalas = subtotalHalalas - discountHalalas;
  const deliveryFeeHalalas = Math.max(0, Math.trunc(input.deliveryFeeHalalas));
  const cartTotalHalalas = itemsAfterCouponHalalas + deliveryFeeHalalas;

  let orderMaxPoints = 0;
  let maxPoints = 0;
  let minPoints = 0;
  let canUsePoints = false;
  let pointsIneligibleReason: PointsIneligibleReason = null;
  let pointsToRedeem = 0;
  let pointsDiscountHalalas = 0;

  if (input.loyaltyEnabled && input.points) {
    const balancePoints = Math.max(0, Math.trunc(input.points.balancePoints));
    const halalasPerPoint = Math.max(
      0,
      Math.trunc(input.points.halalasPerPoint),
    );
    const minimumRedeemPoints = Math.max(
      0,
      Math.trunc(input.points.minimumRedeemPoints),
    );
    const maxRedeemPercent = Math.max(
      0,
      Math.min(100, Math.trunc(input.points.maxRedeemPercent)),
    );

    minPoints = minimumRedeemPoints;
    orderMaxPoints =
      halalasPerPoint > 0
        ? Math.floor(
            Math.floor((itemsAfterCouponHalalas * maxRedeemPercent) / 100) /
              halalasPerPoint,
          )
        : 0;
    maxPoints = Math.min(balancePoints, orderMaxPoints);

    if (maxPoints >= minimumRedeemPoints && maxPoints > 0) {
      canUsePoints = true;
      if (input.usePoints) {
        const raw =
          input.requestedPoints === null || input.requestedPoints === undefined
            ? maxPoints
            : Math.trunc(input.requestedPoints);
        pointsToRedeem = Math.max(
          minimumRedeemPoints,
          Math.min(maxPoints, raw),
        );
        pointsDiscountHalalas = pointsToRedeem * halalasPerPoint;
      }
    } else if (balancePoints < minimumRedeemPoints) {
      pointsIneligibleReason = "balance_below_minimum";
    } else {
      pointsIneligibleReason = "order_below_minimum";
    }
  }

  const totalAfterPointsHalalas = Math.max(
    0,
    cartTotalHalalas - pointsDiscountHalalas,
  );
  // VAT is 15% included in the total, round half up: floor((total * 15 + 57) / 115).
  const vatHalalas = Math.floor((totalAfterPointsHalalas * 15 + 57) / 115);

  const walletBalanceHalalas = input.walletEnabled
    ? Math.max(0, Math.trunc(input.walletBalanceHalalas))
    : 0;
  const walletCanCoverAll =
    input.walletEnabled &&
    totalAfterPointsHalalas > 0 &&
    walletBalanceHalalas >= totalAfterPointsHalalas;

  const selectedMethod =
    !input.walletEnabled && input.selectedPaymentMethod === "wallet"
      ? null
      : (input.selectedPaymentMethod ?? null);

  let walletCoversAll = false;
  let walletPaidHalalas = 0;
  let walletAmountHalalas = 0;
  let remainingHalalas = totalAfterPointsHalalas;
  let effectivePaymentMethod: CheckoutPaymentMethod | null = selectedMethod;

  if (input.walletEnabled) {
    const wantsFullWallet =
      selectedMethod === "wallet" || (input.useWallet && walletCanCoverAll);

    if (wantsFullWallet && walletCanCoverAll) {
      walletCoversAll = true;
      walletPaidHalalas = totalAfterPointsHalalas;
      walletAmountHalalas = 0;
      remainingHalalas = 0;
      effectivePaymentMethod = "wallet";
    } else if (
      input.useWallet &&
      walletBalanceHalalas > 0 &&
      walletBalanceHalalas < totalAfterPointsHalalas
    ) {
      walletCoversAll = false;
      walletPaidHalalas = walletBalanceHalalas;
      walletAmountHalalas = walletBalanceHalalas;
      remainingHalalas = totalAfterPointsHalalas - walletBalanceHalalas;
      if (effectivePaymentMethod === "wallet") {
        effectivePaymentMethod = null;
      }
    }
  }

  return {
    subtotalHalalas,
    discountHalalas,
    itemsAfterCouponHalalas,
    deliveryFeeHalalas,
    cartTotalHalalas,
    orderMaxPoints,
    maxPoints,
    minPoints,
    canUsePoints,
    pointsIneligibleReason,
    pointsToRedeem,
    pointsDiscountHalalas,
    totalAfterPointsHalalas,
    vatHalalas,
    walletCanCoverAll,
    walletCoversAll,
    walletPaidHalalas,
    walletAmountHalalas,
    remainingHalalas,
    effectivePaymentMethod,
  };
}
