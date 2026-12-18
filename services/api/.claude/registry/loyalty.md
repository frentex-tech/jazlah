# Registry: Loyalty

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **LoyaltyModule** — `src/modules/loyalty/index.ts` — loyalty points (four layers): customer and admin routes, earning and reversal from the orders outbox, hourly expiry. Exports `AwardBonusPointsUseCase`.
- **AwardBonusPointsUseCase** — `src/modules/loyalty/application/award-bonus-points.use-case.ts` — credits an action's bonus once per reference, while the flag is on; joins the caller's transaction (charity's paid contribution).
- **PointsLedgerRepository** — `src/modules/loyalty/domain/ports/points-ledger.repository.port.ts` — the insert-only ledger and the locked balance.
- **Points rules** — `src/modules/loyalty/domain/points-due-to-expire.ts` — what expires (spent soonest-expiring first); `src/modules/loyalty/domain/points-for-amount.ts`, `src/modules/loyalty/domain/balance-after.ts`.
