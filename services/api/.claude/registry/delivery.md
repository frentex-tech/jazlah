# Registry: Delivery

- **DeliveryModule** — `src/modules/delivery/index.ts` — four-layer shipments, manual courier actions, COD collection ledger/settlements, and rescheduling. Binds the orders transaction effect globally; integration/provider calls are deferred until commit.
- **ShipmentRepository** — `src/modules/delivery/domain/ports/shipment.repository.port.ts` — delivery-owned tables, keyset lists, append-only collections and atomic settlement membership.
- **Delivery rules** — `src/modules/delivery/domain/shipment-state-machine.ts`, `src/modules/delivery/domain/order-status-for-shipment.ts`, `src/modules/delivery/domain/shipment-statuses.constants.ts` — adjacent shipment moves and mapping to the orders state machine.

- **Delivery notifications** — `src/modules/delivery/application/assign-shipment.use-case.ts`, `src/modules/delivery/application/reschedule-delivery.use-case.ts` — write `courier_assigned` and `delivery_rescheduled` to `notifications.transactional` in their transaction (DLV-DSH-1); the copy's `{courierName}`/`{date}` are filled by `fillNotificationCopy` (`src/modules/notifications/domain/fill-notification-copy.ts`).
- **EnsureOrderShipmentUseCase** — `src/modules/delivery/application/ensure-order-shipment.use-case.ts` — exported composition boundary for #108: call only under the order lock and transaction, with the actual saved order. A new shipment copies the order's day and window (#772). Dispatch is deferred until commit.
- **ReadOrderCourierUseCase** — `src/modules/delivery/application/read-order-courier.use-case.ts` — the orders' `ORDER_COURIER_READER`: the courier on the order's active shipment.
- **ReadCodTotalsUseCase** — `src/modules/delivery/application/read-cod-totals.use-case.ts` — cash collected by couriers in Riyadh days and the part in settled COD settlements (`ShipmentRepository.codTotals`), for finance's COD report; type `CodTotals` in `domain/`.
- **ReadCollectedCashUseCase** — `src/modules/delivery/application/read-collected-cash.use-case.ts` — the cash couriers collected for an order (exported for refunds: what a delivered COD order paid).
