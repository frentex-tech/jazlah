# Registry: payments

- **PaymentIntegrationModule** — `src/integrations/payments/` — provider-neutral payment port and deterministic fake. PAYMENT_PROVIDER selects new attempts. Existing attempts resolve the provider from the payment row. No failover. Tests use the fake and override token in `src/integrations/payments/testing.ts`. [whole folder: one integration]
- **PaymentsModule** — `src/modules/payments/index.ts`, `src/modules/payments/domain/ports/payment-repository.port.ts` — payment attempt records, webhook events and late refunds. Exports the payment attempt type and the existing contract DTOs.

- **RefundCompletedEvent** — `src/modules/payments/domain/events/refund-completed.event.ts` — committed refund fact, exported through payments; its durable notification outbox write shares the refund transaction.
