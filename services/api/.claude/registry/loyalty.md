# Registry: Loyalty

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **LoyaltyModule** — `src/modules/loyalty/index.ts` — loyalty points (four layers): customer and admin routes, earning and reversal from the orders outbox (and taking points back on a refund that succeeded, `src/modules/loyalty/domain/refunded-points.ts`), hourly expiry, redeeming at checkout (behind the `loyalty` flag). Exports `AwardBonusPointsUseCase` and `GetLoyaltyTierMembersUseCase` too.
- **GetLoyaltyTierMembersUseCase** — `src/modules/loyalty/application/get-loyalty-tier-members.use-case.ts` — which of some customers are in a tier now (a campaign's tier segment).
- **AwardBonusPointsUseCase** — `src/modules/loyalty/application/award-bonus-points.use-case.ts` — credits an action's bonus once per reference, while the flag is on; joins the caller's transaction (charity's paid contribution).
- **ReadPointsToEarnUseCase** — `src/modules/loyalty/application/read-points-to-earn.use-case.ts` — the points amounts earn under today's rule, null while the flag is off; bound globally as the catalog's `PRODUCT_POINTS` (`pointsToEarn` on public products, LOY-API-1).
- **PricePointsRedemptionUseCase**, **RedeemOrderPointsUseCase** — `src/modules/loyalty/application/price-points-redemption.use-case.ts`, `src/modules/loyalty/application/redeem-order-points.use-case.ts` — exported for checkout: what points take off an order under the account lock, then their ledger entry against it (given back on cancel or return).
- **PointsLedgerRepository** — `src/modules/loyalty/domain/ports/points-ledger.repository.port.ts` — the insert-only ledger and the locked balance.
- **Points rules** — `src/modules/loyalty/domain/points-due-to-expire.ts` — what expires (spent soonest-expiring first); `src/modules/loyalty/domain/points-for-amount.ts`, `src/modules/loyalty/domain/balance-after.ts`, `src/modules/loyalty/domain/max-redeemable-points.ts` (the checkout cap).
