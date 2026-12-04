# Registry: Delivery integration

- **DeliveryIntegrationModule** — `src/integrations/delivery/` — vendor-neutral delivery port; `DELIVERY_PROVIDER` selects new shipments (manual default), recorded provider selects later operations; no fallback. Manual provider performs no network calls and refuses webhooks. `testing.ts` exports `FakeDeliveryProvider`. [whole folder: one integration]
