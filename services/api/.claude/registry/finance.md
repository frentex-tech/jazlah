# Registry: Finance

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **FinanceModule** — `src/modules/finance/index.ts` — the stores' earnings (four layers, flag `finance`, permission `finance`): the admin finance pages and the vendor earnings routes (FIN-API-1, FIN-API-2); records order sales and refunds from the outbox (topics in `src/modules/finance/infrastructure/finance-topics.constants.ts`). Schedules weekly payouts every hour. Exports, unpaged for CSV exports: `ReadLedgerEntriesUseCase` (a store's entries within Riyadh days, oldest first), `ReadPayoutsUseCase` (payouts by status, store and the days their period ends), `GetSalesReportUseCase` (by day or store), `GetVatReportUseCase`; types `LedgerEntriesFilter`, `LedgerEntry`, `PayoutFilter`, `PayoutView`, `SalesReport`, `VatReport`.
- **ReadLedgerEntriesUseCase** — `src/modules/finance/application/read-ledger-entries.use-case.ts` — a store's ledger entries within Riyadh days, unpaged, oldest first.
- **ReadPayoutsUseCase** — `src/modules/finance/application/read-payouts.use-case.ts` — payouts kept by a `PayoutFilter`, unpaged, with store names and who paid them.
- **GetSalesReportUseCase** — `src/modules/finance/application/get-sales-report.use-case.ts` — sales without VAT net of refunds and commission per Riyadh day or per store, from the ledger.
- **GetVatReportUseCase** — `src/modules/finance/application/get-vat-report.use-case.ts` — output VAT per Riyadh day of orders delivered or collected (orders' `GetHandedOverVatUseCase`).
- **PayoutStatsModule** — `src/modules/finance/payout-stats.module.ts` — apart from FinanceModule (so the dashboard importing it keeps the API document's order), needs only the database; exports `CountPayoutsAwaitingApprovalUseCase`.
- **CountPayoutsAwaitingApprovalUseCase** — `src/modules/finance/application/count-payouts-awaiting-approval.use-case.ts` — every store's `scheduled` payouts counted (held and paid excluded).
