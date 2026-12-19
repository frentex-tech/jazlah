# Registry: Charity (Sahm Al-Khair)

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **CharityModule** — `src/modules/charity/index.ts` — Sahm Al-Khair (four layers): sacrifices split into shares, contributions paid online with a 15-minute hold or from the wallet in full (`CharityWallet`, `LedgerCharityWallet` on `RecordWalletMovementUseCase`), admin batches, rules and report; behind the `charity` flag (admin routes are not). Exports `ApplyCharityPaymentStatusUseCase`.
- **ApplyCharityPaymentStatusUseCase** — `src/modules/charity/application/apply-charity-payment-status.use-case.ts` — a verified provider status on a contribution's payment (the payments webhook in orders routes payments with `charityContributionId` here): paid, late capture refunded, failed; fills the batch and opens the next.
- **Share rules** — `src/modules/charity/domain/remaining-shares.ts`, `src/modules/charity/domain/assert-shares-available.ts` — shares on sale are total less paid less live holds; computed at read time, so an ended hold frees itself.
- **CharityMaintenanceProcessor**, **CharityScheduler** — `src/modules/charity/charity-maintenance.processor.ts`, `src/modules/charity/charity.scheduler.ts` — every minute, fails contributions whose hold ended and cancels their unfinished payment.
- **closeSacrificeIfFull** — `src/modules/charity/application/close-sacrifice-if-full.ts` — marks a batch full when paid shares complete it and opens the next; shared by the card capture and the wallet payment.
