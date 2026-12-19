# Registry: Refunds

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **RefundsModule** — `src/modules/refunds/index.ts` — refunds of orders (four layers, flag `cancellation` on its routes): `order_refunds`, the customer and admin cancel routes and the quote, the card-refunds job; global to bind orders' `ORDER_CANCELLATIONS`; exports `RefundOrderUseCase`, `SumRefundsUseCase`.
- **RefundOrderUseCase** — `src/modules/refunds/application/refund-order.use-case.ts` — one refund of an order to `card` or `wallet`, once per idempotency key, under the order lock (REFUND_EXCEEDS_PAID); the wallet through `RecordWalletMovementUseCase` at once, the card `pending`.
- **SumRefundsUseCase** — `src/modules/refunds/application/sum-refunds.use-case.ts` — the refunds not failed made in a range, for KPIs net of refunds.
- **CancelOrderUseCase** — `src/modules/refunds/application/cancel-order.use-case.ts` — customer (before preparing) or admin (until delivery) cancelling with a refund, split by `splitRefund`, then the `refunding` transition; `QuoteOrderCancellationUseCase` beside it.
- **Refundable** — `src/modules/refunds/domain/refundable-of.ts` — what can still be refunded (captured payment and wallet part minus refunds not failed; one card refund per payment), read by `ReadRefundableUseCase`.
- **SendCardRefundsUseCase** — `src/modules/refunds/application/send-card-refunds.use-case.ts` — the card-refunds job (`card-refunds.processor.ts`, `.scheduler.ts`, every minute): pending card refunds to the provider that took the payment, `refund_completed` through the outbox.
- **RefundRepository** — `src/modules/refunds/domain/ports/refund.repository.port.ts` — `order_refunds`; Prisma and `InMemoryRefundRepository`; `RefundsOrderCancellations` (`infrastructure/`) binds orders' port.
- **ListOrderRefundsUseCase** — `src/modules/refunds/application/list-order-refunds.use-case.ts` — an order's refunds for the detail, each `overdue` (`src/modules/refunds/domain/is-refund-overdue.ts`: a card refund pending over 24 hours); a refused card refund is also audited once (`refunds.card_refund.refused`).
