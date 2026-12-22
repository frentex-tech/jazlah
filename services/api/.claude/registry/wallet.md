# Registry: Wallet

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **WalletModule** — `src/modules/wallet/index.ts` — the customer wallet (four layers, flag `wallet`): balance, insert-only ledger, audited admin adjustments; exports `RecordWalletMovementUseCase`, `GetWalletUseCase` and the types `WalletMovement`, `RecordedMovement`, `WalletEntry`.
- **RecordWalletMovementUseCase** — `src/modules/wallet/application/record-wallet-movement.use-case.ts` — moves a balance once per cause (`referenceType`, `referenceId`) under the wallet row lock, in the caller's transaction; never below zero (WALLET_INSUFFICIENT). The one writer of the ledger: checkout, refunds and admin cancellation call it.
- **WalletRepository** — `src/modules/wallet/domain/ports/wallet.repository.port.ts` — wallets and their entries; `lockForWrite` makes the wallet if missing.
- **balanceAfter** — `src/modules/wallet/domain/balance-after.ts` — the never-negative rule.
- **LedgerOrderWallet** — `src/modules/wallet/infrastructure/ledger-order-wallet.ts` — binds the orders module's `ORDER_WALLET` on this ledger (`WalletModule` is global for that only); a take needs the `wallet` flag, a give-back never does.
- **LedgerOrderWalletEvents** — `src/modules/wallet/infrastructure/ledger-order-wallet-events.ts` — binds the orders module's `ORDER_WALLET_EVENTS`: an order's wallet part taken and given back, for its admin timeline (QA H-6).
