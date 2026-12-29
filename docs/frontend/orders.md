# Cart, checkout, payments and orders (Sprint 3)

The Sprint 3 contract: the cart, the days, placing an order, paying, the order shape, the operations settings, coupons and the wallet. Every route below is in `openapi.json` now. **Until its task lands, a route answers NOT_IMPLEMENTED (501) with `details.task`** (the task key), so build against the shapes and show "coming soon" on 501. ORD-API-2 now serves the vendor and admin transition routes. Each task keeps the shape it ships with; a change would come with a note here.

Money is integer halalas with VAT included. Days are Riyadh `yyyy-MM-dd`, times of day Riyadh `HH:mm`, instants ISO UTC.

## Routes, and the task that builds each

| Route | Task |
|---|---|
| `GET /v1/public/settings/client`, `GET /v1/admin/settings/operations`, `PATCH /v1/admin/settings/operations`, `PUT /v1/admin/settings/operations/pause` | SCH-API-1 (**live**: real answers, same shapes) |
| `GET /v1/customer/cart`, `DELETE /v1/customer/cart`, `POST /v1/customer/cart/items`, `PATCH /v1/customer/cart/items/{id}`, `DELETE /v1/customer/cart/items/{id}` | CRT-API-1 (**live**: real answers, same shapes; `coupon` stays null until CRT-API-3) |
| `POST /v1/customer/cart/merge` | CRT-API-1 (**live**: real answers, same shapes; see "The cart") |
| `PATCH /v1/customer/cart/fulfilment`, `GET /v1/customer/checkout/days` | SCH-API-2 (**live**: real answers, same shapes. Sprint 3: every cart counts as ready meat; `VENDOR_CLOSED`: a day the store closed itself, delivery and pickup alike; the pickup point's `hours` is null) |
| `GET /v1/admin/vendors/{id}/capacity`, `PUT /v1/admin/vendors/{id}/capacity`, `PUT /v1/admin/vendors/{id}/capacity/{date}`, `DELETE /v1/admin/vendors/{id}/capacity/{date}` | SCH-API-2 (**live**: real answers, same shapes; the vendor's daily limits count for its days and reservations from the next request; carcasses are counted from 0 until products carry an order type) |
| `GET /v1/vendor/schedule`, `PUT /v1/vendor/schedule`, `PUT /v1/vendor/schedule/days/{date}` | The store's own schedule (#859, **live**): the weekdays it does not work (0 Sunday to 6 Saturday), the orders it takes a day (never above `maxOrdersPerDay`, the admin's limit) and one day opened or closed against the week. Customers see it at once as `VENDOR_CLOSED` or `FULL`; booked orders stay. The admin capacity answer shows it as `vendorOrdersPerDay` and each day's `isVendorClosed` |
| `GET /v1/customer/wallet`, `GET /v1/customer/wallet/transactions`, `GET /v1/admin/customers/{id}/wallet`, `POST /v1/admin/customers/{id}/wallet/adjustments`, `GET /v1/admin/customers/{id}/wallet/transactions` | WAL-API-1 (**live** behind the `wallet` flag: FEATURE_DISABLED while it is off; paying with the wallet at checkout comes with #76) |
| `GET /v1/customer/checkout/payment-methods` without `orderId` | PAY-API-1's methods route (**live**: cash on delivery, the online methods when a provider is active, and while the `wallet` flag is on the real `walletBalanceHalalas` and a `wallet` item, `isAvailable: false` with `INSUFFICIENT_BALANCE` below the total; flag off: balance 0, no `wallet` item; an empty cart answers 200 with the online methods, the wallet against 0, `totalHalalas: 0` and no `cod`, for visit fees, animal deposits and Sahm Al-Khair, #1060) |
| `POST /v1/customer/orders/{id}/payments` (tag Customer checkout), `POST /v1/webhooks/payments/{provider}` | PAY-API-1 |
| `POST /v1/customer/orders` | ORD-API-1 (**live**, cash on delivery only: see "Paying") |
| `POST /v1/vendor/orders/{id}/transition`, `POST /v1/admin/orders/{id}/transition` | ORD-API-2 (**live**: state-machine guarded, with history and after-commit event) |
| `GET /v1/customer/orders`, `GET /v1/customer/orders/{id}`, `GET /v1/vendor/orders`, `GET /v1/vendor/orders/{id}`, `GET /v1/admin/orders`, `GET /v1/admin/orders/{id}` | ORD-API-3 |
| `POST /v1/customer/cart/coupon`, `DELETE /v1/customer/cart/coupon`, `GET /v1/admin/coupons`, `POST /v1/admin/coupons`, `GET /v1/admin/coupons/{id}`, `PATCH /v1/admin/coupons/{id}`, `GET /v1/admin/coupons/{id}/usage` | CRT-API-3 (**live**: real answers, same shapes) |

Not in Sprint 3: customer cancellation and admin cancellation/refund (CAN-API-1, Sprint 4), rescheduling (DLV-API-1), and the payment timeout job, payment webhook and late-capture handling. Rejecting a COD order under review is a move: the vendor or admin sends `{ "to": "cancelled", "note": "<reason>" }` to its transition route. The note is required; it is saved as both the history note and `cancelReason`.

## The order: one shape for every app

`OrderResponseDto` is the same for the customer app and the dashboard; lists use `OrderSummaryResponseDto` (its first fields).

- **List rows** (`OrderSummaryResponseDto`, customer, vendor and admin lists): `imageUrl` is the row's picture (the first line's product image as ordered, else the store logo when the order was placed, else null: show a placeholder); `itemNames` the names of the first lines (at most 3, in order) and `itemCount` the number of lines, so `itemCount - itemNames.length` is the "+N" ("نعيمي، حري +2"). The API always sends all three; the schema marks them optional only so clients built before them compile.

- **Number** `JZ-YYMMDD-XXXX`: the Riyadh date it was placed and a 4-digit sequence of that day.
- **Status:** `pending_payment`, `new` (cash on delivery waiting for review), `confirmed`, `preparing`, `ready`, `picked_up`, `out_for_delivery`, `delivered`, `collected` (pickup), `cancelled`, `delivery_failed`, `returned`.
- **Moves:** never work them out in the app. Each order answers `allowedTransitions` for the caller; send one of them to `…/transition`.
- **Money:** `subtotalHalalas`, `discountHalalas` (never on the delivery fee), `deliveryFeeHalalas`, `totalHalalas`, `vatHalalas` (round half up of total × 15 / 115).
- **Lines** (`items`): `name`, `imageUrl`, `size { id, approxWeightGrams, tag }`, `cutting { id, name } | null`, `packaging` (the enum value: `trays`, `bags`, `vacuum`, `none`; names are the app's), `exclusions [{ id, name }]`, `notes`, `quantity`, `unitPriceHalalas`, `totalHalalas`. Names are as when ordered.
- **Where:** `address` (the saved address's fields, copied when placed) for delivery, `pickupPoint { name, address, location, phone, hours }` for pickup; `window` is the delivery window (null for pickup). A saved address used by a non-final order has `isLocked: true`; edits and deletion return `ADDRESS_IN_USE`, while making it the default remains allowed. Deleting an address after its orders are final never changes their snapshots.
- **The store:** `vendor { id, name, phone, location, city }`: the customer's "call the store" and directions.
- **Payment:** `payment { method, status, paymentId, walletHalalas, walletRestoredHalalas, walletPaidHalalas, cardOrCashPaidHalalas, walletGivenBackHalalas, cardLast4 }`. Show `walletPaidHalalas` as the wallet part and `cardOrCashPaidHalalas` as the card or cash part (what the card captured, or the cash collected on a delivered or collected COD order; 0 before), and `walletGivenBackHalalas` (the wallet part given back after the order was paid: a store reject or a return) as a refund to the wallet (QA R-M-1). Never work them out from `walletHalalas` and `walletRestoredHalalas`: those add up every payment attempt, including declined ones that never paid. The admin CSV export uses the same three, with the wallet part given back included under refunded; `expiresAt` is reserved for the deferred payment-expiry task and is null in the COD-only API.
- **The customer:** `customer { id, name, phone }`; the phone is in full for admins and masked for the vendor.
- **The courier:** `courier { name, phone }`, the manual courier assigned to the delivery's shipment (`POST /v1/admin/shipments/{id}/assign` or `POST /v1/vendor/shipments/{id}/assign`); null until one is assigned, and for pickup. Filled on the order detail (`GET …/orders/{id}` of every app) and on the answers of the order actions (transition, cancel, refund, accept, start preparing, mark ready or collected, request courier), which equal that detail (QA J-1, K-2). A reschedule answers the shipment, not the order: read the order detail again after one.
- **Complaints:** `canComplain` (customer order detail and the cancel answer; false on the checkout answers and for other audiences; the list rows have no such field): true while the order is `delivered` or `collected`, now is within `complaintWindowHours` of its last delivery or collection (inclusive), `features.complaints` is on, and the order has no open complaint (`pending`). A new complaint is allowed once the previous one is resolved or rejected, while the window is still open (QA9 L-8); show «الإبلاغ عن مشكلة» only when it is true and read the detail again after sending one (#790).
- **History:** `history [{ from, to, actorType, note, at }]`, oldest first. `refunds` is empty until Sprint 4.
- **Eid al-Adha** (#131, Adha contract §4.6): `adha { slotId, slotStart, slotEnd, cancelUntil }` on every audience's order (detail, actions, placing and retrying payment), null for other orders; the list rows have no such field. Show «يمكنك الإلغاء حتى {cancelUntil formatted}». `canCancel` is false after `cancelUntil` (the slot's start minus the season's `cancelUntilHoursBefore`), and the customer's `GET /v1/customer/orders/{id}/cancellation-quote` and `POST /v1/customer/orders/{id}/cancel` answer `ADHA_CANCEL_WINDOW_CLOSED` (`details.cancelUntil`); the admin cancel is not bound by it.

## Admin board and export (ADM-DSH-2, #114)

- **Board:** `GET /v1/admin/orders/board?date=2026-12-20[&vendorId=…]` (`adminGetOrderBoard`): every order due on that fulfilment day (Riyadh), every store or one, in a column per status in the order of the status list above, empty columns included; each column oldest first, rows as `OrderSummaryResponseDto`. Not paged: one day's orders.
- **Export:** `GET /v1/admin/orders/export?from=…&to=…[&status=…][&vendorId=…][&lang=ar|en]` (`adminExportOrders`): the orders placed on those Riyadh days (at most 31 with both counted: 1 to 31 December passes, 1 December to 1 January is `VALIDATION_FAILED`, `maxRange` on `to`; `to` before `from` is `minRange`), oldest first, as `{ fileName, content }`. Save `content` as-is under `fileName` (`text/csv`): it starts with a UTF-8 BOM so Excel shows Arabic, has a header row and CRLF line ends. `lang` (`ar` when absent) picks the language of the header, the statuses, order types, fulfilment and payment methods (the dashboard's words) and the store's name (QA U-16). Columns: order number, placed at, status, store, customer, customer phone, order type, fulfilment, fulfilment date, payment method, items, then SAR amounts with 2 decimals that reconcile to the halala (QA M-13): subtotal, delivery fee, coupon discount, points discount, total (= subtotal + delivery − coupon − points), VAT (in the total), paid from wallet (what the wallet paid: a wallet part given back by a declined, cancelled or expired payment never paid, but one given back after the order was paid, on a reject or return, still counts here), paid by card or cash (total − wallet, once captured or, for cash on delivery, collected), refunded (succeeded refunds plus that wallet part given back after paying). So paid from wallet + paid by card or cash − refunded is what the order kept. Times are Riyadh `yyyy-MM-dd HH:mm`; the customer phone is local (`05XXXXXXXX`, QA P-9); any other cell starting with `=`, `+`, `-` or `@` is prefixed with `'` so a spreadsheet shows it as text, except a plain amount (`-15.00`).

## Eid al-Adha day picker, board and slaughter list (#131)

All behind `features.adha` (FEATURE_DISABLED otherwise); shapes exactly as the Adha contract §3.2 and §5.

- **Day picker:** `GET /v1/public/adha-season/days?vendorId=…[&productId=…]` (`publicListAdhaVendorDays`, no sign-in): each season day with its slots' `capacity`, `remaining` and `isAvailable` for that vendor (the same numbers checkout reserves against), the day's `isAvailable` (false when full, `phase` `closed` or past `cutoffs.adha`), and `cuts` with `available` and `unavailableReason`. Not cached: read it when the page opens. NOT_FOUND with no active season, a vendor not active, or a `productId` not among its visible Adha products.
- **Board:** `GET /v1/admin/adha-season/board[?vendorId=…]` (`adminGetAdhaBoard`, area `orders`): per day and slot `booked`, `capacity`, `percent`, `status` (`available` متاح, `almost_full` قارب على الامتلاء, `full` مكتمل), `byMeatType` and `vendors`. The client computes nothing; vendor names follow `Accept-Language`.
- **Slaughter list:** `GET /v1/admin/adha-season/days/{date}/export[?vendorId=…][&format=csv][&lang=ar|en]` (`adminExportAdhaDay`, area `orders`): `{ fileName, content }` like the orders export (save `content` as-is), one row per order line, by slot then order number; the store column only without `vendorId`. NOT_FOUND when `date` is not a season day.

## Realtime order notifications (#362)

The API's `/rt` socket.io namespace rides its own HTTP server: the handshake carries the caller's access token (the `Authorization` header or the `auth` payload — never the URL), verified exactly as the HTTP guard verifies it, and the server derives the one room the connection joins (`user:{id}`, `vendor:{id}`, `kitchen:{id}`, `admin:orders`) — a client never names a room, and the gateway handles no client message. A browser origin must be in `CORS_ORIGINS` exactly (non-browser clients send no `Origin`); with no list, every browser origin is refused.

Two events, both hints to re-read through the authorized HTTP routes — never order objects, addresses or phones:

| Event | Payload | Rooms |
|---|---|---|
| `order.created` | `{ orderId, vendorId }` | `vendor:{vendorId}`, `admin:orders` |
| `order.updated` | `{ orderId, status, at }` | `vendor:{vendorId}`, `admin:orders`, `user:{userId}` |
| `order.updated` on placement | `{ orderId }` | `user:{userId}` |

Publication follows the commit (`EventPublisher`'s after-commit, dropped on a rollback), so a notification describes a saved change and a failed transition publishes nothing. Delivery is not guaranteed: consumers refetch on reconnect/resume. Dashboard lists and details use a serialized 15-second HTTP fallback; mobile lists and details poll every 30 seconds only while disconnected. Current-page rows and the existing table row count refresh together. Admin overview KPIs are not implemented by this task.

See [realtime deployment requirements](../deploy/order-realtime.md) for origins, client configuration, proxy timeouts and the supported single-process topology.

The dashboard's server keeps one socket per panel session (its staff access token; the browser holds no socket credential) and relays to the browser over the existing server-sent `/api/{admin,vendor}/orders/events` stream: `order.created` as the summary the board consumes, `order.updated` as the ids-only hint (empty: a reconnect or the stream's own open — re-read). The app's `OrderSocket` follows the sign-in session, re-reads on each hint and reconnects with the fresh token after a refresh.

## Paying

- Place with `POST /v1/customer/orders`, header **`Idempotency-Key`** (a UUID made once per attempt; send it again on a retry of that attempt, with the same body, and the first success is answered again). The same key with a **different body** is `IDEMPOTENCY_KEY_REUSED` (422): make a new key. A refusal is not kept: fix it and send the same key.
- **Sprint 3 places cash on delivery only** (`paymentMethod: "cod"`, no `walletAmountHalalas`): any other method is `PAYMENT_METHOD_NOT_AVAILABLE`. The order starts as `new`; with `ops.cod.confirmation=auto`, placement moves it to `confirmed` through the state machine in the same transaction, as `system`, with a second history row. With `review` (the default), it stays `new`. `payment` is null. The server prices every line again: a price that moved since the customer accepted it is `PRICE_CHANGED` (`details.lineIds`, show the new price, PATCH the line to accept it), a line that can no longer be ordered `ITEM_UNAVAILABLE`. A customer with no full name gets `PROFILE_INCOMPLETE`: send them to the name step.
- The answer is `{ order, payment }`. When `payment.nextAction` is not null, open **`nextAction.redirectUrl`** (the provider's hosted page; on staging the fake provider's approve or decline page) in a web view; close it when it reaches **`nextAction.returnUrl`** (match scheme, host and path). **The result always comes from the server:** poll `GET /v1/customer/orders/{id}` every 2 s up to 60 s; paid once the status is neither `pending_payment` nor `cancelled`.
- `payment` is null for cash on delivery and wallet only (no payment record is made); `nextAction` is also null on any later read: read the order, not the payment.
- **One open payment per order** (PAY-API-1, not built): `POST /v1/customer/orders/{id}/payments` with the same method while the latest is still `initiated` answers that payment again; another method gets PAYMENT_IN_PROGRESS (`details.paymentId`). The webhook and duplicate/late-capture refund and alert are deferred to the payment follow-up.
- **Wallet:** `walletAmountHalalas` pays part with another method (0 to less than the total); with `paymentMethod: wallet` leave it out: the whole total is taken and the order is confirmed at once. Paying again sends `paymentMethod` too. If the online part fails, the wallet part comes back at once (`walletRestoredHalalas`) and the next attempt charges the whole total. Cash on delivery can take a wallet part too. A part as large as the total is `VALIDATION_FAILED` (`walletAmountHalalas`, `lessThanTotal`): send `paymentMethod: wallet` instead; a part beside `wallet` is `VALIDATION_FAILED` (`walletMethodTakesWholeTotal`). An unpaid order past its window gives its wallet part back within a minute even if nobody opens it. **Behind the `wallet` flag:** while it is off, `wallet` is `PAYMENT_METHOD_NOT_AVAILABLE` and any wallet part `FEATURE_DISABLED` (`details.feature` `wallet`).
- **Deferred from ORD-API-2:** the 15-minute payment timeout, expiry-on-read, payment webhook, and late-capture refund/alert. `expiresAt` remains null in the COD-only API until the payment task implements it.
- Cash on delivery lands as `new` (review) or `confirmed` (auto), from the settings.

## The cart

- One store per cart: another store's product is CART_VENDOR_MISMATCH (`details.vendorName`) until sent again with `replaceCart: true`.
- The ids it takes: `sizeId` (`sizes[].id`), `cuttingStyleId` (`cuttings[].cuttingStyleId`), `packaging` (the enum value), `exclusionItemIds` (`exclusions[].id`). Refusals follow the catalog's price function, in its order (see [catalog.md](catalog.md)).
- `issues` on a line block checkout: `PRICE_CHANGED` (PATCH the line with the same quantity to accept) and `ITEM_UNAVAILABLE` (remove it). A coupon that stopped applying is simply absent.
- Coupons (CRT-API-3): one per cart; the code in any case, answered upper case. A scoped coupon discounts only its stores' and categories' lines; percent rounds down to the halala and stops at `maxDiscountHalalas`; fixed stops at the eligible lines' total (a fixed coupon takes no `maxDiscountHalalas`: VALIDATION_FAILED `fixedHasNoCap`); never the delivery fee. A coupon checked on the cart is checked again when the order is placed: if it stopped applying since, placing answers its coupon code (back to the cart, which no longer shows it), and COUPON_NOT_APPLICABLE if an admin changed it since (the cart shows the new discount); if two orders race for its last use, one answers COUPON_LIMIT_REACHED. A cancelled order gives its use back. Demo codes on a seeded database: `JAZLA10` (10%, at most 50 SAR) and `FIX20` (20 SAR).
- Minimum order: compared with the subtotal before the discount; `minOrderRemainingHalalas`; `canCheckout`.
- Guest merge after sign-in: `POST /v1/customer/cart/merge` with a `mergeId` made once per guest cart; repeating it changes nothing and answers the first `replacedPreviousCart` and `skippedCount` with the cart as it is now. Prices are the server's. The same choice sums, capped at 99 (never refused); a cart of another store is replaced (`replacedPreviousCart`); a guest cart of several stores keeps the store of its first orderable line, the other lines are skipped; lines the catalog refuses are skipped too (`skippedCount` counts both). While orders are paused every merge is refused with ORDERING_PAUSED, a repeat of an already merged `mergeId` too: keep the `mergeId` and retry after ordering resumes.

## Days, settings and capacity

- `GET /v1/customer/checkout/days?method=` answers every day of the horizon from today (14 days: today to today + 13), each `isAvailable` or with `reason` (`PAST_CUTOFF`, `CLOSED`, `FULL`, `OUTSIDE_HORIZON`, `VENDOR_CLOSED`) and its `window`. It does not take an address: coverage is checked when the fulfilment is saved (ADDRESS_NOT_COVERED).
- **Eid al-Adha cart (#131):** the days are only the season's (`label`, `hijriDay` and `slots` `{ id, start, end, capacity, remaining, isAvailable }`; null/empty on other carts); extra reasons `CUT_NOT_ALLOWED`, `COOKING_NOT_ALLOWED`. `PATCH /v1/customer/cart/fulfilment` takes `slotId` (required for Adha: ADHA_SLOT_REQUIRED; ADHA_CUT_NOT_ALLOWED, ADHA_COOKING_NOT_ALLOWED, DAY_FULL `{ slotId, remaining }`), the cart answers `fulfilment.slot` `{ id, start, end }`. An Adha line never shares a cart (ADHA_CART_ISOLATED, resend with `replaceCart: true`). Cash on delivery is never offered for Adha. The admin Adha board counts orders (one cancelled after preparing drops off it) while checkout keeps that slot booked, so the board can show room where checkout answers `FULL`.
- Pickup hours: the chosen day's (`pickupPoint.hours`, and each day's `window`). The vendor sets its days off (`PUT /v1/vendor/schedule`); its hours within a day are not in this contract (an API gap, below).
- Settings: `PATCH /v1/admin/settings/operations` changes only the keys sent; the pause has its own route, `PUT /v1/admin/settings/operations/pause`. While paused, every cart change and checkout call answers ORDERING_PAUSED with the admin's message in `details`. The apps read `GET /v1/public/settings/client`.
- Capacity: a vendor's own daily limits (null: the platform's `defaultCapacity`) and one day's limits.

## Differences from the apps' mocks

Rename these when wiring; the document is the contract.

| Area | Mock | Contract |
|---|---|---|
| Order | `deliveryDate`, `addressSnapshot`, `pickupSnapshot`, `vatAmountHalalas` | `fulfilmentDate`, `address`, `pickupPoint`, `vatHalalas` |
| Order (mobile) | flat `vendorId`/`vendorName`, `walletAmount`, `paymentStatus`, no `*Halalas` | `vendor {…}`, `payment {…}`, `*Halalas` everywhere |
| Order lines | `size { name, weightGrams }`, `cut`, packaging name | `size { id, approxWeightGrams, tag }`, `cutting`, packaging enum |
| Refund | `to`, `at` | `destination`, `createdAt` |
| Cart | `replace`, `skipped`, `couponCode` | `replaceCart`, `skippedCount`, `coupon { code, discountHalalas }` |
| Payment methods | `options`, `available`, `tender` | `items`, `isAvailable`, `walletBalanceHalalas` |
| Days | `available` | `isAvailable` |
| Settings | `PUT` (partial), `capacity`, cut-off keys `ready_meat` | `PATCH`, `defaultCapacity`, keys `readyMeat`, `carcass`, `cooked`, `occasion`, `adha` |
| Coupon usage | `distinctUsers` | `distinctCustomers`; `firstOrderOnly` is not in the contract |
| Order list query | `method`, `date` | `paymentMethod`, `fulfilmentDate` |
| Status codes | `DAY_NOT_AVAILABLE`, `MIN_ORDER_NOT_MET` as the mocks answer | all 409 except a choice or a code that cannot work (options, method, address, coupon codes: 422); see [errors.md](errors.md) |
| Permission refusal | the mocks' own code | `PERMISSION_DENIED`, returned once ADM-API-1 (#111) adds permissions; no Sprint 3 route returns it yet |

## Not in this contract (API gaps)

- The vendor's weekly working hours (pickup's `VENDOR_CLOSED` uses them inside the API).
- Support contacts (phone, WhatsApp) in the client settings, instructions on the pickup point, and saved cards on the payment methods.
- The admin wallet credit takes an `Idempotency-Key` too: a double click credits once.
- A reschedule-days read and the Sprint 4 cancel, refund and reschedule routes.
