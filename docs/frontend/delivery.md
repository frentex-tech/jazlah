# Manual delivery API

The manual delivery provider needs no external company credentials. `DELIVERY_PROVIDER=manual` is the default. #99 adds the real provider after the delivery API review.

An order transition to ready inserts its delivery shipment in the same transaction. Pickup and unpaid orders produce no shipments. Provider calls occur after commit. Ordinary shipment lists use `cursor`/`limit`, newest first, with optional filters that combine: `orderId`; `status`, comma-separated statuses (`assigned,in_transit`), any of them; `from` and `to`, the shipment's own delivery day in Riyadh (`yyyy-MM-dd`, both included; `from` after `to` is VALIDATION_FAILED). Each shipment's `deliveryDate` and `window` are the day and window it was made for. A reschedule cancels the old shipment, which keeps its old day, and makes a new shipment for the new day.

Both admin and vendor audiences have:

- `GET /v1/admin/shipments` and `GET /v1/vendor/shipments` (own vendor only).
- `GET /v1/admin/shipments/{id}` and `GET /v1/vendor/shipments/{id}`.
- `POST /v1/admin/shipments/{id}/assign` and `POST /v1/vendor/shipments/{id}/assign`, with `courierName`, `courierPhone` in Saudi international format.
- `POST /v1/admin/shipments/{id}/status` and `POST /v1/vendor/shipments/{id}/status`, with `status`.

Use assign first, then picked_up, in_transit, delivered (or failed). Duplicate assignments/statuses are idempotent. Only admins retry failed to in_transit or mark returned. Cancellation cancels the shipment only; it does not cancel a paid order or issue refunds. Unknown and cross-vendor IDs both return NOT_FOUND. Invalid moves return CONFLICT or ORDER_TRANSITION_NOT_ALLOWED. A vendor token must contain its organisation ID and pass the suspension guard.

`POST /v1/admin/orders/{id}/reschedule` accepts `date`, a different available Riyadh day. Only ready or delivery_failed delivery orders qualify: ORDER_NOT_RESCHEDULABLE (409, `details.status`, `details.fulfilment`) otherwise, and RESCHEDULE_SAME_DAY (409) for the order's current day. It transfers capacity and replaces the shipment, preserving the order status; the admin handles the retry. DAY_FULL and DAY_NOT_AVAILABLE follow existing scheduling rules. An Adha order also sends `slotId`, a slot of the new day (ADHA_SLOT_REQUIRED otherwise); its days carry `slots` as the checkout days, and the season's last booking day does not bind admins. Staff with `orders` or `delivery` can reschedule. `GET /v1/admin/orders/{id}/reschedule-days` (same permissions) answers `items`, the days to offer, by the same rules the reschedule applies and without the order's current day: each has `date`, `isAvailable`, `reason` (`FULL`, `CLOSED`, `PAST_CUTOFF`, `OUTSIDE_HORIZON`) and `window`, as the checkout days. It returns no order details, and gives ORDER_NOT_RESCHEDULABLE and NOT_FOUND as the reschedule does.

`GET /v1/admin/cod/outstanding` returns the reconciliation report (`items`, `totalHalalas`). A delivered COD shipment records its full cash amount once. Pending settlement batches remain outstanding until receipt is confirmed.

`POST /v1/admin/cod/settlements` accepts `provider`, unique `reference`, free-text `period`, and 1–500 unique `shipmentIds`. The server computes the exact integer-halalas total. Only delivered, collected COD shipments of that provider can be selected; a shipment can belong to only one batch. Conflicts return CONFLICT.

`POST /v1/admin/cod/settlements/{id}/settle` confirms receipt idempotently. It removes those collections from outstanding without editing their amounts.

No real delivery webhook endpoint is exposed by manual mode. Provider raw data is never included in shipment responses. Order status changes continue through the existing transition path and its existing events. Two delivery actions also notify the customer (push and inbox, both opening the order: `data.route: "order"`, `data.id`): assigning a courier (type `courier_assigned`, «تم تعيين المندوب {name} لطلبك», once per courier assigned) and rescheduling the delivery (type `delivery_rescheduled`, «تغيّر موعد توصيل طلبك إلى {date}», the date written out in Riyadh time, «الأربعاء 23 ديسمبر» / "Wednesday 23 December"). Neither sends an SMS.

A delivery order cannot progress to picked_up, out_for_delivery, delivered, delivery_failed or returned without an active shipment. ORDER_SHIPMENT_REQUIRED (409) rejects the whole order transition, including its history. After shipment cancellation, use the existing admin reschedule path to create a replacement before progressing.
