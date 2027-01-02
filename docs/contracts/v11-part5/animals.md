# Reserved animals contract (VIS-API-2 #167, v1.1 Part 5)

The animal a customer chooses during a farm visit becomes theirs. The vendor registers it. The customer pays a deposit, then either schedules the slaughter (a normal carcass order) or links the animal to an open occasion request.

- This contract builds on `visits.md` (VIS-API-1 #166): the booking, its statuses, the vendor's `visitFeeHalalas` and `feeCreditAvailable`, the `visits` flag and the `visit_fee` payment.
- Every name taken from `visits.md` is marked **(visits.md)**. If that file names it differently, the two are aligned before either merges.
- Decisions are in the playbook §3, approved by the owner on 2026-12-28. This file does not reopen them.

All amounts are integer halalas, VAT included (15%). All timestamps are UTC ISO-8601; clients show them in Riyadh time with the shared formatter. Module: `src/modules/visits/` (four layers; the animal is an aggregate of the visits module).

## 0. Decisions in this contract

| # | Decision | Why |
|---|---|---|
| D1 | `agreedPriceHalalas` **includes slaughter and cutting** (the Figma copy says «شامل الذبح والتقطيع»). The scheduled order adds only the chosen packaging's price and the delivery fee, priced as in the normal checkout. | Manager, 2026-12-28. |
| D2 | There is **no `source` column**. The order gets a nullable `reservedAnimalId` (like `occasionRequestId`) and a derived, response-only `source`: `occasion` when `occasionRequestId` is set (also an occasion's order with a linked animal, §4.4), `animal` when only `reservedAnimalId` is set, otherwise `cart`. `orderType` stays `carcass` (an existing value). | A response field the 1.x apps don't have is ignored by them (§10). No backfill is needed, and no stored enum can drift. |
| D3 | The order line carries the **full** agreed price. The deposit and the visit-fee credit are two new order amounts, `depositHalalas` and `visitFeeCreditHalalas`, subtracted from the total. | The order stays the one record of the sale. The deposit is counted once, in the order (§3 commission; #170). |
| D4 | VAT on an animal order is computed on the whole sale (`total + deposit + credit`), not on the remaining amount. | The deposit and the credit are prepayments, not discounts. Approved by the manager (§13 Q2). |
| D5 | `animal_deposit` is not a new enum value. A payment points at its target by column: a new nullable `payments.reserved_animal_id`, and `payments_one_target_check` widens to three targets. "Purpose `animal_deposit`" in the playbook means a payment with this target. | This is how the code models payment targets today (orders, charity contributions). |
| D6 | The animal gets its own scheduling calls (days, options, quote, schedule) and does **not** use the cart. `POST /schedule` answers the same shape as place-order (`{ order, payment }`). | Manager, 2026-12-28: the animal can't go into a cart, and the existing payment screen must work with the order id. |
| D7 | Linking to an occasion is possible only for **Jazlah's own store** (platform vendor) animals. Occasion requests have no vendor: every occasion order goes to the platform vendor. "Same vendor" (§3) therefore means "the animal's vendor is the platform vendor". | It follows from the occasions model. |
| D8 | An animal schedule order counts **1 carcass** against the vendor's daily carcass capacity (`CapacityService.reserve`). Checkout counts 0 carcasses on ordinary days today (an ASSUMPTION in `place-order.use-case.ts`). | Each animal is one whole carcass, which really does take a place on the day. |

## 1. Flag `visits`

`visits` (visits.md) gates every route below. When it is off:
- every route answers `404 FEATURE_DISABLED` (`details.feature = "visits"`) before validation;
- the pay-window job does nothing;
- no notices are sent;
- clients hide «مواشيّ» and every animal entry point.

Animals that already exist are kept unchanged. The order of an already-scheduled animal stays visible in the normal order screens; it is a normal order.

## 2. Status machine

### 2.1 Animal

| From | Action | To | Who | Notes |
|---|---|---|---|---|
| — | register | `reserved` | vendor (the booking's vendor) | Only from a booking that is `checked_in` or `completed` (visits.md), for that booking's customer. `depositDueAt = registeredAt + visits.depositPayHours` (default 48). |
| `reserved` | pay deposit (captured) | `deposit_paid` | customer | A wallet payment is captured at once. A card/mada payment while the provider is pending leaves the animal in `reserved` with `depositPayment.status = initiated` (§3.1 `paymentPending`). |
| `reserved` | deposit not paid by `depositDueAt` | `cancelled` (`reason = deposit_expired`) | job | Push + inbox to the customer and the vendor. A payment captured after this is refunded in full, automatically. |
| `reserved`, `deposit_paid` | customer cancels | `cancelled` (`reason = customer_cancelled`) | customer | A paid deposit is **not refunded** and becomes the vendor's earnings (#170). |
| `reserved`, `deposit_paid` | vendor cancels | `cancelled` (`reason = vendor_cancelled`) | vendor | A paid deposit is refunded **in full to the original method**. Push + inbox to the customer. |
| `deposit_paid` | schedule | `scheduled` | customer | Creates the order (§4.3). `orderId` is set. |
| `scheduled` | the order expires unpaid, or is cancelled before slaughter | `deposit_paid` | system | `orderId` is cleared and `previousOrderIds` keeps it. The customer can schedule again. The deposit and credit are untouched. |
| `scheduled` | the order is slaughtered (`slaughteredAt` set) or reaches `delivered`/`collected` | `slaughtered` | system | Final. |
| `deposit_paid` | link to occasion | `linked_occasion` | customer | §4.4. `occasionRequestId` is set. |
| `linked_occasion` | the occasion request is cancelled (paid or not) or expires, before slaughter | `deposit_paid` | system | `occasionRequestId` is cleared. The occasion's own refund follows the occasion rules; the animal's deposit and credit stay with the animal (C10). |
| `linked_occasion` | the occasion order is slaughtered/delivered | `slaughtered` | system | Final. |

- Final states: `slaughtered` and `cancelled`.
- The animal has no `cancelled` path after `scheduled` or `linked_occasion`: cancelling goes through the order or the occasion. When either is cancelled, the animal goes back to `deposit_paid` as above.
- "Before slaughter" means the order has no `slaughteredAt`. An order cancelled after slaughter keeps the animal `slaughtered`.

Client text (AR / EN):

| Status | AR | EN |
|---|---|---|
| `reserved` | عربون مستحق | Deposit due |
| `deposit_paid` | عربون مدفوع | Deposit paid |
| `scheduled` | مجدول: {date} (`order.fulfilmentDate`, Riyadh date, shared formatter) | Scheduled: {date} |
| `linked_occasion` | مرتبط بطلب مناسبة | Linked to an occasion |
| `slaughtered` | تم الذبح | Slaughtered |
| `cancelled` | ملغى | Cancelled |

Cancel reasons (`cancelReason`):
- `deposit_expired`: «انتهت مهلة دفع العربون» / "The deposit wasn't paid in time"
- `customer_cancelled`: «ألغيته أنت» / "You cancelled it"
- `vendor_cancelled`: «ألغاه البائع» / "The seller cancelled it"

The vendor sees the same codes with vendor wording in the dashboard.

### 2.2 `allowedActions` (customer)

The list is ordered and computed on the server; the client shows only these.

| Status | `allowedActions` |
|---|---|
| `reserved`, no payment pending | `pay_deposit`, `cancel` |
| `reserved`, a deposit payment pending (`initiated`) | `pay_deposit`, `cancel` (C9) |
| `deposit_paid` | `schedule`, `link_occasion` (only when D7 holds, the `occasions` flag is on (C11) and the customer has a `needs_quote` request with no animal), `cancel` |
| `scheduled` | — (the order screen has its own actions; `order.id` is in the response) |
| `linked_occasion` | — |
| `slaughtered`, `cancelled` | — |

Note (C9): while a card/mada deposit is pending, `pay_deposit` stays listed. The same Idempotency-Key resumes the same attempt; a new key cancels the pending attempt at the provider and opens a new one, the way occasions do (#962).

Vendor `allowedActions`: `cancel` while `reserved` or `deposit_paid`.

## 3. Shapes

### 3.1 `ReservedAnimal` (customer)

```json
{
  "id": "3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d",
  "number": "AN-000123",
  "status": "deposit_paid",
  "bookingId": "8a1b2c3d-0000-4e5f-8a9b-0c1d2e3f4a5b",
  "vendor": { "id": "0b9c8d7e-6f5a-4b3c-9d2e-1f0a9b8c7d6e", "nameAr": "مزرعة الخير", "nameEn": "Al Khair Farm", "isPlatform": false },
  "product": { "id": "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a", "nameAr": "نعيمي", "nameEn": "Naimi", "imageUrl": "https://cdn.jazla-sa.com/products/naimi.webp" },
  "size": { "id": "9e8d7c6b-5a4f-4e3d-2c1b-0a9f8e7d6c5b", "nameAr": "جذع", "nameEn": "Jadha" },
  "tagNumber": "SA-4471",
  "weightKg": 38.5,
  "ageMonths": 14,
  "photo": { "id": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "url": "https://storage.jazla-sa.com/private/…?X-Amz-Expires=900" },
  "agreedPriceHalalas": 210000,
  "depositHalalas": 50000,
  "visitFeeCreditHalalas": 5000,
  "remainingBeforeFeesHalalas": 155000,
  "depositDueAt": "2026-12-30T09:00:00.000Z",
  "depositPayment": { "id": "7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d", "method": "mada", "status": "captured", "amountHalalas": 50000, "nextAction": null, "createdAt": "2026-12-28T10:05:00.000Z" },
  "depositPaidWith": "mada",
  "paymentPending": false,
  "refundStatus": null,
  "paymentMethods": {
    "items": [ { "method": "mada", "isAvailable": true, "reason": null },
               { "method": "card", "isAvailable": true, "reason": null },
               { "method": "wallet", "isAvailable": false, "reason": "INSUFFICIENT_BALANCE" } ],
    "walletBalanceHalalas": 12000,
    "totalHalalas": 50000
  },
  "order": null,
  "occasionRequestId": null,
  "cancelReason": null,
  "cancelNote": null,
  "allowedActions": ["schedule", "cancel"],
  "registeredAt": "2026-12-28T09:00:00.000Z",
  "depositPaidAt": "2026-12-28T10:06:12.000Z",
  "scheduledAt": null,
  "slaughteredAt": null,
  "cancelledAt": null,
  "updatedAt": "2026-12-28T10:06:12.000Z"
}
```

Field rules:
- **`weightKg`** (number, 1 decimal, 0.1–2000) and **`ageMonths`** (integer, 0–240) are optional; they are `null` when the vendor didn't enter them.
- **`photo`** is `null` without a photo. Its `url` is a presigned GET that lives as long as every private file's link (`STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS`, 5 minutes by default; P5A-2); the client re-reads the animal for a new one.
- **`visitFeeCreditHalalas`** comes from the booking's `feeCreditHalalas` (visits.md). That is the booking-time `feeHalalas` when `feeCreditAvailable` was true and the fee was captured and not refunded; otherwise it is 0.
  - **Once per booking:** the first animal registered from a booking that can take some of it (a credit above 0 after the cap below) takes the credit. An earlier animal whose deposit is its agreed price gets `0` and leaves it to the next one. Animals after the credited one get `0` (manager decision, P5A-4).
  - If the credited animal is cancelled, the credit lapses (#170, visits.md §4.4): the vendor earns it, and no other animal from that booking can take it.
  - The database holds this with a partial unique index on `credited_booking_id` (§9).
  - It is fixed at registration and subtracted once, in the order.
  - **Capped (A1):** credit = min(booking `feeCreditHalalas`, agreed − deposit). So deposit + credit never exceeds agreed, and `priceOrder` never throws. With deposit = agreed the credit is 0, and the order total is packaging + delivery.
- **`remainingBeforeFeesHalalas`** = agreed − deposit − credit, never below 0. Delivery and packaging come on top (§4.3).
- **`depositPayment`**: the captured deposit payment (the one kept, even when a later attempt was refunded as a late capture), else the latest attempt; `null` before any (P5A-1). Same shape as `PaymentResponseDto`.
- **`depositPaidWith`**: `mada | card | wallet`, or `null` before the deposit is paid. A wallet deposit has no Payment row (payments are `mada | card` only, as visits.md), so `depositPayment` stays `null` for it.
- **`refundStatus`**: `null`, or `pending | refunded` after a vendor cancel of a paid deposit. A card refund retries through the outbox (`payments.animal-deposit-refund`); a wallet refund is `refunded` at once.
- **`paymentPending`**: `true` while `depositPayment.status = initiated`. The client shows «جاري تأكيد الدفع» / "Confirming your payment".
- **`number`**: a readable reference, `AN-` + 6 digits, sequential.
- **`paymentMethods`** (B3): the deposit's methods in the checkout shape (`PaymentMethodListResponseDto`: `items[{method, isAvailable, reason}]`, `walletBalanceHalalas`, `totalHalalas` = the deposit).
  - Only `mada`, `card` and `wallet` are listed; `wallet` only when the `wallet` flag is on, and unavailable with `INSUFFICIENT_BALANCE` below the deposit (no split for the deposit).
  - `null` when the animal isn't `reserved`.
- **`order`** (B4): `{ id, number, status, fulfilmentDate, expiresAt } | null`, the current schedule order. `expiresAt` is the payment window end while `pending_payment`, else `null`.
- **`cancelNote`** (B5): the vendor's note on a vendor cancel, else `null`.

### 3.2 `VendorReservedAnimal` (vendor)

The same as 3.1, minus `allowedActions`, `depositPayment.nextAction`, `paymentPending` and `paymentMethods`, plus:
- `customer { id, name, phone }`, with the phone shown in full to the booking's vendor as for orders;
- `vendorAllowedActions` (`["cancel"]` or `[]`);
- `order` as in 3.1 (`{ id, number, status, fulfilmentDate, expiresAt } | null`).

### 3.3 List items

`GET` lists return `{ "items": [ReservedAnimal…], "nextCursor": "eyJ…" | null }` with the standard keyset cursor (pagination area). They are ordered by `registeredAt` desc, then `id`. Page size `limit` is 1–50, default 20.

## 4. Endpoints

All are under the `visits` flag. Customer routes need the customer audience; vendor routes need the vendor audience and the vendor's `visitsEnabled` (visits.md; otherwise `403 VISITS_NOT_ENABLED` (visits.md)).

### 4.1 Vendor: register and cancel

**`POST /v1/vendor/visits/:bookingId/animals`** (`:bookingId` = `VisitBooking.id`, visits.md)

Request:
```json
{
  "productId": "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a",
  "sizeId": "9e8d7c6b-5a4f-4e3d-2c1b-0a9f8e7d6c5b",
  "tagNumber": "SA-4471",
  "weightKg": 38.5,
  "ageMonths": 14,
  "photoMediaId": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
  "agreedPriceHalalas": 210000,
  "depositHalalas": 50000
}
```

Rules:
- The booking is this vendor's and is `checked_in` or `completed`.
- The product is this vendor's, active, `orderType = carcass`, and has this size. Active means published and switched on (`isAvailable`), the size too; a switched-off one is left out of `GET /v1/vendor/animals/products` and answers `404 NOT_FOUND` here (#1061).
- `tagNumber` is 1–32 characters after trim and unique among this vendor's animals that are not `cancelled`.
- `agreedPriceHalalas` is 1–100,000,000.
- `depositHalalas` is 0–agreed. A deposit of 0 skips the deposit step: the animal is created as `deposit_paid` with `depositDueAt = null`.
- `photoMediaId` is optional: the vendor's own confirmed upload, purpose `visits.animal-photo` (§5).
- Several animals may be registered from one booking.

Answer `201` with `VendorReservedAnimal`, the same shape as the next GET. The customer gets a push and inbox entry: §7.

Errors:
- `404 NOT_FOUND`: the booking doesn't exist or is another vendor's (as visits.md answers for bookings).
- `409 VISIT_ACTION_NOT_ALLOWED` (visits.md, `details { status, action: "register_animal" }`): the booking isn't `checked_in`/`completed`.
- `404 NOT_FOUND`: wrong product or size, not this vendor's, or not a carcass.
- `409 ANIMAL_TAG_TAKEN`.
- `422 ANIMAL_DEPOSIT_TOO_HIGH`: deposit > agreed.
- `404 MEDIA_NOT_FOUND`: not an own confirmed upload of this purpose.
- `400 VALIDATION_FAILED`.

**`GET /v1/vendor/animals/products`** (for the register form): this vendor's active carcass products and their sizes. A carcass product is a published, switched-on `ready_meat` product in a category an admin marked as whole animals (`isWholeAnimal`, `PATCH /v1/admin/lists/categories/{id}`), with its switched-on sizes; minced meat and cuts never show (#1068, P5U-3). Registering any other product is `404 NOT_FOUND`.
```json
{ "items": [ { "id": "5d4c3b2a-…", "nameAr": "نعيمي", "nameEn": "Naimi", "sizes": [ { "id": "9e8d7c6b-…", "nameAr": "جذع", "nameEn": "Jadha" } ] } ] }
```
Ordered as the vendor's catalog; no cursor (a vendor has few carcass products).

**`GET /v1/vendor/animals`**: `?status=` (one of §2.1), `?bookingId=`, `?cursor=&limit=`. Answers the §3.3 list of `VendorReservedAnimal`.

**`GET /v1/vendor/animals/:id`** answers `VendorReservedAnimal`, or `404 NOT_FOUND` if it's another vendor's.

**`POST /v1/vendor/animals/:id/cancel`**

Request:
```json
{ "note": "الحيوان مرض" }
```
`note` is required, 3–300 characters, and shown to the customer.

Allowed in `reserved` or `deposit_paid`. A paid deposit is refunded in full to the original method: wallet → a wallet credit (`animal_deposit_refund`), card/mada → one full provider refund on the existing `refunds` row for that payment, retried through the outbox `payments.animal-deposit-refund` (the visits.md pattern). `refundStatus` shows the progress. Answers `200 VendorReservedAnimal`.

Errors: `409 ANIMAL_STATUS_CONFLICT` (`details.status`), `404 NOT_FOUND`.

### 4.2 Customer: list, read, pay deposit, cancel

**`GET /v1/customer/animals`** («مواشيّ»): `?status=`, `?cursor=&limit=`. Answers the §3.3 list.

**`GET /v1/customer/animals/:id`** answers `ReservedAnimal`. Errors: `404 NOT_FOUND` (also for another customer's animal).

**`POST /v1/customer/animals/:id/pay-deposit`**: header `Idempotency-Key` (UUID, required).

Request:
```json
{ "method": "mada", "channel": "app", "locale": "ar" }
```

- `method` is `mada | card | wallet` (an online method, never cash, §3).
- `wallet` pays the whole deposit from the wallet when the `wallet` flag is on, otherwise `409 WALLET_INSUFFICIENT` / `404 FEATURE_DISABLED`. There is no split.

Answer `200`:
```json
{
  "animal": { "…": "ReservedAnimal, as the next GET" },
  "payment": { "id": "7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d", "method": "mada", "status": "initiated", "amountHalalas": 50000, "createdAt": "2026-12-28T10:05:00.000Z",
               "nextAction": { "type": "redirect", "redirectUrl": "https://…", "returnUrl": "https://api.jazla-sa.com/v1/webhooks/payments/geidea/return/animal/3f6d1c2a-…" } }
}
```

- A wallet deposit answers `payment = null` (no Payment row, as visits.md), with the animal already `deposit_paid` and `depositPaidWith = wallet`.
- With `channel: "web"`, the payment stores its `webLocale` (`locale`, `ar` by default) and `returnUrl` is `/v1/webhooks/payments/<provider>/return/animal/<animalId>/web/<locale>`. `GET` and `POST` on that route answer `303` to `<web base>/<locale>/animals/result?animalId=<animalId>` without trusting provider fields or changing state. Without `channel: "web"`, `returnUrl` stays `/v1/webhooks/payments/<provider>/return/animal/<animalId>`.
- The same Idempotency-Key answers the same payment (it reopens the session while it is `initiated`).
- A new key while one is `initiated` cancels that attempt at the provider first, as occasions do (#962). Allowed only in `reserved`.
- Errors: `409 ANIMAL_STATUS_CONFLICT`; `409 ANIMAL_DEPOSIT_EXPIRED` (past `depositDueAt`; the job cancels it); `409 WALLET_INSUFFICIENT`; `422 IDEMPOTENCY_KEY_REUSED` (the same key with another body).
- The webhook is idempotent: one capture sets `deposit_paid` once. A capture that lands after the animal was cancelled is refunded in full, automatically.

**`POST /v1/customer/animals/:id/cancel`**: no body. Allowed in `reserved` or `deposit_paid` (before `scheduled`).

- A paid deposit is **forfeited**: no refund; it becomes the vendor's earnings (#170).
- The client must confirm first: «العربون غير مسترد بعد الدفع. متأكد تبي تلغي؟» / "The deposit isn't refundable once paid. Cancel anyway?"
- An `initiated` deposit payment is cancelled at the provider.
- Answers `200 ReservedAnimal`. Errors: `409 ANIMAL_STATUS_CONFLICT`.

### 4.3 Customer: schedule (no cart)

`/days` is read-only and allowed in `reserved` and `deposit_paid` (B6), so the customer can look at days before paying. `/options`, `/quote` and `/schedule` are allowed only in `deposit_paid`. Otherwise they answer `409 ANIMAL_STATUS_CONFLICT`.

Carcass days have no slots (slots exist only on Adha season days), so `slots` is always `[]` here and the animal requests take no `slotId` (C14).

**`GET /v1/customer/animals/:id/days?method=delivery|pickup&deliveryAddressId=`**

- The same response as `GET /v1/customer/checkout/days` (`CheckoutDayListResponseDto`), computed by the scheduling engine for the animal's vendor with `orderTypes = [carcass]`.
- A day without carcass capacity left is `FULL`.
- `deliveryAddressId` is required for `delivery`, as in checkout.

**`GET /v1/customer/animals/:id/options`**

Answers the cut, packaging and exclusion choices of the animal's product/size, with the same names as the cart:
```json
{
  "cuttingStyles": [ { "id": "1b2c…", "nameAr": "تقطيع مفطّح", "nameEn": "Mafatah cut", "isDefault": true } ],
  "packagings": [ { "packaging": "bags", "nameAr": "أكياس", "nameEn": "Bags", "priceHalalas": 0, "isDefault": true },
                  { "packaging": "vacuum", "nameAr": "تفريغ هواء", "nameEn": "Vacuum", "priceHalalas": 1500, "isDefault": false } ],
  "exclusionItems": [ { "id": "4d5e…", "nameAr": "بدون رأس", "nameEn": "No head" } ],
  "fulfilmentMethods": ["delivery", "pickup"],
  "pickupPoint": { "name": { "ar": "مزرعة الخير", "en": "Al Khair Farm" }, "address": "طريق الخرج، الرياض", "location": { "latitude": 24.48, "longitude": 46.98 }, "phone": "+966550000000", "hours": null }
}
```

`pickupPoint` (B8) is the animal vendor's pickup point in the cart's shape (`PickupPointResponseDto`). It is `null` when pickup isn't offered, and `hours` is `null` until a day is chosen.

**`POST /v1/customer/animals/:id/quote`**

Request (the same body as schedule, minus `paymentMethod`):
```json
{
  "fulfilment": { "method": "delivery", "addressId": "a1b2…", "date": "2027-01-04" },
  "cuttingStyleId": "1b2c…", "packaging": "vacuum", "exclusionItemIds": ["4d5e…"], "notes": null
}
```

Answer `200`:
```json
{
  "agreedPriceHalalas": 210000,
  "packagingHalalas": 1500,
  "deliveryFeeHalalas": 2500,
  "depositHalalas": 50000,
  "visitFeeCreditHalalas": 5000,
  "totalHalalas": 159000,
  "vatHalalas": 27913,
  "isAvailable": true,
  "reason": null,
  "paymentMethods": { "items": [ { "method": "mada", "isAvailable": true, "reason": null }, { "method": "card", "isAvailable": true, "reason": null }, { "method": "applepay", "isAvailable": true, "reason": null }, { "method": "wallet", "isAvailable": true, "reason": null } ], "walletBalanceHalalas": 12000, "totalHalalas": 159000 }
}
```

- `isAvailable = false` with a day reason (same codes as checkout days) when the day can't be taken now.
- `paymentMethods` (B3) are the methods for the remaining amount, in the checkout shape and by checkout's rules (COD per the operations settings and its limit; the wallet can pay part, with the rest by another method).
- The quote takes no capacity and creates nothing.

**`POST /v1/customer/animals/:id/schedule`**: header `Idempotency-Key` (UUID, required).

Request:
```json
{
  "fulfilment": { "method": "delivery", "addressId": "a1b2…", "date": "2027-01-04" },
  "cuttingStyleId": "1b2c…", "packaging": "vacuum", "exclusionItemIds": ["4d5e…"], "notes": "بدون رأس",
  "paymentMethod": "mada", "walletAmountHalalas": 0, "channel": "app", "locale": "ar"
}
```

What it does:
- It creates the order through `CreateOrderUseCase` in one transaction:
  - `orderType = carcass`, `reservedAnimalId = animal.id`, vendor = the animal's vendor;
  - one line: the product/size, quantity 1, `unitPrice = agreed + packaging price`, with the cut and exclusions as the cart snapshots them;
  - the delivery fee by the normal rule;
  - 1 carcass of capacity on the day (D8).
- `paymentMethod`, the wallet part and the COD rules are those of the normal checkout (`PaymentMethod`). Coupons and points are **not** accepted on an animal order.
- The animal becomes `scheduled` with `orderId`.

Answer `201`: the **same shape as place-order**, `OrderWithPaymentResponseDto`:
```json
{
  "order": { "…": "OrderResponseDto; orderType carcass, source animal, reservedAnimalId, depositHalalas 50000, visitFeeCreditHalalas 5000, totalHalalas 159000" },
  "payment": { "id": "…", "method": "mada", "status": "initiated", "amountHalalas": 159000, "nextAction": { "type": "redirect", "redirectUrl": "https://…", "returnUrl": "https://…" }, "createdAt": "…" }
}
```

- The existing payment screen pays it as any order (`customerCreateOrderPayment` with the order id).
- **Order views (B7):** `GET /v1/customer/orders/:id`, the vendor and admin order details and the list items carry `source` (`cart | occasion | animal`), `reservedAnimalId` (`null` for other orders), `depositHalalas` and `visitFeeCreditHalalas` (0 for other orders). They are additive fields; the 1.x apps ignore them (§10).
- **Remaining = 0** (`totalHalalas = 0`, e.g. pickup with agreed = deposit + credit): a paid order with no payment step. It is created `new` and confirmed at once by the system (as a wallet-paid order), so the vendor can prepare it. `payment = null`, and `paymentMethod` is still required and kept (#1068).
- **Unpaid past the payment window** (15 minutes, the normal `pending_payment` expiry), or **cancelled before slaughter**: the animal goes back to `deposit_paid` (§2.1). The customer can schedule again; a new order is created.
- The same Idempotency-Key answers the same order.

Errors: `409 ANIMAL_STATUS_CONFLICT`; `409 DAY_FULL` / `409 DAY_NOT_AVAILABLE` (`details.reason`); `404 NOT_FOUND` with `details.resource` `animal` or `address`; `422 ADDRESS_NOT_COVERED`; `422 OPTION_REQUIRED` / `422 OPTION_NOT_IN_PRODUCT` / `422 INCOMPATIBLE_CUTTING_PACKAGING` (as the cart); `400 VALIDATION_FAILED`; checkout's payment-method errors (`PAYMENT_METHOD_NOT_AVAILABLE`, `WALLET_INSUFFICIENT`, …) as on place-order; `422 IDEMPOTENCY_KEY_REUSED`; `409 ORDERING_PAUSED`.

**Worked example (halalas)**

| Item | Halalas | SAR |
|---|---|---|
| Agreed price (includes slaughter + cutting, D1) | 210,000 | 2,100.00 |
| Packaging: vacuum | + 1,500 | 15.00 |
| **Subtotal** (order line) | **211,500** | 2,115.00 |
| Delivery fee | + 2,500 | 25.00 |
| Deposit already paid | − 50,000 | 500.00 |
| Visit-fee credit (fee 5,000 paid, `feeCreditAvailable`) | − 5,000 | 50.00 |
| **Order total (what is paid now)** | **159,000** | 1,590.00 |
| VAT inside the whole sale (D4): round(214,000 × 15 / 115) | 27,913 | 279.13 |

The checks:
- 211,500 + 2,500 − 50,000 − 5,000 = 159,000.
- In the issue's words, agreed − deposit − credit = 210,000 − 50,000 − 5,000 = 155,000 = `remainingBeforeFeesHalalas`, and packaging and delivery come on top.

VAT covers the full consideration (D4, approved). The deposit receipt shows its VAT part as an advance, and the order nets it, so VAT is never counted twice (#170 / ZATCA follow this).

The order's priced money becomes:
- `subtotal − discount − points − deposit − visitFeeCredit + deliveryFee + serviceFee = total`;
- `priceOrder` gains `deposit` and `visitFeeCredit` (both 0 for every other order);
- a `RangeError` if `deposit + credit > subtotal`.

### 4.4 Customer: link to an occasion

**`POST /v1/customer/animals/:id/link-occasion`**

Request:
```json
{ "occasionRequestId": "6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b" }
```

Allowed when:
- the animal is `deposit_paid`;
- the animal's vendor is the platform vendor (D7);
- the request is the same customer's and is `needs_quote` (not yet quoted, A2);
- the request has no other linked animal;
- the `occasions` flag is on (C11).

Effect:
- The animal becomes `linked_occasion` with `occasionRequestId`.
- The occasion request (customer and admin views) gains `linkedAnimal { id, number, product { id, nameAr, nameEn }, size { id, nameAr, nameEn }, tagNumber, agreedPriceHalalas, depositHalalas, visitFeeCreditHalalas, prepaidHalalas }`, where `prepaidHalalas` = deposit + credit. It is `null` without a linked animal.
- **The quote adds the animal as a line of its own (A2, P5U2-1):** when the admin quotes, the API adds one line for the animal: its product and size, quantity 1, at `agreedPriceHalalas`, with no cutting, packaging, exclusions or dish. The admin's `carcassUnitHalalas` prices only the lines the customer chose. quoted = carcassUnit × the customer's carcasses + the animal's agreed price + cook extras + services + delivery.
  - The line comes back in `lines[]` with `reservedAnimalId` = the animal's id (null on the customer's lines). It is added once, and dropped on a later quote if the animal is no longer linked (released at expiry). A customer's change request (`request-change`) drops it too, back to the estimate (P5A3-1, P5A4-1): until the next quote, the request's lines, breakdown, VAT and `carcasses` are the customer's lines only, and the next quote adds the line again if the animal is still linked.
  - The order, the breakdown («1 × …») and the day's carcass count include it like any other line.
- **A cooked request takes no animal (manager decision, 2026-12-30):** link-occasion refuses a request with a cooked line (`409 ANIMAL_OCCASION_COOKED`, «ما ينفع تربط الحيوان بطلب طبخ.»), and such a request is not offered (no `link_occasion` while every open request is cooked). The customer list item has `hasCooking` for the app's link sheet. Cooking the customer's own animal needs a dish choice and a kitchen job: follow-up issue.
  - `OCCASION_QUOTE_ANIMAL_MISSING` is no longer returned (the code stays reserved).
  - The admin occasion detail shows the animal from `linkedAnimal` and `prepaidHalalas` (already in the response).
- **No match between the animal and the request's lines:** link-occasion checks only the platform vendor and `needs_quote`. A lamb can be linked to a request for goats; the admin sees the animal in the detail and its line in the quote, and can reject the request.
- **The quote must leave something to pay (#1068), now a guard only (P5A3):** a total at or under the animal's deposit + credit is refused with `422 OCCASION_QUOTE_COVERED_BY_ANIMAL` (`details.prepaidHalalas`): the customer would have no payment to make, so the request could never move. Since the quote adds the animal line at its agreed price (P5U2-1), and the customer's lines cost at least 1 halala each, the total is always above deposit + credit, so the check can't fire today. It stays as a safety net; clients keep its message.
- **The animal's deposit and credit count as already paid toward the occasion (A2):**
  - They are subtracted from the occasion's deposit first, then from the balance.
  - The occasion request shows `prepaidHalalas`, and the occasion's `depositDueHalalas` and `balanceDueHalalas` after the subtraction.
  - The occasion's order carries `reservedAnimalId`, `depositHalalas` and `visitFeeCreditHalalas` (§4.3), so the order nets them once and VAT covers the whole sale (D4).

**Worked example (halalas):**

| Item | Halalas |
|---|---|
| Admin quote: the animal line (agreed) | 210,000 |
| Other lines (rice, cooking, …) | 180,000 |
| Delivery + services | 10,000 |
| **Occasion total** | **400,000** |
| Occasion deposit (30%, `depositPct`) | 120,000 |
| Animal prepaid: deposit 50,000 + credit 5,000 | 55,000 |
| **Deposit due** = 120,000 − 55,000 | **65,000** |
| **Balance due** = 400,000 − 120,000 | **280,000** |
| Paid through the occasion = 65,000 + 280,000 = 400,000 − 55,000 | 345,000 |

If the animal prepaid more than the occasion deposit (say 150,000 against 120,000):
- deposit due is 0;
- the extra 30,000 comes off the balance (balance due 250,000);
- the request has no deposit step: its first and only payment is `pay_full`, of quoted − prepaid (250,000, the balance due), and `payments[]` is `[full]` alone (manager decision, P5A-5). A balance paid later or in cash would need the order made at acceptance; not in v1.1.

Answers `200 ReservedAnimal`.

Errors:
- `409 ANIMAL_STATUS_CONFLICT`
- `422 ANIMAL_NOT_LINKABLE` (`details.reason`: `vendor_not_platform | occasion_not_open | occasion_has_animal`)
- `404 FEATURE_DISABLED` (`details.feature = "occasions"`) when the occasions flag is off
- `404 NOT_FOUND` (also for another customer's request)

### 4.5 Booking views (added to visits.md §3.4 by #167)

The customer, vendor and admin booking responses (visits.md) gain:
```json
"animals": [ { "id": "3f6d1c2a-…", "number": "AN-000123", "status": "deposit_paid", "tagNumber": "SA-4471", "agreedPriceHalalas": 210000 } ]
```

- The list holds the animals registered from this booking, oldest first, cancelled ones included. It is `[]` before any.
- The booking list items don't carry it; only the booking detail does.
- The client opens an animal with `GET /v1/customer/animals/:id` (MOB-2's `openAnimal(animalId)`).

## 5. Media

New upload purpose `visits.animal-photo`:
- `visibility: private`;
- types `image/jpeg`, `image/png`, `image/webp`; at most 5 MB;
- `feature: 'visits'`;
- vendor audience only.

Read rules:
- The booking's vendor and the animal's customer read it through a presigned GET (`STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS`, 5 minutes by default), made by the visits module after it checks the owner.
- An admin reads it from the admin screens (later; not in #167).

## 6. Settings

| Key | Default | Range | Notes |
|---|---|---|---|
| `depositPayHours` | 48 | 1–168 | Stored in the `visit_settings` row and edited on `GET/PUT /v1/admin/visits/settings` (visits.md, API-1), so the admin has one visits page. Defined and used here: read at registration and stored on the animal as `depositDueAt`. A later change doesn't move existing animals. |

## 7. Notifications and jobs

**Job `visits-animal-deposit-expiry`:**
- Runs every minute (`keepJobScheduled`; scheduler `VisitsScheduler`, listed in `APPLICATION_SCHEDULERS`).
- Cancels in batches with a conditional update (`status = reserved AND deposit_due_at <= now`), one transaction per batch, so it's idempotent and safe beside a retry.
- It cancels an `initiated` deposit payment at the provider after the commit.
- In the same run, it sends `animal_deposit_due_soon` once, when an animal still `reserved` is within `lead` of `depositDueAt`, where `lead` = max(1 h, min(6 h, depositPayHours / 2)) (C12; 6 h at the default 48 h). It is keyed by the animal id, so a rerun doesn't send it twice.
- It does nothing while `visits` is off.

Notices: push + inbox through the outbox (`notifications.transactional`). They carry the route `animal` with the animal id, `data { route: "animal", id: "<animalId>" }` (the name mobile already uses), and the new kinds below. The 1.x apps map an unknown route to nothing (§10).

| Kind | To | When | AR | EN |
|---|---|---|---|---|
| `animal_registered` | customer | register | With a deposit: «سجّل لك {vendor} حيوانك ({tag}). ادفع العربون خلال {hours} عشان نثبت الحجز.» With deposit 0: «سجّل لك {vendor} حيوانك ({tag}). تقدر الحين تحدد موعد الذبح.» | With a deposit: "{vendor} registered your animal ({tag}). Pay the deposit within {hours} to keep it." With deposit 0: "{vendor} registered your animal ({tag}). You can now schedule the slaughter." |
| `animal_deposit_due_soon` | customer | job: `lead` before `depositDueAt`, still `reserved` (once) | «باقي {hours} على مهلة عربون الحيوان ({tag}). ادفعه عشان ما ينلغي الحجز.» | "{hours} left to pay the deposit for animal {tag}. Pay it to keep the reservation." |
| `animal_deposit_paid` | customer, vendor | the deposit is captured | «وصلنا عربون الحيوان ({tag}). تقدر الحين تحدد موعد الذبح.» / vendor: «دفع العميل عربون الحيوان ({tag}).» | "We got the deposit for animal {tag}. You can now schedule the slaughter." / vendor: "The customer paid the deposit for animal {tag}." |
| `animal_deposit_expired` | customer, vendor | job | «انتهت مهلة دفع عربون الحيوان ({tag}) وتم إلغاء الحجز.» | "The deposit for animal {tag} wasn't paid in time, so the reservation was cancelled." |
| `animal_cancelled_by_vendor` | customer | vendor cancel | With a paid deposit: «ألغى {vendor} حجز الحيوان ({tag}). بيرجع لك العربون كامل.» Without: «ألغى {vendor} حجز الحيوان ({tag}).» | With a paid deposit: "{vendor} cancelled animal {tag}. Your deposit will be refunded in full." Without: "{vendor} cancelled animal {tag}." |
| `animal_cancelled_by_customer` | vendor | customer cancel | «ألغى العميل حجز الحيوان ({tag}).» | "The customer cancelled animal {tag}." |

- `{hours}` is the real number of hours, with the unit: Arabic plural forms (ساعة / ساعتين / 3 ساعات / 11 ساعة), the same in EN (1 hour / 6 hours). Numbers use Latin digits (C12), as all app text does.
- There's no reminder before slaughter; the normal order notices cover the scheduled order (§11).
- The vendor's notices go to the vendor's staff devices as the other vendor notices do. If vendor push is not built for this audience, it is inbox-only, and the PR says so.

## 8. Error codes (new)

| Code | HTTP | AR | EN |
|---|---|---|---|
| `ANIMAL_STATUS_CONFLICT` | 409 | ما تقدر تسوي هذا الحين، حالة الحيوان تغيّرت. حدّث الصفحة. | You can't do this now; the animal's status changed. Refresh. |
| `ANIMAL_DEPOSIT_EXPIRED` | 409 | انتهت مهلة دفع العربون. | The deposit time has run out. |
| `ANIMAL_DEPOSIT_TOO_HIGH` | 422 | العربون لازم يكون أقل من السعر المتفق عليه أو يساويه. | The deposit can't be more than the agreed price. |
| `ANIMAL_TAG_TAKEN` | 409 | رقم الأذن مستخدم لحيوان ثاني. | This tag number is already used for another animal. |
| `ANIMAL_OCCASION_COOKED` | 409 | ما ينفع تربط الحيوان بطلب طبخ. | You can't link the animal to a cooked request. |
| `OCCASION_QUOTE_ANIMAL_MISSING` | 422 | العرض لازم يشمل الحيوان المرتبط بالطلب. | The quote must include the animal linked to the request. No longer returned since P5U2-1 (the quote adds the animal itself); kept reserved. |
| `OCCASION_QUOTE_COVERED_BY_ANIMAL` | 422 | مبلغ العرض ما يزيد عن المدفوع مسبقًا للحيوان، أضف باقي بنود المناسبة. | The quote doesn't exceed what the animal already paid. Add the occasion's other items. |
| `ANIMAL_NOT_LINKABLE` | 422 | ما تقدر تربط هذا الحيوان بهذا الطلب. | This animal can't be linked to that request. |

Reused: `NOT_FOUND` (another customer's or vendor's animal or booking, as visits.md), `FEATURE_DISABLED`, `VISIT_ACTION_NOT_ALLOWED` and `VISITS_NOT_ENABLED` (visits.md), `MEDIA_NOT_FOUND`, `DAY_FULL`, `DAY_NOT_AVAILABLE`, `ADDRESS_NOT_COVERED`, `OPTION_REQUIRED`, `OPTION_NOT_IN_PRODUCT`, `INCOMPATIBLE_CUTTING_PACKAGING`, `PAYMENT_METHOD_NOT_AVAILABLE`, `WALLET_INSUFFICIENT`, `IDEMPOTENCY_KEY_REUSED`, `ORDERING_PAUSED`, `VALIDATION_FAILED`.

## 9. Migration `20261228000200_reserved_animals`

All of it is additive:
- **Enums:** `reserved_animal_status` (`reserved, deposit_paid, scheduled, linked_occasion, slaughtered, cancelled`) and `reserved_animal_cancel_reason` (`deposit_expired, customer_cancelled, vendor_cancelled`).
- **Table `reserved_animals`:** id, number (sequence), booking_id, vendor_id, user_id, product_id, size_id, tag_number, weight_kg `numeric(6,1)` null, age_months int null, photo_media_id null, agreed_price_halalas, deposit_halalas, visit_fee_credit_halalas, deposit_due_at null, status, cancel_reason null, cancel_note null, order_id null, occasion_request_id null, registered_at, deposit_paid_at null, scheduled_at null, slaughtered_at null, cancelled_at null, created_at, updated_at.
  - Checks: `deposit_halalas BETWEEN 0 AND agreed_price_halalas`, `visit_fee_credit_halalas >= 0`.
  - Indexes on every FK.
  - `credited_booking_id uuid null`: the booking whose fee this animal took as credit. Partial unique `reserved_animals_credited_booking_id_key` WHERE status <> 'cancelled', so one booking credits one live animal.
  - Partial unique `reserved_animals_vendor_id_tag_number_key` (vendor_id, lower(tag_number)) WHERE status <> 'cancelled'.
  - Unique `reserved_animals_order_id_key`.
- **Table `reserved_animal_orders`:** the history of `previousOrderIds`: animal_id, order_id, created_at.
- **`orders`:**
  - `reserved_animal_id uuid null` (FK, indexed);
  - `deposit_halalas int NOT NULL DEFAULT 0` and `visit_fee_credit_halalas int NOT NULL DEFAULT 0` (metadata-only on PG17);
  - the total check is extended to include both.
- **`payments`:** `reserved_animal_id uuid null` (FK, indexed). `payments_one_target_check`, which #166 replaces to allow `visit_booking_id`, is replaced again: `num_nonnulls(order_id, charity_contribution_id, visit_booking_id, reserved_animal_id) = 1`.
- **`wallet_transaction_kind`:** adds `animal_deposit_payment` and `animal_deposit_refund` (`ALTER TYPE … ADD VALUE`), next to #166's `visit_payment` and `visit_refund`.
- **`refunds`** (the per-payment refund table charity uses) is reused for deposit refunds; no change, unless it is order-only, in which case the PR widens it the same way.
- **`notifications`:** `reserved_animal_id uuid null` (FK, indexed); the one-target check is widened.

Two scans run under ACCESS EXCLUSIVE, the CHECK re-validation on `payments`/`notifications`/`orders`: they are small at prod volume, as in the Part 2 migrations.

## 10. 1.0 / 1.1 / 1.2 impact

Checked at 1.0 `67799505`, 1.1.0 `957c48f0` and 1.2.0 `6ba97aeb` (#1025; `bec7362a` is not in the repo).
- **Order `source`:** no version's spec or generated client has a `source` field on orders. The client decodes with `disallowUnrecognizedKeys: false`, so a new `source`, `reservedAnimalId`, `depositHalalas` or `visitFeeCreditHalalas` key is ignored. `source = animal` is safe because these apps never see the field.
- **`orderType`** stays `carcass`, an existing value. None of the apps reads `orderType` on orders (`api_order_repository.dart` doesn't map it). Even an unknown value maps to `unknownDefaultOpenApi`.
- **`status`:** no new order status. The apps copy it as a string, and every switch on it has a `_ =>` arm.
- **Notification route `animal`:** 1.0 checks only `route == order`. 1.1.0 and 1.2.0 switch with `_ => null` (`notifications_repository.dart`). The notice shows in the inbox and opens nothing. This is the same as the feed routes in Part 4.
- **Endpoints the store apps call:** none changes shape (the order DTO only gains optional fields). The new routes are new.
- **Cosmetic:** an old app on the same account would show an animal order's subtotal, delivery and total, but not the deposit and credit lines, so its sum wouldn't add up on screen. Only the new client creates such orders.

## 11. Out of scope

- Changing the slaughter day after scheduling (cancel and re-schedule instead, before slaughter).
- A "2 hours before slaughter" push.
- Admin animal screens.
- Several animals in one order.
- Coupons and points on an animal order.
- Finance entries (#170, API-3): this contract only fixes the amounts finance reads; the entries are in visits.md §4.4. The deposit and the credit are counted once, inside the order: its sale is the full subtotal. A forfeited deposit and the visit fee (`fee − credit` when an animal takes credit) are vendor earnings at the vendor's commission. When the order is cancelled or returned after slaughter, the vendor keeps the deposit and the credit, and the order's refund covers only what was paid on the order (a vendor-fault compensation is a manual admin decision).

## 12. Acceptance tests (CI)

- e2e `visits-animals.e2e-spec.ts` (writes the `visits` flag; serial phase):
  - register → pay deposit (fake provider capture) → schedule → `order.totalHalalas = agreed + packaging + delivery − deposit − credit`, with the §4.3 numbers;
  - flag off → `FEATURE_DISABLED` on every route;
  - another customer's animal → 404; another vendor's booking → 404; a vendor without `visitsEnabled` → 403;
  - deposit > agreed → 422;
  - `/days` answers in `reserved` (B6); `/schedule` in `reserved` → 409;
  - `GET /v1/customer/orders/:id` of the schedule order carries `reservedAnimalId`, `depositHalalas`, `visitFeeCreditHalalas` and `source = animal` (B7);
  - double schedule with one key → one order; two keys → one `scheduled`, the second gets `ANIMAL_STATUS_CONFLICT`;
  - the schedule order expires unpaid → the animal is back to `deposit_paid` and can schedule again;
  - remaining 0 → order `confirmed` with `payment = null`, then prepared and handed over by the vendor;
  - deposit = agreed → credit 0, order total = packaging + delivery, no RangeError (A1);
  - a credit larger than agreed − deposit is capped (A1);
  - customer cancel after the deposit → no refund row; vendor cancel → a full refund to the original method; a late capture after cancel → an automatic refund;
  - link-occasion: a non-platform vendor → 422; a `quoted` request → 422 `occasion_not_open`; occasions flag off → `FEATURE_DISABLED` and no `link_occasion` in `allowedActions`; a `needs_quote` request → `linked_occasion`; the admin quote adds the animal line at its agreed price, once (P5U2-1); the §4.4 example's deposit due 65,000 and balance due 280,000; the occasion cancelled before slaughter (paid or not) → the animal back to `deposit_paid` (C10);
  - the action answer equals the next GET.
- Unit tests: the state machine (every row of §2.1), `priceOrder` with deposit and credit (0, 1 halala, deposit + credit = subtotal, over the subtotal → RangeError), and the expiry job twice → one cancel.

## 13. Manager decisions (resolved 2026-12-28)

1. **visits.md names: aligned** with API-1's draft (#1044, 2026-12-28): booking routes `/v1/{customer,vendor}/visits/:id`, statuses `pending_payment | booked | checked_in | completed | cancelled | no_show | expired`, plain `NOT_FOUND`, `VISIT_ACTION_NOT_ALLOWED`, `VISITS_NOT_ENABLED`, booking `feeCreditHalalas`, and the `visit_settings` row. Re-checked when visits.md merges.
2. **VAT (D4): on the whole sale.** The deposit is an advance payment of the same supply, so the order's VAT covers the full consideration (27,913 in the example, not 20,739). The deposit receipt shows its VAT part as an advance, and the order nets it, so VAT is never counted twice. #170 and ZATCA follow this.
3. **Capacity (D8): yes.** Each animal order takes 1 carcass of capacity on its day.
4. **Linking (D7): yes, narrowed by A2.** Only platform-vendor animals can link, only to a `needs_quote` request, one animal per request. Otherwise `link_occasion` is left out of `allowedActions`, so the client hides it.
5. **D2, D3, D5, D7, D8** are accepted as designed.

## 14. Readings made in #167 (where this contract was silent)

Approved by the manager on 2026-12-28 unless marked *for review*.

1. **Carcass products** are the vendor's published, switched-on `ready_meat` products, in a category marked `isWholeAnimal`, with at least one switched-on size (the catalog has no carcass type; manager decision 2026-12-29, #1068 P5U-3). The admin marks the category; on production that is a release step.
2. **A size's name** is its tag, otherwise its weight: «38.5 كجم» / "38.5 kg" (sizes have no name).
3. **Order `source`**: an occasion's order with a linked animal is `occasion`; `linkedAnimal` on the occasion carries the animal.
4. **Vendors get no animal notices** yet (no vendor inbox or push); the dashboard sees changes live.
5. **The provider has no cancel call**: a replaced or abandoned card attempt is cancelled on our side, and a capture that lands later is refunded in full (`late_capture`).
6. **Options** *(for review)*: the catalog has no default cut or packaging, so the first of each is `isDefault`. A product the public can no longer see answers `PRODUCT_UNAVAILABLE`, as the cart does. Packaging names (AR/EN) are the API's: صحون، أكياس، تفريغ هواء، بدون تغليف / Trays, Bags, Vacuum, No packaging.
7. **A total of 0** on schedule: nothing is paid or checked and the chosen method is only kept; the system confirms the order at once, as a wallet-paid one, so the vendor prepares it (#1068).
8. **The animal line in an occasion quote** *(for review)*: the admin quote has one carcass unit price, so "at the agreed price" means that price equals `agreedPriceHalalas`.
9. **Slaughtered** *(for review)*: the animal is `slaughtered` when its order reaches `preparing` (a carcass order enters `preparing` only with a slaughter time), or is delivered or collected. A cancelled occasion order counts as before slaughter.
10. **Field limits**: `notes` 1–500 characters, `exclusionItemIds` at most 20, `product.imageUrl` nullable; the vendor sees the customer's phone in full; `pickupPoint` is `PickupPointResponseDto`.
11. **Availability after the deposit** (manager, 2026-12-29, #1061): once the animal is `deposit_paid` or later, quote, schedule and the occasion link ignore the product's and size's `isAvailable` switch, since the animal is already set aside. The product must still be for sale (published, store active, category on), otherwise `409 PRODUCT_UNAVAILABLE`; the vendor can then cancel the animal (full refund).
