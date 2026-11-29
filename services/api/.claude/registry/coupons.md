# Registry: Coupons

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **CouponsModule** — `src/modules/coupons/index.ts` — coupons (CRUD-shaped): the admin routes (`CouponsService`, audited) and the engine; exports `CouponService` and the types `CouponCart`, `AppliedCoupon`, `CouponRedemptionRequest` for the cart and checkout.
- **CouponService** — `src/modules/coupons/coupon.service.ts` — `validate(cart, userId)` (what a code takes off now, or its COUPON_* refusal) and `redeem(request)` (in the order's transaction, under the coupon's row lock, limits checked again).
- **Coupon rules** — `src/modules/coupons/coupon-discount-of.ts` — the discount (scope, minimum, percent floor and cap, fixed cap); `src/modules/coupons/assert-coupon-usable.ts`, `src/modules/coupons/assert-within-limits.ts`, `src/modules/coupons/assert-coupon-terms.ts`, `src/modules/coupons/coupon-status-of.ts`; uses counted by `src/modules/coupons/live-redemptions.constants.ts` (orders not cancelled).
