# Registry: Delivery

- **DeliveryModule** — `src/modules/delivery/index.ts` — four-layer shipments, manual courier actions, COD collection ledger/settlements, and rescheduling. Binds the orders transaction effect globally; integration/provider calls are deferred until commit.
- **ShipmentRepository** — `src/modules/delivery/domain/ports/shipment.repository.port.ts` — delivery-owned tables, keyset lists, append-only collections and atomic settlement membership.
- **Delivery rules** — `src/modules/delivery/domain/shipment-state-machine.ts`, `src/modules/delivery/domain/order-status-for-shipment.ts`, `src/modules/delivery/domain/shipment-statuses.constants.ts` — adjacent shipment moves and mapping to the orders state machine.

- **EnsureOrderShipmentUseCase** — `src/modules/delivery/application/ensure-order-shipment.use-case.ts` — exported composition boundary for #108: call only under the order lock and transaction, with the actual saved order. Dispatch is deferred until commit.
- **ReadOrderCourierUseCase** — `src/modules/delivery/application/read-order-courier.use-case.ts` — the orders' `ORDER_COURIER_READER`: the courier on the order's active shipment.
