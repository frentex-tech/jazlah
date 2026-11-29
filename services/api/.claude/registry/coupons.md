# Registry: Coupons

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **CouponsModule** — `src/modules/coupons/index.ts` — coupons (four layers): the admin routes (audited) and the engine; exports `ValidateCouponUseCase`, `RedeemCouponUseCase` and the types `CouponCart`, `AppliedCoupon`, `CouponRedemptionRequest` for the cart and checkout.
- **ValidateCouponUseCase** — `src/modules/coupons/application/validate-coupon.use-case.ts` — what a code takes off a cart now, or its COUPON_* refusal; reads only.
- **RedeemCouponUseCase** — `src/modules/coupons/application/redeem-coupon.use-case.ts` — one order's use, in the order's transaction, under the coupon's row lock, limits and terms checked again.
- **CouponRepository** — `src/modules/coupons/domain/ports/coupon.repository.port.ts` — coupons and their uses (uses count orders not cancelled: `src/modules/coupons/infrastructure/live-redemptions.constants.ts`); Prisma and `InMemoryCouponRepository`.
- **Coupon rules** — `src/modules/coupons/domain/coupon-discount-of.ts` — the discount (scope, minimum, percent floor and cap, fixed cap); `src/modules/coupons/domain/assert-coupon-usable.ts`, `src/modules/coupons/domain/assert-within-limits.ts`, `src/modules/coupons/domain/assert-coupon-terms.ts`, `src/modules/coupons/domain/coupon-status-of.ts`.
