# Occasions contract (#121 OCC-API-1, #122 OCC-API-2)

The API contract for occasion requests (ذبائح المناسبات). The dashboard (#123), mobile (#124) and the test plan (#136) build against this file. Rules: `docs/delivery/v11-part3-playbook.md`. After this file merges, a change needs the manager's OK and an edit to this file in the API PR.

Conventions, as in the rest of the API:
- Money is integer halalas, and prices include 15% VAT.
- `vatHalalas` = round half up of total × 15 / 115 (`VAT_IN_GROSS`). It is informational and never added on top.
- Dates are Riyadh days (`yyyy-MM-dd`). Timestamps are UTC ISO strings. Clients format both in Riyadh time.
- Errors are `{ code, message, details?, requestId }`. Validation is `400 VALIDATION_FAILED` with `details: [{ field, constraints }]`, one entry per bad field.
- Every action answers the full detail, the same body as the next `GET` for that audience.

## 1. The pieces

| Piece | What it is |
|---|---|
| Occasion type | A lookup: `wedding` (زواج), `aqiqah` (عقيقة), `funeral` (عزاء), `eid` (عزيمة عيد), `other` (أخرى). Seeded by the migration; no admin editing in this part. |
| Occasion request | `OC-1042`: a customer's ask for N carcasses on one event day. It has its own status (§3). There is **no draft on the server**: the estimate is computed and not stored, and `POST` creates the request already decided (`quoted` or `needs_quote`). |
| Line | One product × size × quantity, with optional cut, packaging, exclusions and cook dish. |
| Quote | The price the customer accepts. It is either automatic (the estimate) or set by an admin in the structured form `{carcassUnitHalalas, servicesHalalas, deliveryHalalas, note}`. |
| Order | `orderType: occasion`. It is created at the first payment and then follows the normal order states (no new `OrderStatus`). |
| Payments | Deposit + balance, or full. All of them are ordinary `Payment` rows on the **order** (§6). |

The seller is always the platform vendor (Jazlah): one seller per order. Only the products listed in `occasions.productIds` (settings) can be requested.

## 2. Flags and permissions

- Every endpoint below is gated by the `occasions` flag. Off → `404 FEATURE_DISABLED` with `details.feature: "occasions"`.
- Exception: `GET`/`PUT /v1/admin/occasions/settings` stays open, so the admin can set things up before launch (as charity and loyalty do).
- Jobs (expiry, reminders, balance due) run whatever the flag, so requests already made are not stranded.
- Clients hide every entry point while the flag is off: the Services tab tile, the CMS link `occasions`, the dashboard nav item, and the counts and badges.
- The products in `occasions.productIds` are ordinary catalog products, so they stay visible in the catalog whatever the flag. Occasions adds no `orderType` to products, and hides nothing in the catalog.
- Staff areas: the queue, the detail, quoting and rejecting are under `orders`; the settings are under `settings`. A staff member without the area gets `403 PERMISSION_DENIED`.
- Customer endpoints answer only the caller's own requests. Another customer's id → `404 NOT_FOUND`.

## 3. Request statuses

| Status | AR (client text) | EN | Meaning |
|---|---|---|---|
| `needs_quote` | بانتظار التسعير | Awaiting quote | An admin must price it |
| `quoted` | أُرسل العرض | Quote sent | The customer can accept until `quoteExpiresAt` |
| `accepted` | قُبل العرض | Quote accepted | Waiting for the first payment, which must come before `quoteExpiresAt` |
| `deposit_paid` | دُفع العربون | Deposit paid | The order exists and the balance is due by `balanceDueAt` |
| `scheduled` | مؤكد | Confirmed | Fully paid, or the balance is set to cash on delivery |
| `fulfilled` | تم التسليم | Delivered | The order was delivered or collected |
| `cancelled` | ملغي | Cancelled | See `cancelledBy` and `cancelReason` |
| `expired` | انتهى العرض | Quote expired | The quote passed `quoteExpiresAt` before the first payment |

The issue listed `draft` and `submitted`. Neither exists, by the manager's decision (no draft on the server).

### Transitions

| From | Action | To | Who |
|---|---|---|---|
| (none) | `POST /customer/occasions`, under the review thresholds | `quoted` (auto quote = estimate) | customer |
| (none) | `POST /customer/occasions`, over a threshold or with notes | `needs_quote` | customer |
| `needs_quote`, `expired` | `quote` | `quoted` | admin (`orders`) |
| `quoted` | `accept-quote` | `accepted` | customer |
| `quoted`, `expired` | `request-change {note}` | `needs_quote` (`reviewReason: change_request`) | customer |
| `quoted`, `accepted` | `quoteExpiresAt` passes with no captured payment | `expired`; a waiting order is cancelled and its carcasses released | system (job) |
| `accepted` | deposit captured | `deposit_paid` | system (webhook) |
| `accepted` | full payment captured | `scheduled` | system (webhook) |
| `deposit_paid` | balance captured, or `balanceMethod: cod` chosen | `scheduled` | system / customer |
| `accepted` | deposit captured with `depositPct` 100 (balance 0) | `scheduled` | system (webhook) |
| `deposit_paid`, `scheduled` | the order is delivered or collected | `fulfilled` | system (order event) |
| `needs_quote`, `quoted`, `accepted`, `expired` | `cancel` | `cancelled` (`cancelledBy: customer`), nothing to refund | customer |
| `deposit_paid`, `scheduled` | `cancel`, while the order is `new` or `confirmed` | `cancelled`, everything paid is refunded (§6.4) | customer |
| `needs_quote`, `quoted`, `accepted`, `expired` | `reject {reason}` | `cancelled` (`cancelledBy: admin`) | admin (`orders`) |
| any with an order | the order is cancelled (admin order cancel, or any other path), or returned after a failed delivery | `cancelled` (`cancelledBy` from the order's actor); a return keeps the carcasses counted (the day has passed) | system (order event) |

From `expired`, `quote` and `request-change` are allowed whether or not the request had an order: an order cancelled at expiry is unlinked then (`orderId: null`), and the next first payment makes a new one (OCC-F1).

An action not in the table → `409 OCCASION_ACTION_NOT_ALLOWED` with `details: { status, action }`. The one exception is an admin `quote` from a wrong status, which answers `409 QUOTE_NOT_ALLOWED` (the manager's code). `allowedActions[]` in the detail lists exactly the rows the caller can use now:
- Customer actions: `accept`, `request_change`, `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel`.
- Admin actions: `quote`, `reject`.

### Review rule (at `POST`)

The request goes to `needs_quote` when any of these holds:
- total carcasses > `reviewThresholdCarcasses` → `reviewReason: carcasses`
- estimate > `reviewThresholdHalalas` → `reviewReason: amount`
- customer `notes` is not empty → `reviewReason: notes` (`locationNote` does not count)

When several hold, the first in that order is reported. Otherwise the request is `quoted` at the estimate, with `quote.quotedBy: null`.

## 4. Money

### 4.1 Lines and estimate

- A line's unit price is `PricingService.priceLine`: size + cut extra + packaging extra.
- Cook extra (#126 KIT-API-1) is the dish's `extraPriceHalalas` × quantity, per animal.
- Cut, packaging and exclusions are **optional** on a line. When missing, the product's first cutting option and first packaging option are used, or none if the product has none, so the simple mobile form (chips) always prices.
- `estimateHalalas` = Σ line totals + `deliveryHalalas`. Delivery is the operations `deliveryFeeHalalas` for delivery and 0 for pickup. Services are 0 on an estimate.
- Until #126 merges, `cookDishId` is refused with `422 COOK_OPTION_INVALID`. After it merges, the cook extra is priced as above.

### 4.2 Admin quote

`POST /v1/admin/occasions/:id/quote {carcassUnitHalalas, servicesHalalas, deliveryHalalas, note}`:
- `quotedHalalas` = `carcassUnitHalalas` × total carcasses + Σ cook extras + `servicesHalalas` + `deliveryHalalas`. VAT is included.
- `carcassUnitHalalas` replaces the unit price of every line. Each line keeps its estimate price in `estimateUnitPriceHalalas`.
- Cook extras are priced by the kitchen as in 4.1, and the admin does not change them.
- `quoteExpiresAt` = now + `quoteValidityHours`. The same applies to an automatic quote.

### 4.3 Deposit and balance

- `[depositHalalas, balanceHalalas]` = `Money.splitByBasisPoints(quoted, [depositPct × 100, rest])`. The rounding is half up on the deposit, and the balance is the rest, so deposit + balance = quoted, always.
- `depositPct` is snapshotted when the request is quoted.
- `balanceDueAt` = 00:00 Riyadh on (event day − `balanceDueDaysBefore`). If that moment is already past when the deposit is captured, `balanceDueAt` = the capture time, so the balance is due at once.
- `balanceOpensAt` = the time the deposit is captured. The balance can be paid any time after the deposit.
- `balanceMethod`: `online` (mada/card before `balanceDueAt`) or `cod` (cash on delivery or at pickup). `cod` is allowed only while `ops.codEnabled`, `occasion` is in `ops.codAllowedOrderTypes`, and the balance is not above `ops.codMaxOrderHalalas`.
- Wallet: wallet tender is not offered for occasion payments in this part. A refund can still go to the wallet (§6.4) while the `wallet` flag is on.
- Points: occasion orders earn points on delivery like any order, on what was paid. Points can't be redeemed on a request.

### 4.4 Worked examples

The settings are the defaults (§9) unless the example says otherwise.

**Ex A: small, auto-quoted, delivery, cancelled after the balance and refunded to the wallet.** Settings change: operations `deliveryFeeHalalas` 2,500 (the seed is 0). No cook option: cook extra 0.

| | Halalas |
|---|---|
| 2 × نعيمي وسط: size 140,000 + cut (تقطيع ثلاجة) 5,000 + packaging `vacuum` 5,000 = unit 150,000 | 300,000 |
| Delivery (`deliveryFeeHalalas`) | 2,500 |
| **Estimate = quote** (2 carcasses ≤ 5, under 1,000,000, no notes → `quoted`) | **302,500** |
| VAT (302,500 × 15 / 115 = 39,456.52 → half up) | 39,457 |
| Deposit 30% | 90,750 |
| Balance | 211,750 |

Cancellation and refund at each stage:
- Before the first payment (`quoted`/`accepted`): refund 0. If a deposit was `initiated` and its capture arrives after the cancel, the existing late-capture path refunds it whole (`Refund` + ledger refund 90,750).
- After the deposit, order `confirmed`: `refundOnCancelHalalas` 90,750. It goes to the card as one `order_refunds` row on the deposit payment, or to the wallet (`refundTo: wallet`) as one `order_refund` movement.
- After the balance, order `confirmed`, `refundTo: wallet`: wallet +302,500 in one movement. The ledger shows 2 captures (90,750 + 211,750) and no card refund.
- Same stage, `refundTo: card`: two `order_refunds` rows, 211,750 on the balance payment and 90,750 on the deposit payment, each with its own ledger `refund` entry. The net is 0.
- After `preparing`: the customer can't cancel (`409 CANCEL_NOT_ALLOWED`, the existing order rule). An admin cancels the order with an amount from 0 to 302,500.
- Delivered, not cancelled: points are earned once on delivery as for any order. Points are worked out on the items only, as in today's code (delivery and services earn none). With 1 point a riyal, that is 3,000 points on the 300,000 of items.

**Ex B: large, admin quote, odd rounding, partial admin refund after slaughter.** No cook option: cook extra 0.

| | Halalas |
|---|---|
| 8 × حري كبير (8 > 5 → `needs_quote`, `reviewReason: carcasses`) | estimate shown, `quotedHalalas` null |
| Admin quote: `carcassUnitHalalas` 118,000 × 8 | 944,000 |
| `servicesHalalas` (ذبح وتقطيع وتغليف) | 49,567 |
| `deliveryHalalas` | 5,000 |
| **Quoted** | **998,567** |
| VAT (998,567 × 15 / 115 = 14,978,505 / 115 = 130,247.87 → half up) | 130,248 |
| Deposit 30% (299,570.1 → 299,570) | 299,570 |
| Balance | 698,997 |

Cancellation and refund at each stage:
- After `quoted`, admin `reject {reason}` → `cancelled` (`cancelledBy: admin`). Refund 0, and the customer gets a notification.
- After both payments, the admin moves the order to `out_for_delivery` and then cancels the order with `{refundHalalas: 500000}` (the field of the existing admin cancel DTO):
  - The card refunds go to the newest payment first: 500,000 on the balance payment (698,997 captured), and 0 on the deposit.
  - `refundableHalalas` left: 498,567.
  - Asking for 998,568 → `422 REFUND_EXCEEDS_PAID`.
  - Carcasses are not released (the day already happened).

**Ex C: cook option, delivery, 25% deposit, balance in cash.** Settings change: `depositPct` 25 and, as in Ex A, operations `deliveryFeeHalalas` 2,500. COD is already allowed for `occasion` by the seed. Cooking is delivery only (kitchens contract D-2).

| | Halalas |
|---|---|
| 3 × ماعز: unit 90,000 (size only, no cut options) | 270,000 |
| Cook «مندي» (#126): 6,000 per animal × 3 | 18,000 |
| Delivery (`deliveryFeeHalalas`) | 2,500 |
| **Estimate = quote** | **290,500** |
| VAT (290,500 × 15 / 115 = 37,891.30 → half up) | 37,891 |
| Deposit 25% (exact) | 72,625 |
| Balance (`choose_cod_balance` → `scheduled`) | 217,875 |

Cancellation and refund at each stage:
- `choose_cod_balance` sets the order's `codHalalas` to 217,875 (§6.2). At delivery, the courier collects 217,875 in cash. The ledger shows 1 capture of 72,625, and the COD receivable is 217,875.
- A failed delivery: the order goes `delivery_failed` → `returned`, then the admin refunds through `POST /v1/admin/orders/:id/refund`: refundable = 72,625, the card deposit only: the 217,875 cash was never collected, so there is nothing to give back for it (a refund above 72,625 → `422 REFUND_EXCEEDS_PAID`). The 72,625 goes back to the card, or to the wallet with `refundTo: wallet`. A `delivered` order is not refunded here (`409 ORDER_NOT_RETURNED`; there is no `delivered` → `returned`): after delivery, the complaints path covers it, and Part 3 adds no refund after delivery.
- Cancel after the deposit, before `preparing`: refund 72,625 to the card. Nothing is due in cash any more.
- The kitchen side (cooking job, dish cost) follows the kitchens contract.

## 5. Endpoints

`:id` is the request's uuid. The examples share these ids:
- request `0b6c…` (written in full below)
- order `7f1e2d3c-…`
- product `a1f0…`

### 5.1 Customer and public

**`GET /v1/public/occasions/types`** (guest OK) → 200
```json
{ "items": [
  { "id": "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10", "code": "aqiqah",
    "name": { "ar": "عقيقة", "en": "Aqiqah" },
    "description": { "ar": "ذبيحة المولود", "en": "For a newborn" }, "imageUrl": null }
] }
```
An empty list is valid: the client shows «لا توجد مناسبات متاحة».

**`GET /v1/customer/occasions/products`** → 200. These are the products in `occasions.productIds`, in that order, in the existing public product shape (`PublicProductResponseDto`: sizes, cuttings, packagings, exclusions, and `cookOptions` after #126). Mobile builds the animal chips from it.
```json
{ "items": [ {
  "id": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607",
  "vendor": { "id": "11111111-2222-4333-8444-555555555555", "name": { "ar": "جزلة", "en": "Jazlah" } },
  "name": { "ar": "خروف نعيمي", "en": "Naemi lamb" },
  "description": { "ar": "خروف نعيمي بلدي", "en": "Local Naemi lamb" },
  "category": { "id": "c0ffee00-1111-4222-8333-444455556666", "name": { "ar": "ذبائح", "en": "Carcasses" } },
  "meatType": { "id": "beef0000-1111-4222-8333-444455556666", "name": { "ar": "غنم", "en": "Lamb" } },
  "fulfilment": "both", "isAvailable": true,
  "images": [ { "mediaId": "0d1e2f30-4152-4637-8899-aabbccddeeff", "url": "https://cdn.jazla-sa.com/p/naemi.jpg" } ],
  "sizes": [ { "id": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "approxWeightGrams": 18000, "priceHalalas": 140000,
               "tag": { "ar": "وسط", "en": "Medium" }, "isAvailable": true } ],
  "defaultSizeId": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7",
  "cuttings": [ { "cuttingStyleId": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "name": { "ar": "تقطيع ثلاجة", "en": "Fridge cut" }, "extraPriceHalalas": 5000 } ],
  "packagings": [ { "packaging": "vacuum", "extraPriceHalalas": 5000 } ],
  "exclusions": [], "incompatiblePairs": [],
  "minPriceHalalas": 140000, "ratingAvg": null, "ratingCount": 0, "pointsToEarn": 1400 } ] }
```

**`GET /v1/customer/occasions/availability?fulfilment=delivery&addressId=…`**: `addressId` is required for delivery and ignored for pickup. → 200
```json
{ "covered": true,
  "earliestDate": "2027-01-11",
  "days": [
    { "date": "2027-01-11", "status": "available", "remaining": 14 },
    { "date": "2027-01-12", "status": "full", "remaining": 0 },
    { "date": "2027-01-15", "status": "closed", "remaining": 0 } ],
  "arrivalWindows": [ { "start": "08:00", "end": "10:00" }, { "start": "12:00", "end": "14:00" }, { "start": "17:00", "end": "19:00" } ],
  "pickupPoint": null }
```
- Days run from `earliestDate` (today + `ops.cutoffs.occasion.leadDays`, or one day later once today's `ops.cutoffs.occasion.time` has passed) to the operations booking horizon.
- A day is `closed` when it is an operations closed day for that fulfilment, `full` when `remaining` = 0, and `available` otherwise.
- `remaining` = `carcassesPerDay` − carcasses held that day.
- `covered: false` (address outside every zone) gives `days: []`.
- Errors:
  - `400 VALIDATION_FAILED` when `fulfilment` is missing or wrong, or `addressId` is missing for delivery.
  - `404 NOT_FOUND` when `addressId` is not the customer's own.
- For pickup, `pickupPoint` is the platform vendor's pickup point `{ name, address, latitude, longitude }`, and `covered` is always true.

**`POST /v1/customer/occasions/estimate`**: the request body below; nothing is stored. → 200, an `OccasionEstimateResponseDto`.

Only `lines` is required, so the app can show a live estimate on the details step before the day and place are picked. Every other field is optional here and checked only when sent:
- `fulfilment` defaults to `delivery`. Delivery is priced at the operations `deliveryFeeHalalas` whether or not an `addressId` is sent, and pickup at 0. With `addressId`, the address must be the customer's own (404) and covered (`ADDRESS_NOT_COVERED`).
- `eventDate` and `window`: when both are missing, no day check is made (no `DAY_NOT_AVAILABLE` or `DAY_FULL`). When `eventDate` is sent, the day is checked as for `POST`. When `window` is sent, it must be one of the `arrivalWindows`.
- `typeId`, `hostName`, `guestCount`, `locationNote` and `notes` are optional. `notes` counts for `needsQuote` and `reviewReason` as on `POST`.

`POST /v1/customer/occasions` (submit) is unchanged: everything its table marks required stays required.
```json
{ "lines": [ { "id": null, "productId": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607", "name": { "ar": "خروف نعيمي", "en": "Naemi lamb" },
    "imageUrl": "https://cdn.jazla-sa.com/p/naemi.jpg",
    "size": { "id": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "approxWeightGrams": 18000, "tag": { "ar": "وسط", "en": "Medium" } },
    "cutting": { "id": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "name": { "ar": "تقطيع ثلاجة", "en": "Fridge cut" } },
    "packaging": "vacuum", "exclusions": [], "cookDish": null,
    "quantity": 2, "estimateUnitPriceHalalas": 150000, "unitPriceHalalas": 150000,
    "cookExtraHalalas": 0, "totalHalalas": 300000 } ],
  "breakdown": [
    { "kind": "line", "label": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" }, "amountHalalas": 300000 },
    { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 2500 },
    { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 39457 } ],
  "totalHalalas": 302500, "vatHalalas": 39457,
  "depositPct": 30, "depositHalalas": 90750, "balanceHalalas": 211750,
  "needsQuote": false, "reviewReason": null }
```
- Breakdown `kind` values: `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat`.
- The `vat` line is informational: total = Σ of the other kinds.
- A line has `id: null` in an estimate, since nothing is stored.
- Errors are those of `POST` below for the fields that are sent, except idempotency. `ORDERING_PAUSED`, the product and line errors, `FULFILMENT_NOT_SUPPORTED` and `COOK_OPTION_INVALID` always apply.

**`POST /v1/customer/occasions`**: header `Idempotency-Key: <uuid>` (required; the same key with a different body → `422 IDEMPOTENCY_KEY_REUSED`). → 201 the detail (5.3).
```json
{ "typeId": "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10",
  "hostName": "أبو خالد", "guestCount": 60,
  "eventDate": "2027-01-14", "window": { "start": "12:00", "end": "14:00" },
  "fulfilment": "delivery", "addressId": "c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f", "locationNote": "استراحة الياسمين، البوابة الشرقية",
  "lines": [ { "productId": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607", "sizeId": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "quantity": 2,
               "cuttingStyleId": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "packaging": "vacuum", "exclusionItemIds": [], "cookDishId": null } ],
  "notes": null }
```
Validation (`400 VALIDATION_FAILED`, `details: [{ field, constraints }]`):

| Field | Rule |
|---|---|
| `hostName` | 2–80 characters |
| `guestCount` | optional, 1–5000 |
| `typeId` | must exist |
| `eventDate` | `yyyy-MM-dd` |
| `window` | must be one of the `arrivalWindows` |
| `fulfilment` | `delivery` or `pickup` |
| `addressId` | required for delivery, and must be the customer's own |
| `locationNote` | ≤ 300 characters |
| `notes` | ≤ 500 characters |
| `lines` | 1–10 lines, `quantity` 1–100 |
| `cuttingStyleId`, `packaging`, `exclusionItemIds`, `cookDishId` | optional |

Business errors:

| Code | HTTP | When |
|---|---|---|
| `FEATURE_DISABLED` | 404 | flag off |
| `ADDRESS_NOT_COVERED` | 422 | the address is outside every zone |
| `DAY_NOT_AVAILABLE` | 409 | `details.reason`: `PAST_CUTOFF` (before `earliestDate`), `CLOSED`, `OUTSIDE_HORIZON` |
| `DAY_FULL` | 409 | the carcasses don't fit in `remaining` for that day |
| `OCCASION_PRODUCT_NOT_OFFERED` | 422 | a product is not in `occasions.productIds` (`details.productId`) |
| `PRODUCT_UNAVAILABLE`, `SIZE_UNAVAILABLE` | 409 | a line's product or size is unavailable (`details.lineIndex`) |
| `OPTION_NOT_IN_PRODUCT`, `INCOMPATIBLE_CUTTING_PACKAGING` | 422 | a line's options don't fit the product (`details.lineIndex`) |
| `COOK_OPTION_INVALID` | 422 | the dish is not a cook option of that product (from #126) |
| `FULFILMENT_NOT_SUPPORTED` | 422 | a line has a `cookDishId` and `fulfilment` is `pickup`: cooking is delivery only (kitchens contract D-2) |
| `OCCASION_COOKING_MIXED` | 409 | cooked and raw lines in one request (`details.lineIndex`: the first line unlike the first). Every line has a `cookDishId` or none has: the cart's rule (kitchens contract D-2), since one shipment leaves from one place and a kitchen job holds only cooked lines |
| `ORDERING_PAUSED` | 409 | ordering is paused |

Capacity is checked at `POST` but **held only at the first payment** (§6.1).

**`GET /v1/customer/occasions?cursor&limit`** → 200, newest first, keyset (`limit` 1–50, default 20):
```json
{ "items": [ { "id": "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b", "number": "OC-1042", "status": "quoted",
  "type": { "id": "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10", "code": "aqiqah", "name": { "ar": "عقيقة", "en": "Aqiqah" } },
  "summary": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" },
  "eventDate": "2027-01-14", "totalHalalas": 302500, "quoteExpiresAt": "2027-01-06T09:00:00.000Z",
  "nextAction": "accept", "createdAt": "2027-01-04T09:00:00.000Z" } ],
  "nextCursor": null }
```
- `totalHalalas` is the quote, or the estimate while `needs_quote`.
- `nextAction` is the first of the detail's `allowedActions` (judged with the same order context: a `scheduled` request whose order can still be cancelled shows `cancel`), or null.

**`GET /v1/customer/occasions/:id`** → 200 the detail.

**`POST /v1/customer/occasions/:id/accept-quote`** (no body) → 200 detail. Errors:
- `OCCASION_QUOTE_EXPIRED` (409) once `now ≥ quoteExpiresAt`, the only answer for an expired quote. Exactly at `quoteExpiresAt` is already expired.
- The expiry is applied on read as well: if the job has not run yet, this call (and any `GET` of the request) moves the request to `expired` first, so the client sees `expired` at once.
- `OCCASION_ACTION_NOT_ALLOWED` (409) in any other status.

**`POST /v1/customer/occasions/:id/request-change`** `{ "note": "نبيها 3 بدل 2" }` (note 1–500 characters) → 200 detail. The request moves to `needs_quote` with `reviewReason: change_request`, and the old quote is cleared from `quote` and kept in the timeline. From any other status than `quoted` or `expired` → `409 OCCASION_ACTION_NOT_ALLOWED`. A request mixing cooked and raw lines (made before that rule) → `409 OCCASION_COOKING_MIXED` (`details.lineIndex`). A note out of range → `400 VALIDATION_FAILED`.

**`POST /v1/customer/occasions/:id/cancel`** `{ "reason": "…"?, "refundTo": "card" | "wallet"? }`, header `Idempotency-Key` with the same rule as the order cancel today (a UUID per attempt; a repeat with the same body answers the first result and refunds once; a different body → `422 IDEMPOTENCY_KEY_REUSED`; missing → `400 VALIDATION_FAILED`) → 200 detail.
- Before any payment: no refund.
- After a payment: the order is cancelled through the existing cancel-with-refund path (§6.4). `refundTo` defaults to `card`, and behaves as the order cancel does today (`card`: back to the cards as far as they take it, any rest to the wallet; `wallet`: all to the wallet). This endpoint needs only the `occasions` flag, not `cancellation`.
- Once the order is `preparing` or later: `409 CANCEL_NOT_ALLOWED`.
- `refundOnCancelHalalas` in the detail is what this call would refund now: 0 before payment, and null when cancel is not allowed.

**`POST /v1/customer/occasions/:id/pay`** (#122): header `Idempotency-Key`, body `{ "part": "deposit" | "full" | "balance", "method": "mada" | "card", "channel": "app" | "web"?, "locale": "ar" | "en"? }`. → 200:
```json
{ "occasion": "<the full detail of 5.3, as after this call: status accepted, the deposit part pending>",
  "payment": { "id": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d", "method": "mada", "status": "initiated", "amountHalalas": 90750,
    "nextAction": { "type": "redirect", "redirectUrl": "https://pay.example.test/session/9a8b7c6d", "returnUrl": "jazla://payments/return" },
    "createdAt": "2027-01-04T09:05:00.000Z" } }
```
This uses the same redirect flow as order payments. After the return, the client re-reads `GET …/:id`.

| Code | HTTP | When |
|---|---|---|
| `OCCASION_ACTION_NOT_ALLOWED` | 409 | the part isn't payable now (`details.action`: `pay_deposit` / `pay_full` / `pay_balance`) |
| `OCCASION_QUOTE_EXPIRED` | 409 | a first payment after `quoteExpiresAt` |
| `DAY_FULL` | 409 | the first payment can't hold the carcasses (nothing is charged) |
| `PAYMENT_METHOD_NOT_AVAILABLE` | 422 | the existing code, for a method not offered |
| `PAYMENT_IN_PROGRESS` | 409 | the existing code: an attempt of the same part (or the other first part) is still `initiated` and the provider could not be asked about it (#959, §6.1) |

**`POST /v1/customer/occasions/:id/balance-cod`** (#122, no body) → 200 detail, with `balanceMethod: cod` and status `scheduled`. Error `PAYMENT_METHOD_NOT_AVAILABLE` (422) when COD isn't allowed (4.3).

### 5.2 Admin

**`GET /v1/admin/occasions?status&q&from&to&balanceOverdue&cursor&limit`** (`orders`) → 200.
- `status` is one status.
- `q` (1–100 characters) matches the request number, the order number (whole, any case, or its end, e.g. `0019`), the customer name or the mobile number.
- `from`/`to` filter on `eventDate`.
- Without `status`, `needs_quote` rows come first, then the rest newest first. The cursor carries the position.
```json
{ "items": [ { "id": "4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48", "number": "OC-1043", "status": "needs_quote", "reviewReason": "carcasses",
  "type": { "id": "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "code": "wedding", "name": { "ar": "زواج", "en": "Wedding" } },
  "customer": { "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091", "name": "خالد", "phone": "+966500000001" },
  "summary": { "ar": "8 × حري كبير", "en": "8 × Harri large" }, "carcasses": 8,
  "eventDate": "2027-01-20", "fulfilment": "delivery", "city": { "ar": "الرياض", "en": "الرياض" },
  "totalHalalas": 1106500, "quoteExpiresAt": null, "balanceOverdue": false,
  "orderNumber": null, "createdAt": "2027-01-04T10:00:00.000Z" } ],
  "nextCursor": "eyJrIjoiMDAxIn0" }
```

**`GET /v1/admin/occasions/counts`** (`orders`) → 200, counted whatever the filters:
```json
{ "needs_quote": 3, "quoted": 5, "accepted": 1, "deposit_paid": 4, "scheduled": 6,
  "fulfilled": 40, "cancelled": 7, "expired": 2, "balanceOverdue": 1 }
```

**`GET /v1/admin/occasions/:id`** (`orders`) → 200, the admin detail (`AdminOccasionResponseDto`). It is every field of the customer detail (5.3), with these differences:
- `customer` is added.
- `quote.quotedBy` is added (null on an automatic quote).
- `allowedActions` holds the admin actions.
- `refundOnCancelHalalas` and `paymentMethods` are left out (customer-only).

Ex B after the admin quote, written in full:
```json
{ "id": "4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48", "number": "OC-1043", "status": "quoted",
  "type": { "id": "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "code": "wedding", "name": { "ar": "زواج", "en": "Wedding" } },
  "customer": { "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091", "name": "خالد", "phone": "+966500000001" },
  "summary": { "ar": "8 × حري كبير", "en": "8 × Harri large" },
  "hostName": "خالد العتيبي", "guestCount": 300, "carcasses": 8, "city": { "ar": "الرياض", "en": "الرياض" },
  "eventDate": "2027-01-20", "window": { "start": "17:00", "end": "19:00" },
  "fulfilment": "delivery",
  "address": { "savedAddressId": "7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e01", "label": "القاعة", "city": "الرياض", "district": "الملقا",
               "text": "الرياض، الملقا، قاعة الفرح", "latitude": 24.8, "longitude": 46.6 },
  "pickupPoint": null, "locationNote": null, "notes": null,
  "lines": [ { "id": "8d9e0f1a-2b3c-4d4e-9f50-6a7b8c9d0e1f", "productId": "9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b",
    "name": { "ar": "حري", "en": "Harri" }, "imageUrl": null,
    "size": { "id": "0f1a2b3c-4d5e-4f60-8172-8394a5b6c7d8", "approxWeightGrams": 25000, "tag": { "ar": "كبير", "en": "Large" } },
    "cutting": { "id": "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", "name": { "ar": "تقطيع مناسبات", "en": "Occasion cut" } },
    "packaging": null, "exclusions": [], "cookDish": null,
    "quantity": 8, "estimateUnitPriceHalalas": 138000, "unitPriceHalalas": 118000,
    "cookExtraHalalas": 0, "totalHalalas": 944000 } ],
  "breakdown": [
    { "kind": "line", "label": { "ar": "8 × حري", "en": "8 × Harri" }, "amountHalalas": 944000 },
    { "kind": "services", "label": { "ar": "الذبح والتقطيع والتغليف", "en": "Slaughter, cutting and packing" }, "amountHalalas": 49567 },
    { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 5000 },
    { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 130248 } ],
  "estimateHalalas": 1106500, "quotedHalalas": 998567, "totalHalalas": 998567, "vatHalalas": 130248,
  "reviewReason": "carcasses", "changeRequestNote": null,
  "quote": { "carcassUnitHalalas": 118000, "servicesHalalas": 49567, "deliveryHalalas": 5000, "note": "شامل الذبح والتقطيع",
             "quotedAt": "2027-01-04T11:00:00.000Z", "expiresAt": "2027-01-06T11:00:00.000Z",
             "quotedBy": { "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b", "name": "سارة" } },
  "quoteExpiresAt": "2027-01-06T11:00:00.000Z",
  "depositPct": 30, "depositHalalas": 299570, "balanceHalalas": 698997, "paidHalalas": 0, "balanceStatus": "locked",
  "balanceOpensAt": null, "balanceDueAt": null, "balanceMethod": null,
  "payments": [
    { "part": "deposit", "status": "locked", "amountHalalas": 299570, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": null },
    { "part": "balance", "status": "locked", "amountHalalas": 698997, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": null } ],
  "refunds": [],
  "allowedActions": ["reject"],
  "orderId": null, "orderNumber": null,
  "cancelledBy": null, "cancelReason": null,
  "timeline": [
    { "kind": "created", "at": "2027-01-04T10:00:00.000Z", "actor": { "type": "customer", "name": "خالد" }, "note": null },
    { "kind": "quoted", "at": "2027-01-04T11:00:00.000Z", "actor": { "type": "admin", "name": "سارة" }, "note": "شامل الذبح والتقطيع" } ],
  "createdAt": "2027-01-04T10:00:00.000Z", "updatedAt": "2027-01-04T11:00:00.000Z" }
```
- The estimate here is 8 × 138,000 + 2,500 delivery = 1,106,500: the size is 135,000, plus 3,000 for the cut, which is the product's first cutting option, a default. The delivery fee is the operations `deliveryFeeHalalas`, set to 2,500 as in Ex A.
- The quote replaces the unit price only. The lines (product, size, cut, quantity) are the customer's and are not edited by the admin. A change goes through `request-change`.

**`POST /v1/admin/occasions/:id/quote`** (`orders`) `{ "carcassUnitHalalas": 118000, "servicesHalalas": 49567, "deliveryHalalas": 5000, "note": "شامل الذبح والتقطيع" }` → 200 admin detail.
- Validation: each amount is an integer 0–100,000,000, `carcassUnitHalalas` ≥ 1, and `note` ≤ 500 characters (optional).
- Allowed from `needs_quote` and `expired`. Otherwise `409 QUOTE_NOT_ALLOWED`. A request mixing cooked and raw lines (made before that rule) → `409 OCCASION_COOKING_MIXED` (`details.lineIndex`); reject it.
- Audited as `occasions.request.quoted`. The customer gets the `occasion_quoted` notification.

**`POST /v1/admin/occasions/:id/reject`** (`orders`) `{ "reason": "لا يتوفر العدد في هذا التاريخ" }` (1–500 characters) → 200 admin detail.
- The request moves to `cancelled` with `cancelledBy: admin` and `cancelReason`.
- Allowed from `needs_quote`, `quoted`, `accepted` and `expired` (no payment captured). An `accepted` request whose order still waits for its first payment (a deposit or full payment `initiated`, not captured) is rejected too: its order is cancelled first, under the lock order order → request → payment, and a capture that arrives later is a late capture refunded whole (§6.1). Otherwise `409 OCCASION_ACTION_NOT_ALLOWED`. Once paid, the admin cancels the **order** (the existing admin cancel, with an amount).
- Audited as `occasions.request.rejected`. The customer gets `occasion_rejected`.

**`GET /v1/admin/occasions/settings`**, **`PUT /v1/admin/occasions/settings`** (`settings`): `PUT` takes the full body below (a full replace) and answers 200 with the same body, which is also what `GET` returns. Audited as `occasions.settings.updated`. The ranges are in §9.
```json
{ "depositPct": 30, "reviewThresholdCarcasses": 5, "reviewThresholdHalalas": 1000000,
  "balanceDueDaysBefore": 1, "quoteValidityHours": 48, "carcassesPerDay": 20,
  "arrivalWindows": [ { "start": "08:00", "end": "10:00" }, { "start": "12:00", "end": "14:00" }, { "start": "17:00", "end": "19:00" } ],
  "productIds": ["a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607"] }
```
The lead time and the cut-off time stay in the operations settings (`cutoffs.occasion`).

### 5.3 The detail (`OccasionResponseDto`), customer view

Ex A, after the deposit:
```json
{ "id": "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b", "number": "OC-1042", "status": "deposit_paid",
  "type": { "id": "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10", "code": "aqiqah", "name": { "ar": "عقيقة", "en": "Aqiqah" } },
  "summary": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" },
  "hostName": "أبو خالد", "guestCount": 60, "carcasses": 2, "city": { "ar": "الرياض", "en": "الرياض" },
  "eventDate": "2027-01-14", "window": { "start": "12:00", "end": "14:00" },
  "fulfilment": "delivery",
  "address": { "savedAddressId": "c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f", "label": "البيت", "city": "الرياض", "district": "الياسمين",
               "text": "الرياض، الياسمين، شارع 12", "latitude": 24.82, "longitude": 46.64 },
  "pickupPoint": null, "locationNote": "استراحة الياسمين، البوابة الشرقية", "notes": null,
  "lines": [ { "id": "e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "productId": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607", "name": { "ar": "خروف نعيمي", "en": "Naemi lamb" }, "imageUrl": "https://cdn.jazla-sa.com/p/naemi.jpg",
    "size": { "id": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "approxWeightGrams": 18000, "tag": { "ar": "وسط", "en": "Medium" } },
    "cutting": { "id": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "name": { "ar": "تقطيع ثلاجة", "en": "Fridge cut" } },
    "packaging": "vacuum", "exclusions": [], "cookDish": null,
    "quantity": 2, "estimateUnitPriceHalalas": 150000, "unitPriceHalalas": 150000,
    "cookExtraHalalas": 0, "totalHalalas": 300000 } ],
  "breakdown": [ { "kind": "line", "label": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" }, "amountHalalas": 300000 },
                 { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 2500 },
                 { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 39457 } ],
  "estimateHalalas": 302500, "quotedHalalas": 302500, "totalHalalas": 302500, "vatHalalas": 39457,
  "reviewReason": null, "changeRequestNote": null,
  "quote": { "carcassUnitHalalas": null, "servicesHalalas": 0, "deliveryHalalas": 2500, "note": null,
             "quotedAt": "2027-01-04T09:00:00.000Z", "expiresAt": "2027-01-06T09:00:00.000Z" },
  "quoteExpiresAt": "2027-01-06T09:00:00.000Z",
  "depositPct": 30, "depositHalalas": 90750, "balanceHalalas": 211750, "paidHalalas": 90750, "balanceStatus": "due",
  "balanceOpensAt": "2027-01-04T09:06:10.000Z", "balanceDueAt": "2027-01-12T21:00:00.000Z", "balanceMethod": null,
  "payments": [
    { "part": "deposit", "status": "paid", "amountHalalas": 90750, "refundedHalalas": 0, "method": "mada", "paidAt": "2027-01-04T09:06:10.000Z", "opensAt": null },
    { "part": "balance", "status": "due", "amountHalalas": 211750, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": "2027-01-04T09:06:10.000Z" } ],
  "paymentMethods": ["mada", "card", "cod"],
  "refunds": [],
  "refundOnCancelHalalas": 90750,
  "allowedActions": ["pay_balance", "choose_cod_balance", "cancel"],
  "orderId": "7f1e2d3c-4b5a-4968-8776-655443322110", "orderNumber": "JZ-270104-0007",
  "cancelledBy": null, "cancelReason": null,
  "timeline": [
    { "kind": "created", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "quoted", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "system", "name": null }, "note": null },
    { "kind": "accepted", "at": "2027-01-04T09:04:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "deposit_paid", "at": "2027-01-04T09:06:10.000Z", "actor": { "type": "system", "name": null }, "note": null } ],
  "createdAt": "2027-01-04T09:00:00.000Z", "updatedAt": "2027-01-04T09:06:10.000Z" }
```

Field rules:
- `quote` is null while `needs_quote`. `carcassUnitHalalas` is null on an automatic quote.
- `payments[]` holds `[deposit, balance]`, `[deposit]` when the balance is 0 (`depositPct` 100), or `[full]` once paid in full.
  - A part's `status` is `locked` (not payable yet), `due`, `pending` (an attempt is `initiated`), `paid`, `cod` (balance in cash, until the order is `delivered` or `collected`; then `paid`, with `method: cod` and `paidAt` the `fulfilled` row), `void` (any part not paid when the request was cancelled, whatever its method: nothing is due, OCC-F5 and QA N-3), or `refunded` (refunded whole; a part whose only capture came late, §6.1, shows `refunded` with `refundedHalalas` its amount, OCC-F2). `refundedHalalas` shows a partial refund: Ex B after the admin refund shows the balance `paid` with `refundedHalalas: 500000`.
  - `method` is the method that paid, or `cod`.
- `paymentMethods` lists the methods for the next payable part: `mada` and `card` for the deposit or full, plus `cod` for the balance when §4.3 allows it. Clients filter nothing.
- `refunds[]` has the order's refund rows, plus the whole refund of each payment captured late (§6.1, `destination: "original"`), oldest first: `{ id, amountHalalas, destination: "original" | "wallet", status: "pending" | "succeeded" | "failed", createdAt }`.
- `timeline` kinds: `created`, `quoted`, `change_requested`, `accepted`, `expired`, `deposit_paid`, `balance_paid`, `paid_full`, `balance_cod`, `balance_overdue`, `fulfilled`, `cancelled`, `rejected`.
  - `actor.type` is `customer`, `admin` or `system`.
  - Money movements are **not** repeated here: they stay in the order's money timeline (§6.5).
- `city` (`{ar, en}`) has the same value and shape in the list row and the detail: the address snapshot's city (the same text in both languages, since saved addresses hold one), or the pickup point's city for pickup.
- `paidHalalas` = Σ of the `paid` parts' amounts minus their `refundedHalalas` (0 until a payment is captured). `balanceStatus` is the `balance` part's `status`, or null when there is no balance part (paid in full, or a balance of 0). `balanceDueAt` is null before the deposit, when the balance is 0, and once the request is cancelled (QA N-3). Both are in the customer and the admin detail.
- `cookDish` on a line is `{ id, name: {ar, en}, extraHalalas }`. `extraHalalas` is the extra per animal, and the line's `cookExtraHalalas` = `extraHalalas` × quantity.
- `address.text` is the snapshot made at `POST`. Editing the saved address later changes nothing.

### 5.4 The optional pieces, filled in

These are the shapes that the examples above show as `null` or `[]`. Mocks use them exactly.

A pickup request's `pickupPoint` (detail and `availability?fulfilment=pickup`):
```json
"pickupPoint": { "name": { "ar": "جزلة - فرع الملقا", "en": "Jazlah - Al Malqa" },
                 "address": { "ar": "الرياض، الملقا، طريق أنس بن مالك", "en": "Riyadh, Al Malqa, Anas Ibn Malik Rd" },
                 "latitude": 24.8105, "longitude": 46.6122 }
```

Ex C's line, with a cook dish and an exclusion:
```json
{ "id": "f0e1d2c3-b4a5-4697-8879-6a5b4c3d2e1f", "productId": "b2c3d4e5-f607-4182-93a4-b5c6d7e8f901",
  "name": { "ar": "ماعز", "en": "Goat" }, "imageUrl": "https://cdn.jazla-sa.com/p/goat.jpg",
  "size": { "id": "c3d4e5f6-0718-4293-a4b5-c6d7e8f90a12", "approxWeightGrams": 12000, "tag": { "ar": "وسط", "en": "Medium" } },
  "cutting": null, "packaging": null,
  "exclusions": [ { "id": "d4e5f607-1829-43a4-b5c6-d7e8f90a1b23", "name": { "ar": "بدون رأس", "en": "Without the head" } } ],
  "cookDish": { "id": "e5f60718-293a-44b5-c6d7-e8f90a1b2c34", "name": { "ar": "مندي", "en": "Mandi" }, "extraHalalas": 6000 },
  "quantity": 3, "estimateUnitPriceHalalas": 90000, "unitPriceHalalas": 90000,
  "cookExtraHalalas": 18000, "totalHalalas": 288000 }
```

Ex A cancelled after both payments with `refundTo: card` (#122), as the detail shows it:
```json
"status": "cancelled", "paidHalalas": 0, "balanceStatus": "refunded",
"payments": [
  { "part": "deposit", "status": "refunded", "amountHalalas": 90750, "refundedHalalas": 90750, "method": "mada", "paidAt": "2027-01-04T09:06:10.000Z", "opensAt": null },
  { "part": "balance", "status": "refunded", "amountHalalas": 211750, "refundedHalalas": 211750, "method": "card", "paidAt": "2027-01-05T18:20:00.000Z", "opensAt": "2027-01-04T09:06:10.000Z" } ],
"refunds": [
  { "id": "a7b8c9d0-e1f2-4a3b-8c4d-5e6f7a8b9c0d", "amountHalalas": 211750, "destination": "original", "status": "pending", "createdAt": "2027-01-06T10:00:00.000Z" },
  { "id": "b8c9d0e1-f2a3-4b4c-9d5e-6f7a8b9c0d1e", "amountHalalas": 90750, "destination": "original", "status": "pending", "createdAt": "2027-01-06T10:00:00.000Z" } ],
"refundOnCancelHalalas": null, "allowedActions": [],
"cancelledBy": "customer", "cancelReason": "تغيّر موعد المناسبة"
```
A refund row is `{ id, amountHalalas, destination, status, createdAt }`: `amountHalalas` is the amount, `destination` is `original` (the card) or `wallet`, and `createdAt` is when it was made. A card refund shows `pending` until the provider confirms it.

## 6. Payments (#122)

### 6.1 Target: the order

Occasion payments are ordinary `Payment` rows with `orderId` set. The one-target check `num_nonnulls(order_id, charity_contribution_id) = 1` is unchanged.

**The first `pay` call** (deposit or full) runs in one transaction:
1. It locks the request.
2. It holds the carcasses on the event day (`occasion_day_bookings`, a conditional update, `DAY_FULL` if they don't fit).
3. It creates the order with `CreateOrderUseCase`:
   - `orderType: occasion`, status `pending_payment`, the platform vendor
   - `fulfilmentDate` = `eventDate`, `window` = the chosen window for delivery (a pickup order stores none, `orders_fulfilment_check`, as an Adha one), `carcasses` = total carcasses, `occasionRequestId`
   - every order answer (customer, admin, vendor) shows the request's window for a pickup occasion order, read through `orderWindowOf` from the request; nothing is stored on the order
   - lines at the quoted unit prices (§6.6), `deliveryFee` = the quote's delivery, `serviceFee` = the quote's services
4. It creates the payment.

Changes to the order inputs (#122, with the first payment that uses them; #121 adds only the columns):
- `NewOrder` gains `occasionRequestId`, `serviceFee: Money` (zero for every other caller) and `paymentWindow: 'standard' | 'none'`.
- `'none'` makes `CreateOrderUseCase` store **`expiresAt: null`** instead of now + `PAYMENT_WINDOW_MS`. Every other caller passes `'standard'`, so nothing else changes.
- `priceOrder` gains the service fee: total = subtotal − discount − points + delivery + service fee.

A retry of the same part reuses that order.

**No timeout cancel.** `expiresAt: null` means every payment-timeout path skips the order, because `expires_at < now` is false for null: `ExpireOrderUseCase`, `wallet-hold-release`, `lockExpiredForDay` and `expiredCapacity`. **The payment-timeout job never cancels an occasion order.**
- The only thing that cancels an unpaid occasion order is the request's own quote expiry (§3).
- That expiry waits while a payment of the order is `initiated` and younger than 15 minutes. This is the order payment window, longer than the 10-minute attempt window, so a payment the customer is still completing is never cut off.

**Payment session.** The occasions module opens the session itself, as charity does (`OpenCharityPaymentSessionUseCase`):
1. It asks the provider for the status by payment id.
2. It calls `createIntent`, then `storeIntent` under the request lock.
3. It returns `nextAction`.

`EnsurePaymentSessionUseCase` is not used: it refuses orders with `expiresAt: null` and orders past `pending_payment`, which covers every balance payment.

**Payment parts.** Each payment records its part in `payments.occasion_part` (`deposit | balance | full`, null for every other payment).

**Capture handling stays in `ApplyPaymentStatusUseCase`.** It is reached by the webhook and by `ReconcileOrderPaymentUseCase` alike, so idempotency, failure handling, wallet restore and the late-capture refund keep working unchanged. Two additions:
- A capture of a `balance` payment on an order that is not `pending_payment` and not cancelled is a normal capture, not a late one, **only while the order is not yet covered** (wallet held + the other captured payments + `codPart` < total). No order transition follows.
  - Otherwise (a stale attempt captured after another balance payment, or after `choose_cod_balance`) it is a late capture: refunded whole to the same card (`Refund` with reason `late_capture` and its ledger `refund` entry), so the order is paid once.
  - A part's attempt is handled as an ordinary order's retry (`RetryOrderPaymentUseCase`): before a new `pay` of the same part, the other first part, or `balance-cod`, the API asks the provider for the status of the `initiated` attempt (reconcile). **Changed by #959 (2026-12-26):** once the provider answered and the attempt is still `initiated` (nothing paid; the customer left its page), it is moved to `cancelled` **whatever its age** and the new `pay` or `balance-cod` goes ahead, for any method or part; a capture of it after that is late, refunded whole. Only when the provider could not be asked: while the attempt is **younger than 10 minutes** (`ATTEMPT_WINDOW_MS`) a repeat of the same part and method reuses it and a different call answers `409 PAYMENT_IN_PROGRESS` (`details.paymentId`); older, `409 PAYMENT_IN_PROGRESS` too. The same `Idempotency-Key` always answers the same payment, so clients send a new key for each new attempt after the provider's page closes. Two parallel first payments still give one order and one payment: the loser answers `PAYMENT_IN_PROGRESS` (OCC-F3). Ordinary orders keep their rule.
  - If that cancelled attempt is captured later anyway, it is the late capture above: refunded whole to the same card.
- **Lock order.** Every path locks the order, then the request, then the payment, as `ApplyPaymentStatusUseCase` does, so a capture and a pay or cancel can never deadlock.
- After any capture of a payment with an `occasion_part`, the use case calls the port `OCCASION_PAYMENT_STATUS`. The port is declared in payments and provided by occasions, the same pattern as `CHARITY_PAYMENT_STATUS`. The request then moves:
  - deposit captured → `deposit_paid` (or `scheduled` when the balance is 0)
  - full captured → `scheduled`
  - balance captured → `scheduled`

**Late captures.** A capture that arrives after the request was cancelled or expired, when the order is `cancelled`, is refunded whole by the existing late-capture branch (`Refund` row with reason `late_capture`).

### 6.2 What was paid (fixes `order-paid-parts.ts`)

**Card part.** For an order with online payments, the card part is **Σ captured payment amounts (gross)**, and no longer "the rest of the total once the order left `pending_payment`". Refunds stay tracked separately, as today.

**Cash part.** Orders gain the column `codHalalas` (default 0), which holds the cash part of a card-paid order. `choose_cod_balance` sets it to the balance through a new orders export (`SetOrderCashPartUseCase`, under the order lock). The cash part to collect is then:
- an ordinary COD order: total − wallet held, worked out as today (the column stays 0)
- an occasion order with `balanceMethod: cod`: `codHalalas`, which is the balance
- every other order: 0 The cash part is counted as paid once the order is `delivered` or `collected`.

The order then reports:
- `paidHalalas` = wallet part + card part + collected cash part.
- `cashToCollectHalalas` = the cash part above. This is the shipment's COD amount: `ensure-order-shipment.use-case.ts` and the refundable cash in `read-refundable.use-case.ts` read the same value, so no rule repeats `paymentMethod === 'cod'`.

For an ordinary order every value is the same as today: one captured payment equals the rest of the total, and a COD order's cash part is total − wallet held. An occasion order with only the deposit captured shows `paidHalalas` = deposit, not the total.

### 6.3 Balance due

- At `balanceDueAt` − 24 h, if the balance is still `due`: the `occasion_balance_due` notification.
- At `balanceDueAt`, if it is still `due`:
  - `balanceOverdue: true` in the admin list and counts (the admin alert)
  - the `occasion_balance_overdue` notification
  - a `balance_overdue` timeline row
- **An occasion order can't enter `preparing` until it is covered**: wallet part + card part + cash part ≥ total. Otherwise the vendor or admin start-preparing call answers `409 OCCASION_BALANCE_UNPAID`.
  - The orders module checks this from its own columns and payments, with no read of the occasions tables.
- The admin can still cancel the order with a refund of the deposit, from 0 to all of it. Nothing auto-cancels.

### 6.4 One refund covers both payments (fixes `read-refundable.use-case.ts:33`)

- The refundable amount of an order is **Σ captured card payments − Σ card refunds + wallet part − wallet refunds + collected cash part − cash refunds**. It reads every payment of the order (a new repository read, `capturedOfOrder`), not only `payments.latest()`.
- `refundableCardHalalas` is summed the same way over every captured payment.
- A card refund of X is split over the captured payments **newest first**, each capped at what that payment has left.
  - It makes one `order_refunds` row per payment touched (`destination: original`, `payment_id` set) and one ledger `refund` entry per row when sent.
  - Ex A: the balance payment first, then the deposit.
  - Collected cash is refunded to the wallet, as for any COD order.
- `refundTo: wallet` is one `order_refund` wallet movement, as today.
- One refund path for all three cancels: the customer `cancel` of §5.1, the customer order cancel and the admin order cancel all go through `RefundOrderByChoiceUseCase`. One call refunds across both payments.

**Capacity.**
- An occasion order holds no vendor capacity, so `TransitionOrderUseCase` skips the `day_capacities` release for `orderType: occasion`.
- The occasions module releases the order's `occasion_day_bookings` instead, for an order cancelled from `pending_payment`, `new` or `confirmed`.
  - Its subscriber to the orders' cancel event enqueues a job keyed `buildJobId('occasion-release', orderId)`.
  - The job releases once (`runOnce`), with a release that never goes below zero.

### 6.5 Admin money timeline: each line once

The order's `timeline` (`GET /v1/admin/orders/:id`) shows:
- one `payment_captured` per captured payment: deposit and balance are two lines, each carrying the new field `occasionPart`
- one `refund_created` per `order_refunds` row

This is the existing M-1 rule: ledger rows with an `orderRefundId` are not shown again, and wallet refunds are not repeated.

The request's own `timeline` has status events only (`deposit_paid`, `balance_paid` and the rest), with no amounts. The money lines live in the order timeline alone.

### 6.6 Order lines

Each request line becomes one order item:
- quantity: the line's quantity
- unit price: the quoted unit price plus the cook extra per animal
- the cook dish: carried in #126's order-item fields (`cookDishId`, its snapshot and the cook extra)

So Σ items + delivery fee + service fee = the quoted total = the order total.

## 7. Orders and other modules: what changes

All changes are additive.

`OrderResponseDto` gains these fields. Each has the same value as today on every ordinary order: null or 0 for the first two, and today's paid and cash amounts for the last two.
- `occasionRequestId` (uuid or null)
- `serviceFeeHalalas`
- `paidHalalas`
- `cashToCollectHalalas`

Other changes:
- `PaymentResponseDto` and the order timeline's payment entries gain `occasionPart` (null when not an occasion payment).
- `POST /v1/customer/orders/:id/payments` (retry) answers `409 OCCASION_ACTION_NOT_ALLOWED` for an occasion order. Occasion payments go through `…/occasions/:id/pay`.
- Start-preparing (vendor and admin) can answer `409 OCCASION_BALANCE_UNPAID`, for occasion orders only.
- Notifications gain the target `occasionRequestId` and the route `occasion`.

Module boundaries:
- Each module writes its own tables.
- Occasions reaches orders only through the orders exports (`CreateOrderUseCase`, `SetOrderCashPartUseCase`, the cancel event).
- Payments reaches occasions only through the `OCCASION_PAYMENT_STATUS` port.

## 8. Migrations

**`20261223000300_occasions` (#121)**
- `occasion_types` (id, code unique, name_ar, name_en, description_ar, description_en, sort_order), seeded with the 5 types.
- `occasion_settings`, a singleton seeded with the §9 defaults.
- `occasion_requests`:
  - number, from the column's own sequence (`occasion_requests_number_seq`) starting at 1001 and shown as `OC-<n>`; unique
  - user_id FK, type_id FK, status enum `occasion_request_status`, host_name, guest_count null, event_date date, window_start, window_end, fulfilment
  - address snapshot jsonb null (null for pickup), saved_address_id null, location_note null, notes null
  - estimate_halalas, quoted_halalas null (null while needs_quote)
  - quote columns: carcass_unit_halalas null, services_halalas, delivery_halalas, quote_note, quoted_at, quoted_by null (null when automatic), quote_expires_at
  - deposit_pct null (null until quoted)
  - review_reason null (null when auto-quoted), change_request_note null
  - order_id null unique FK → orders (null until the first payment)
  - cancelled_by null, cancel_reason null, timestamps
  - checks: quoted ≥ 1; deposit_pct 1–100; window_start < window_end; an address for delivery
  - indexes: (status, created_at desc, id desc), (user_id, created_at desc), (event_date), (created_at desc, id desc) for the unfiltered admin queue
- `occasion_request_lines`: request FK cascade, product_id, size_id, quantity > 0, cutting_style_id null, packaging null, exclusion ids, cook_dish_id null (FK added once #126 is in), estimate_unit_halalas, unit_halalas, cook_extra_halalas, the names snapshot jsonb.
- `occasion_request_events`, the timeline: request FK, kind, actor_type, actor_id null, note null, created_at.
- `occasion_day_bookings`: date PK, carcasses ≥ 0.
- `orders`:
  - add `service_fee_halalas integer not null default 0` (≥ 0, an integer like `delivery_fee_halalas`) and `occasion_request_id uuid null` (unique, FK to `occasion_requests`; #122 sets it and `occasion_requests.order_id` in the same transaction)
  - **drop and re-create `orders_total_check`** as total = subtotal − discount − points + delivery + service fee
  - Every existing row has service fee 0, so it already satisfies the new check. The re-check is one validating scan of `orders`, under the manager's watch.
- `notifications`: add `occasion_request_id uuid null`. The target check allows it.

**`20261223000400_occasion_payments` (#122)**
- `occasion_requests`: add `balance_method` (null until chosen), `balance_due_at` null, `deposit_paid_at` null, `balance_overdue_at` null.
- `payments`: add `occasion_part` enum null (null for every non-occasion payment).
- `orders`: add `cod_halalas bigint not null default 0` (≥ 0). No backfill: an ordinary COD order still works its cash part out from the total.

Both migrations add tables and nullable or defaulted columns. The only constraint change is `orders_total_check`, which is widened: every existing row still passes. Nothing is dropped and no data changes meaning.

## 9. Settings (`GET`/`PUT /v1/admin/occasions/settings`, area `settings`)

| Key | Default | Range | Meaning |
|---|---|---|---|
| `depositPct` | 30 | 1–100 (100 = no balance) | Deposit share of the quote |
| `reviewThresholdCarcasses` | 5 | 1–100 | More carcasses than this → `needs_quote` |
| `reviewThresholdHalalas` | 1,000,000 | 0–100,000,000 | Estimate above this → `needs_quote` |
| `balanceDueDaysBefore` | 1 | 0–30 | `balanceDueAt` = 00:00 Riyadh on event day minus this |
| `quoteValidityHours` | 48 | 1–168 | Quote lifetime, for automatic and admin quotes |
| `carcassesPerDay` | 20 | 1–1000 | Occasion carcasses per event day, separate from vendor capacity |
| `arrivalWindows` | 08:00–10:00, 12:00–14:00, 17:00–19:00 | 1–6 windows, `HH:mm`, start < end, no overlap | The windows a request can choose |
| `productIds` | `[]` | 0–20 uuids of the platform vendor's products | The products offered; while empty, `products` is `[]` and `POST` → `OCCASION_PRODUCT_NOT_OFFERED` |
| `ops.cutoffs.occasion.leadDays` / `.time` | 3 / null | 0–30 / `HH:mm` or null | Already in the operations settings (`PATCH /v1/admin/settings/operations`); shown in the occasions settings tab and saved there |

An out-of-range value → `400 VALIDATION_FAILED`, with the key as `field` in `details: [{ field, constraints }]`.

## 10. Notifications and jobs

The texts are on the notifications module templates. Push goes to the app, and SMS is the `log` provider on prod.

| Kind | When | AR | EN | SMS |
|---|---|---|---|---|
| `occasion_quoted` | An admin quote (not the automatic one) | عرض سعر طلبك {number} جاهز، راجعه قبل {expiresAt} | Your quote for {number} is ready. Review it before {expiresAt} | no |
| `occasion_rejected` | Admin reject | اعتذرنا عن طلب المناسبة {number}: {reason} | We couldn't take occasion request {number}: {reason} | no |
| `occasion_expired` | Quote expiry job | انتهت صلاحية عرض {number}، تقدر تطلب عرض جديد | The quote for {number} expired. You can ask for a new one | no |
| `occasion_balance_due` | `balanceDueAt` − 24 h, balance still due | باقي مبلغ طلب {number} مستحق قبل {dueAt} | The balance for {number} is due before {dueAt} | yes |
| `occasion_balance_overdue` | At `balanceDueAt`, still due | ما وصلنا باقي مبلغ {number}، ادفعه عشان نجهّز طلبك | We haven't received the balance for {number}. Pay it so we can prepare your order | yes |
| `occasion_reminder_d3` | 09:00 Riyadh, 3 days before the event | باقي 3 أيام على مناسبتك، طلبك {number} في الموعد | 3 days to your occasion. Order {number} is on schedule | no |
| `occasion_reminder_d1` | 09:00 Riyadh, 1 day before the event | مناسبتك بكرة، نوصل بين {windowStart} و{windowEnd} | Your occasion is tomorrow. We arrive between {windowStart} and {windowEnd} | yes |

- The reminders go only to requests in `deposit_paid` or `scheduled`.
- Jobs:
  - `occasion-quote-expiry`: every minute, batch 100.
  - `occasion-reminders`: every 5 minutes.
  - `occasion-balance-due`: every 5 minutes.
- Each job is idempotent, keyed by request + kind (`runOnce`), so a retry sends nothing twice. A notification that can happen again for the same request carries its moment in the key: `occasion-quoted:<id>:<quotedAt>`, `occasion-expired:<id>:<quoteExpiresAt>`; `occasion-rejected:<id>` happens once.
- Order status notifications (confirmed, out for delivery…) are the existing ones.

## 11. 1.0 impact

An unchanged 1.0 app, with the flags off:
- **New endpoints:** never called. They answer `404 FEATURE_DISABLED`.
- **`GET /v1/public/settings/client`:** `features` gains `occasions`, `kitchens` and `adha` (false). The 1.0 models ignore unknown keys (`disallowUnrecognizedKeys: false`).
- **Orders (`/v1/customer/orders…`):** the shape is unchanged apart from 4 new additive fields, which are 0 or null. No enum gains a value: `orderType: occasion` was already in 1.0's enum, and occasion orders can only be created through the new endpoints, which 1.0 never calls.
- **Payments:** `occasionPart` is null.
- **Notifications:** the new kinds and the `occasion` route reach only customers who made a request, which needs the new app.
- **Checkout, cart, catalog, scheduling:** unchanged. Occasion capacity is a separate table, so vendor capacity and `availableDays` are untouched.

## 12. Out of scope

These go to `docs/frontend/not-built-yet.md` (DSH/MOB):
- a server-side draft
- an admin creating a request by hand
- export and print
- «ذكّرني» and «تنبيهي عند التوفر»
- editing occasion types
- wallet tender and points redemption on occasion payments
- a deposit forfeit (the full refund before `preparing` is the rule)

## 13. Notes for the test plan (#827)

- The order exists from the **first payment start** (status `pending_payment`), not from the capture. The deposit capture moves it to `confirmed`.
- Capacity is held at the first `pay`: a full day → `409 DAY_FULL` before any charge, so there is no captured-then-refunded race. Two parallel first payments: one wins, and the other gets `DAY_FULL`.
- Card refunds go to the newest payment first.
- Ex A to C replace the assumed figures. The rounding is half up on VAT and on the deposit.
