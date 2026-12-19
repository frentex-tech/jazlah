# Registry: Finance

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **FinanceModule** — `src/modules/finance/index.ts` — the stores' earnings (four layers, flag `finance`, permission `finance`): the admin finance pages and the vendor earnings routes (FIN-API-1, FIN-API-2); records order sales and refunds from the outbox (topics in `src/modules/finance/infrastructure/finance-topics.constants.ts`). Exports `ReadLedgerEntriesUseCase` (a store's entries within Riyadh days, oldest first, unpaged: CSV exports) and the types `LedgerEntriesFilter`, `LedgerEntry`.
- **ReadLedgerEntriesUseCase** — `src/modules/finance/application/read-ledger-entries.use-case.ts` — a store's ledger entries within Riyadh days, unpaged, oldest first.
