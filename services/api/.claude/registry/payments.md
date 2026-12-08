# Registry: payments

- **PaymentIntegrationModule** — `src/integrations/payments/` — provider-neutral payment port, the deterministic fake and the Geidea Checkout v2 provider (`providers/geidea.provider.ts`; registered when its credentials are set; DECISIONS.md, #77). PAYMENT_PROVIDER selects new attempts. Existing attempts resolve the provider from the payment row. No failover. Tests use the fake and override token in `src/integrations/payments/testing.ts`, which also exports the Geidea signing helpers for the e2e stub (`test/support/geidea-stub.ts`). [whole folder: one integration]
- **PaymentsModule** — `src/modules/payments/index.ts`, `src/modules/payments/domain/ports/payment-repository.port.ts` — payment attempt records, webhook events, late refunds and the append-only payment ledger (`payment_ledger_entries`, written by `move` on captured and refunded; #399). Exports the payment attempt type and the existing contract DTOs.

- **RefundCompletedEvent** — `src/modules/payments/domain/events/refund-completed.event.ts` — committed refund fact, exported through payments; its durable notification outbox write shares the refund transaction.
