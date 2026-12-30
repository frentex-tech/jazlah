# Visits contract (#166 VIS-API-1)

The API contract for farm visits (زيارات المزارع). These build against this file:
- dashboard vendor visits (#168 part A, JAZ-DSH) and admin visits (#168 part B, JAZ-DSH-2);
- mobile visits (#169 part A, JAZ-MOB);
- reserved animals (#167, `animals.md`, JAZ-API-2) and finance (#170, JAZ-API-3);
- the test plan (`docs/qa/visits-test-plan.md`).

Rules: `docs/delivery/v11-part5-playbook.md`. The owner's decisions (§3 there) are not reopened here. After this file merges, a change needs the manager's OK and an edit to this file in the API PR.

Conventions, as in the rest of the API:
- Money is integer halalas.
- A day is `yyyy-MM-dd` in Riyadh time. A time of day is `HH:mm` in Riyadh, 24 h, on the wire. An instant is an ISO 8601 UTC string.
- Clients show times in Riyadh time through the one shared formatter (`2:00 م`, never ISO).
- Errors are `{ code, message, details?, requestId }`. Validation is `400 VALIDATION_FAILED` with `details: [{ field, constraints }]`, one entry per bad field.
- Every action answers the full object, the same body as the next `GET` for that audience.
- Lists use the shared keyset page: `?cursor&limit` (`limit` 1–50, default 20) → `{ items, nextCursor }`. `nextCursor` is `null` on the last page, and the cursor is opaque.
- Common answers are not repeated below:
  - every customer route can also answer `401 UNAUTHORIZED`, `401 ACCESS_TOKEN_EXPIRED`, `403 ACCOUNT_DISABLED` (a deactivated customer) and `429 RATE_LIMITED`;
  - every vendor and admin route can also answer the 401s, `403 PERMISSION_DENIED` and `429 RATE_LIMITED`;
  - every public route can also answer `429 RATE_LIMITED`.

## 0. Decisions in this contract

These are the choices this file makes inside the owner's decisions, for the manager's review.

| # | Decision | Why |
|---|---|---|
| D1 | A paid booking starts as **`pending_payment`** and holds its seats for 15 minutes (`PAYMENT_WINDOW_MS`, the order rule). A capture makes it `booked`. If nothing is captured in time, a job sets `expired` and frees the seats. A free booking, or one paid from the wallet, is `booked` at once. | A card payment is a redirect. Without a hold, two customers could pay for the last seat. The playbook's machine starts at `booked`; `pending_payment` and `expired` come before it. |
| D2 | **Capacity counts visitors, not bookings.** A slot has `capacity` visitors. A booking of 3 visitors takes 3 seats. `SLOT_FULL` means the slot has fewer free seats than asked. | "Visitors count" is the customer's input (FR-VIS-01). |
| D3 | **Slot resolution, per vendor and day:** a date override, else a weekday override, else the admin default for that weekday (`visits.defaultSlots`). `closed: true` at the chosen level means no slots that day. | FR-VIS-02: platform defaults that each vendor can change and close. |
| D4 | **Bookings are kept when slots change.** A template change, an override or a closed day never cancels or moves a booking. Each booking keeps its own `date`, `start` and `end`. New bookings see the new slots. A slot that shrank shows `remaining = max(0, capacity − booked)`. The vendor sees kept bookings in the calendar (`keptBookings`) and cancels them one by one if needed, which refunds them in full. | No silent cancels and no stranded refunds. One rule for the admin and the vendor. |
| D5 | **`completed` and the late `no_show` are set by the system.** A `checked_in` booking becomes `completed` at 00:00 Riyadh after its day (job). There is no vendor "complete" action. The vendor can mark `no_show` any time after `startsAt`. A `booked` booking still not checked in when the check-in window closes (00:00 Riyadh two days after `date`) becomes `no_show` by the job, so nothing stays «مؤكدة» in the past. | Fewer buttons. The animal flow (#167) accepts `checked_in` and `completed` alike. |
| D6 | **The farm location** is on the vendor (`farm`: latitude, longitude, address), apart from the store pin. The vendor sets it; the admin can set it too (for the platform store). A vendor offers visits publicly only when `visitsEnabled` **and** `farm` is set. | The farm is often not the shop. The platform vendor has no store pin. |
| D7 | **Directions:** the API sends the coordinates and a ready `directionsUrl` (Google Maps universal link). On iOS the app opens Apple Maps with the coordinates itself (DoD: Maps). No Maps API key is needed. | One link that works everywhere, plus the native app on iOS. |
| D8 | **Wallet pays the whole fee or nothing.** There is no split tender. Wallet is offered only while the `wallet` flag is on. A wallet payment is one `visit_payment` wallet movement and **no `Payment` row** (as for the wallet part of an order: `payments.method` is `mada\|card` only), so the booking's `payment` is `null` and `paidWith` says `wallet`. A refund goes back to the wallet. Card and mada refunds go back to the card. | §3: existing methods (card, mada, wallet), never cash. |
| D9 | **One active booking per customer per vendor slot.** *Active* means `pending_payment`, `booked` or `checked_in`, everywhere in this file. A second `POST` for the same vendor, date and start while one is active answers `409 VISIT_ALREADY_BOOKED` with that booking's id. A retry with the same `Idempotency-Key` answers that booking **as it is now** (it stores the booking id and re-reads, as charity does). | Safe double submit (DoD). |
| D10 | **Purpose `visit_fee`** is a payment whose target is a visit booking: a new `payments.visit_booking_id` column, alongside `order_id` and `charity_contribution_id`. There is no purpose column. `PaymentResponseDto` keeps its shape. | It follows the charity pattern. The 1.x clients parse `PaymentResponseDto`. |

## 1. Flag

- The `visits` flag gates every customer, public and vendor endpoint below. When it is off: `404 FEATURE_DISABLED` with `details.feature: "visits"`, from `@RequireFeature('visits')` on the controller, before body validation.
- **Admin exceptions:** `GET`/`PUT /v1/admin/visits/settings`, `GET /v1/admin/visits/vendors` and `PUT /v1/admin/vendors/:id/visits` stay open while the flag is off, so the admin can set things up before launch (as for occasions). The admin bookings lists follow the flag.
- While the flag is off:
  - no `visit.*` realtime event is sent;
  - no reminder or visit notification is sent;
  - the payment-expiry and completion jobs still run, so no booking is stranded and late captures are still refunded.
- Clients hide every entry point while the flag is off:
  - mobile: the Services tile, the CMS link `visits`, a vendor's "Book a visit", and the bookings list in the profile;
  - dashboard: the vendor nav item «الزيارات» and the admin nav items.
- The flag itself is in `FEATURE_FLAGS`, `FeatureFlagsResponseDto` and `UpdateFeatureFlagsDto` (#1039, off by default). Mobile reads `features.visits` from `GET /v1/public/settings/client`.

## 2. Booking status machine

| Status | AR (client text) | EN | Meaning |
|---|---|---|---|
| `pending_payment` | بانتظار الدفع | Awaiting payment | Seats are held until `paymentExpiresAt` |
| `booked` | مؤكدة | Booked | The visit is confirmed |
| `checked_in` | تم الحضور | Checked in | The vendor checked the visitors in |
| `completed` | تمت الزيارة | Visit done | The day after a check-in (D5) |
| `cancelled` | ملغاة | Cancelled | See `cancelledBy`, `cancelReason` and `refundHalalas` |
| `no_show` | لم يحضر | No-show | The vendor marked it after `startsAt`, or the check-in window closed (D5); no refund |
| `expired` | انتهت مهلة الدفع | Payment expired | Nothing was captured within 15 minutes; the seats were freed |

### Transitions

| From | Action | To | Who | Money |
|---|---|---|---|---|
| (none) | `POST /customer/visits`, fee 0 | `booked` | customer | none |
| (none) | `POST /customer/visits`, fee > 0, `method: wallet` | `booked` | customer | wallet debited in the same transaction |
| (none) | `POST /customer/visits`, fee > 0, `method: mada\|card` | `pending_payment` | customer | an online attempt opens |
| `pending_payment` | `pay` (a new attempt after a failed or abandoned one) | `pending_payment` | customer | a new attempt; `paymentExpiresAt` does not move |
| `pending_payment` | the fee is captured (webhook) | `booked` | system | captured |
| `pending_payment` | `paymentExpiresAt` passes with no capture | `expired`, seats freed | system (job, every minute) | a capture that arrives later is refunded whole, and the booking stays `expired` |
| `pending_payment` | `cancel` | `cancelled` (`cancelledBy: customer`), seats freed | customer | nothing captured; a late capture is refunded whole |
| `booked` | `cancel`, at least 24 h before `startsAt` | `cancelled` (`cancelledBy: customer`) | customer | full refund to the original method |
| `booked` | `cancel`, less than 24 h before `startsAt` and before `startsAt` | `cancelled` (`cancelledBy: customer`) | customer | no refund |
| `booked` | vendor `cancel {reason}` | `cancelled` (`cancelledBy: vendor`) | vendor | full refund + push to the customer |
| `booked` | `check-in`, on the visit day or the day after (Riyadh) | `checked_in` | vendor | none |
| `booked` | `no-show`, after `startsAt` | `no_show` | vendor | no refund |
| `booked` | 00:00 Riyadh two days after `date` (the check-in window closed) | `no_show` | system (job) | no refund |
| `checked_in` | 00:00 Riyadh after `date` | `completed` | system (job) | none |

Rules:
- An action not in the table answers `409 VISIT_ACTION_NOT_ALLOWED` with `details: { status, action }`.
- The 24 h line is exact: free cancel while `now ≤ startsAt − 24 h`. The booking shows it as `freeCancelUntil`.
- The customer can't cancel once `now ≥ startsAt`; `cancel` leaves `allowedActions` then.
- `allowedActions[]` lists exactly the rows the caller can use now:
  - customer: `pay`, `cancel`;
  - vendor: `check_in`, `no_show`, `cancel`.
- `cancelled`, `no_show`, `expired` and `completed` are final.
- A cancelled or expired booking frees its seats at once. `checked_in`, `completed` and `no_show` keep them (the day is past or in progress).

## 3. Objects

### 3.1 Slot day (`VisitSlotDayDto`)

```json
{
  "date": "2027-01-07",
  "closed": false,
  "slots": [
    { "start": "09:00", "end": "12:00", "capacity": 20, "remaining": 3, "available": true },
    { "start": "16:00", "end": "19:00", "capacity": 20, "remaining": 0, "available": false }
  ]
}
```

- `remaining` = `max(0, capacity − seats taken)`. Seats are taken by `pending_payment`, `booked`, `checked_in`, `completed` and `no_show` bookings.
- `available` = `remaining > 0`.
- A slot whose `startsAt` is less than `minLeadMinutes` from now is not listed.
- A closed day has `"closed": true, "slots": []`.
- A day with no slots at all, open or closed, is listed with `"slots": []`. Mobile shows the «اليوم مكتمل» state for a day with slots that are all unavailable, and a closed day as closed.

### 3.2 Farm (`VisitFarmDto`)

```json
{
  "latitude": 24.7136,
  "longitude": 46.6753,
  "address": "مزرعة الخير، طريق الثمامة، الرياض",
  "instructions": { "ar": "ادخل من البوابة الشرقية، والموقف بجانب الحظيرة", "en": "Use the east gate; parking is next to the barn." },
  "phone": "+966112345678",
  "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753"
}
```

- `address` is free text, 2–200 characters, or `null`.
- `instructions` (amendment, #166) are the vendor's arrival notes, `{ ar, en }`, or `null` when the vendor set none. When set, either side can be `null` (at least one is set), and a set side is 1–500 characters. They show on the customer booking detail, the vendor settings and the admin vendors list, and are `null` on the public lists.
- `phone` (amendment, #166) is the store's contact phone (E.164). It is shown **only** in the customer view of the caller's own booking while the booking is `pending_payment`, `booked` or `checked_in`. It is `null` in every other status, in the vendor and admin views, in the settings, and on the public lists.
- `directionsUrl` is always built from the coordinates (D7).

### 3.3 Visit vendor (`VisitVendorDto`, public)

```json
{
  "id": "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060",
  "name": { "ar": "جزلة", "en": "Jazlah" },
  "logoUrl": "https://cdn.jazla-sa.com/vendors/6f1c2a8e/logo.png",
  "city": null,
  "isPlatform": true,
  "coverImageUrl": "https://cdn.jazla-sa.com/vendors/6f1c2a8e/cover.jpg",
  "ratingAverage": 4.6,
  "ratingCount": 128,
  "visitFeeHalalas": 5000,
  "feeCreditAvailable": true,
  "farm": { "latitude": 24.7136, "longitude": 46.6753, "address": "مزرعة الخير، طريق الثمامة، الرياض", "instructions": null, "phone": null, "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753" }
}
```

- `name`, `logoUrl` and `city` have the same shape and source as `GET /v1/public/vendors/:id`. `city` is `null` for the platform vendor.
- Amendment (#166), for the Figma card:
  - `coverImageUrl` is the store cover (the `coverUrl` of the public vendor), or `null`;
  - `ratingAverage` (one decimal) and `ratingCount` come from the ratings module (the public vendor's `ratingAvg` and `ratingCount`). Both are `null` before the first rating and while `features.ratings` is off;
  - every listed vendor is admin-approved, so the app shows «مزرعة معتمدة» without a field.
- `visitFeeHalalas: 0` means a free visit with no payment step.

### 3.4 Booking (`VisitBookingResponseDto`)

The customer view:

```json
{
  "id": "0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21",
  "number": "VS-4821",
  "status": "booked",
  "vendor": { "id": "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060", "name": { "ar": "جزلة", "en": "Jazlah" }, "logoUrl": "https://cdn.jazla-sa.com/vendors/6f1c2a8e/logo.png", "isPlatform": true },
  "farm": { "latitude": 24.7136, "longitude": 46.6753, "address": "مزرعة الخير، طريق الثمامة، الرياض", "instructions": { "ar": "ادخل من البوابة الشرقية، والموقف بجانب الحظيرة", "en": "Use the east gate; parking is next to the barn." }, "phone": "+966112345678", "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753" },
  "date": "2027-01-07",
  "start": "16:00",
  "end": "19:00",
  "startsAt": "2027-01-07T13:00:00.000Z",
  "endsAt": "2027-01-07T16:00:00.000Z",
  "visitors": 3,
  "feeHalalas": 5000,
  "feeCreditAvailable": true,
  "feeCreditHalalas": 5000,
  "paidWith": "card",
  "feePaidAt": "2027-01-02T10:01:12.000Z",
  "payment": { "id": "9a1b2c3d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", "method": "card", "status": "captured", "amountHalalas": 5000, "nextAction": null, "createdAt": "2027-01-02T10:00:05.000Z" },
  "paymentExpiresAt": null,
  "freeCancelUntil": "2027-01-06T13:00:00.000Z",
  "cancelledBy": null,
  "cancelReason": null,
  "refundHalalas": null,
  "refundStatus": null,
  "bookedAt": "2027-01-02T10:01:12.000Z",
  "checkedInAt": null,
  "completedAt": null,
  "cancelledAt": null,
  "noShowAt": null,
  "createdAt": "2027-01-02T10:00:05.000Z",
  "allowedActions": ["cancel"]
}
```

Fields:
- `number` (amendment, #166) is `VS-<n>` from a sequence that starts at 1001, the same on every view and never reused. It is on the list items and the detail, for every audience.
- `farm` is the vendor's farm **now**. It is `null` only if the vendor removed it later; the booking still shows. `farm.phone` follows §3.2.
- `feeHalalas` and `feeCreditAvailable` are copied from the vendor when the booking is made. Later vendor changes don't touch the booking.
- `feeCreditHalalas` is what the animal price may take off (§4.3). It is `feeHalalas` when all three hold, else 0:
  - `feeCreditAvailable` is true;
  - the fee was paid (card capture or wallet) and not refunded;
  - the status is `checked_in`, or `completed` less than 7 days ago (`now < completedAt + 7 days`; then 0);
  - no animal has taken it yet: once an animal registered from the booking took a credit above 0 (even one cancelled since), it is 0 in every view (#1068, P5U-5b; animals.md §3.1).
- `paidWith` is `mada`, `card` or `wallet` once the fee is paid, else `null` (free, or not paid yet). `feePaidAt` is when it was paid.
- `payment` is the latest **online** attempt in the existing `PaymentResponseDto` shape (unchanged). It is `null` for a free booking and for a wallet booking (D8). While `pending_payment`, `payment.nextAction.redirectUrl` opens the hosted page.
- `paymentExpiresAt` is set only while `pending_payment`.
- `cancelledBy` is `customer` or `vendor`. `cancelReason` is the vendor's reason, or the customer's optional one.
- `refundHalalas` is set on `cancelled` and `expired`: the amount owed back (0 when none). It is `null` otherwise.
- `refundStatus` is `pending` while a card refund waits for the provider, `refunded` once it went through (a wallet refund is `refunded` at once), and `null` when nothing is owed.

The **vendor view** (`VendorVisitBookingResponseDto`, §5.3) drops `vendor`, `farm`, `payment`, `paymentExpiresAt` and `freeCancelUntil`, and adds `customer`, `feePaid` and the vendor's `allowedActions`:

```json
{
  "id": "0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21",
  "number": "VS-4821",
  "status": "booked",
  "customer": { "id": "3c2b1a09-8f7e-4d6c-5b4a-392817160504", "name": "محمد العتيبي", "phone": "+966501234567" },
  "date": "2027-01-07",
  "start": "16:00",
  "end": "19:00",
  "startsAt": "2027-01-07T13:00:00.000Z",
  "endsAt": "2027-01-07T16:00:00.000Z",
  "visitors": 3,
  "feeHalalas": 5000,
  "feeCreditAvailable": true,
  "feeCreditHalalas": 0,
  "feePaid": true,
  "paidWith": "card",
  "feePaidAt": "2027-01-02T10:01:12.000Z",
  "cancelledBy": null,
  "cancelReason": null,
  "refundHalalas": null,
  "refundStatus": null,
  "bookedAt": "2027-01-02T10:01:12.000Z",
  "checkedInAt": null,
  "completedAt": null,
  "cancelledAt": null,
  "noShowAt": null,
  "createdAt": "2027-01-02T10:00:05.000Z",
  "allowedActions": ["check_in", "cancel"]
}
```

- `customer.name` and `customer.phone` are the account's, so the vendor can call. `name` is `null` if the customer never set one.
- `feePaid` is true when the fee was paid, even if it was refunded later (`refundStatus` shows that).

The **admin view** (`AdminVisitBookingResponseDto`) is the vendor view plus `vendor` and `payment` (as in the customer view), with `allowedActions: []`.

`animals.md` (#167, JAZ-API-2) adds the booking's reserved animals to the customer, vendor and admin **detail** (not the list items) in its own PR, with a line here. This file does not define that field.

### 3.5 Vendor visit settings (`VendorVisitSettingsDto`)

```json
{
  "vendorId": "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060",
  "visitsEnabled": true,
  "visitFeeHalalas": 5000,
  "feeCreditAvailable": true,
  "farm": { "latitude": 24.7136, "longitude": 46.6753, "address": "مزرعة الخير، طريق الثمامة، الرياض", "instructions": { "ar": "ادخل من البوابة الشرقية، والموقف بجانب الحظيرة", "en": "Use the east gate; parking is next to the barn." }, "phone": null, "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753" },
  "offered": true
}
```

- `offered` = `visitsEnabled && farm !== null`: whether customers can see and book the vendor now.

### 3.6 Overrides (`VendorVisitOverridesDto`)

```json
{
  "weekdays": [
    { "weekday": "fri", "closed": true, "slots": [] },
    { "weekday": "sat", "closed": false, "slots": [{ "start": "08:00", "end": "11:00", "capacity": 30 }] }
  ],
  "dates": [
    { "date": "2027-01-14", "closed": true, "slots": [], "keptBookings": 2 }
  ],
  "defaults": {
    "sun": [{ "start": "09:00", "end": "12:00", "capacity": 20 }, { "start": "16:00", "end": "19:00", "capacity": 20 }],
    "mon": [], "tue": [], "wed": [], "thu": [], "fri": [], "sat": []
  }
}
```

- Weekdays are `sun mon tue wed thu fri sat`.
- `defaults` is the admin template (read only here), so the dashboard can show what an unset weekday uses. The example cuts it short; the real object has every weekday.
- `dates` lists today and later only. `keptBookings` counts the active bookings (D9) on that date whose start is not in its slots any more (D4).

A **slot list** in any write (`slots`) follows these rules, or the write answers `400 VALIDATION_FAILED` on `slots`:
- at most 8 slots;
- `start < end`, both on 15-minute steps (`HH:00`, `HH:15`, `HH:30`, `HH:45`);
- the slots don't overlap and are in time order;
- `capacity` is 1–500;
- `closed: true` requires `slots: []`;
- `closed: false` with `slots: []` is refused (send `closed: true`).

**Seat counting when slots change (D4):** seats are counted per (vendor, date, start). A new slot with the same start as a kept booking counts that booking's seats. A kept booking whose start is not offered any more counts against no slot. A slot whose start moved (e.g. 16:00 to 16:30) is a new slot with no seats taken.

## 4. Money

### 4.1 The fee

- `visitFeeHalalas` is 0–100,000 (up to 1,000 SAR), set by the vendor (or the admin). Prices include VAT, as everywhere.
- The fee is per booking, not per visitor.
- `method` accepts `mada`, `card`, `wallet` and `applepay` (D8). Cash is not a value. `applepay` follows the order rule: refused until Apple Pay ships, with `422 PAYMENT_METHOD_NOT_AVAILABLE`.
- The online attempt is a normal `Payment` row (purpose `visit_fee`, D10), with the same provider, hosted page, webhook, return URL pattern and idempotent capture as charity:
  - return URL: `/v1/webhooks/payments/:provider/return/visit/:bookingId[/web/:locale]`;
  - a second webhook event for the same capture changes nothing (`payment_events` unique);
  - a capture whose amount or reference doesn't match is refused, as today.
- Wallet: one `visit_payment` movement for the fee, keyed by the booking id, in the booking's transaction. There is no `Payment` row (D8). It is refused with `409 WALLET_INSUFFICIENT` when the balance is short, and `422 PAYMENT_METHOD_NOT_AVAILABLE` when the `wallet` flag is off.

### 4.2 Refunds (playbook §3)

| Path | Refund | Where to |
|---|---|---|
| Customer cancel, at least 24 h before `startsAt` | the whole fee | the original method: the card or the wallet (below) |
| Customer cancel, less than 24 h before | 0 | — |
| No-show | 0 | — |
| Vendor cancel, any time while `booked` | the whole fee + push | the original method |
| Capture after `expired` or after a `pending_payment` cancel | the whole capture | the card |
| Free booking (fee 0) | nothing to refund | — |

How a refund is stored and retried:
- **Card or mada.** Every visit refund is a full refund of one captured payment, so it uses the existing `refunds` row: one per payment (`payment_id` unique), `status pending → refunded`, `reason: visit_cancel`. That is the late-capture path, so no new table is needed.
  - The cancel transaction writes the `pending` row and an outbox message `payments.visit-refund {paymentId}`. The outbox worker calls `provider.refund` and retries with its normal backoff until it goes through. `provider.refund` is safe to repeat on the merchant payment id.
  - On success, one transaction sets the row to `refunded`, moves the payment to `refunded` and writes one ledger `refund` entry (`order_refund_id` null, as for a late-capture refund).
  - The booking shows `refundStatus: pending`, then `refunded`. The booking is `cancelled` at once either way.
- **Wallet.** One `visit_refund` movement, keyed by the booking id, in the cancel transaction. `refundStatus` is `refunded` at once.
- A refund is owed once per booking: the unique `refunds.payment_id` and the wallet movement key make a repeated cancel, or a cancel racing the expiry job, refund nothing more.

### 4.3 Fee credit (for #167)

- While `feeCreditHalalas > 0`, the animal registered from this booking takes it off its price, **once** (playbook §3). The order total is `agreed − deposit − credit`.
- The "once" mark is on the animal side (#167, JAZ-API-2). A booking has at most one credited animal, ever (#170).
- After check-in the fee can't be refunded: the vendor can cancel only a `booked` booking, and there is no admin refund in this part. `feeCreditHalalas` is above 0 only from `checked_in` on (§3.4), until 7 days after `completedAt` (#170, §4.4). An animal that took the credit keeps it, and once any animal took it (even one cancelled since) no other animal gets it.

Worked example (the full chain is in `animals.md`):

| Step | Halalas |
|---|---|
| Visit fee, paid by card, `feeCreditAvailable: true` | 5,000 |
| Animal agreed price (#167) | 180,000 |
| Deposit (#167) | 50,000 |
| Fee credit (this booking) | 5,000 |
| **Order total = 180,000 − 50,000 − 5,000** | **125,000** |

The same fee on each path:
- customer cancels 30 h before: refund 5,000 to the card, credit 0;
- customer cancels 10 h before: refund 0, credit 0;
- vendor cancels: refund 5,000 + push, credit 0;
- no-show: refund 0, credit 0;
- checked in: credit 5,000, which the animal takes once.

### 4.4 Commission and finance

The visit fee takes the vendor's normal commission rate. This module records only the payment, the refund and the wallet movement. Finance (ledger entry types, vendor earnings, payouts) is #170 (JAZ-API-3, `20261228000400` if needed), with this timing rule (the manager's decision, from the OPS test plan):

| Booking | When the vendor's fee earning is written |
|---|---|
| `feeCreditAvailable: false`, fee captured | when the booking becomes `completed` |
| `feeCreditAvailable: true`, fee captured | deferred at completion. Then **either** the fee is credited into an animal order, and it is counted once, inside that order (#167/#170), with no separate visit-fee earning; **or** the credit lapses, and the visit-fee earning is written then. It lapses when no animal is registered within 7 days of `completedAt`, or when the credited animal is cancelled. |
| `no_show` with a paid fee | when it becomes `no_show` (nothing to credit) |
| cancelled with no refund (customer, less than 24 h) | at the cancel |
| refunded in full | never |

#### Ledger entries (#170, the manager's decision 2026-12-29)

No migration: every entry is kind `sale` in the vendor ledger, told apart by `reference_type`, and written once per (`reference_type`, `reference_id`). Each is the VAT-inclusive amount at the vendor's commission rate when it is written (sales without VAT, commission negative), sent by visits on the outbox topic `finance.visit-earnings` in the same transaction as the change.

| Entry | `reference_type` / id | Amount | Written |
|---|---|---|---|
| E1 | `visit-fee` / booking | the fee | per the timing table above. When an animal takes credit c, E1 is `fee − c`, written then, only if above 0 (the A1 cap can make c smaller than the fee) |
| E2 | `visit-fee-credit` / animal | the animal's credit c | when an animal that took credit is cancelled (the credit lapses), or when its order is cancelled or returned after slaughter |
| E3 | `animal-deposit` / animal | the deposit | when the customer cancels after paying it (forfeited), or when its order is cancelled or returned after slaughter. A vendor cancel writes nothing (full refund) |
| E4 | `order-sale` / order | the order's full subtotal | as any order, when delivered. The deposit and the credit are inside it, so each is counted once. A cancelled or returned order writes none: after slaughter, E2 and E3 are written instead |

So for a credited animal the vendor earns `(fee − c) + subtotal`: what the customer paid (fee, then agreed − c across deposit and order).

- The credit is usable **once**: an animal that took it counts even after it is cancelled, and no other animal of the booking gets it.
- `feeCreditHalalas` is 0 once `now ≥ completedAt + 7 days`. The completion job then writes E1 for the full fee of a credit-on booking whose credit no animal took.
- **After slaughter** (the manager's decision 2026-12-29): the animal was slaughtered for the customer, so the vendor keeps the deposit and the credit when the order is then cancelled (admin) or returned (failed delivery). The order's refund covers only what was paid on the order. If an admin cancel after slaughter was the vendor's fault, any compensation to the customer is a manual admin decision, outside #170.
- Nothing earned is refunded later: every refund here (cancel ≥ 24 h, vendor cancel, a late capture, a vendor animal cancel) happens in a state with no entry, and the earning states are final.
- The VAT report counts E1–E3 (#1055): each on the Riyadh day it was earned, every vendor's (the platform's too), VAT round-half-up(amount × 15/115), in `totalHalalas` and `vatHalalas` with the breakdown `visitEarnings`, `visitTotalHalalas` and `visitVatHalalas`. An order's part of `totalHalalas` is its whole sale, `total + deposit + credit`, the amount its VAT is on (animals.md D4; QA P5A2-2). Nothing is counted twice: an amount taken into an order is not an earning, and an order cancelled or returned after slaughter was never handed over (`returned` comes only from `delivery_failed`). ZATCA e-invoicing doesn't exist yet, for orders either; the visit earnings will be added to it when it is built.

## 5. Endpoints

### 5.1 Public (`visits` flag)

#### `GET /v1/public/visit-vendors?cursor&limit` → page of `VisitVendorDto` (§3.3)

```json
{ "items": [ <VisitVendorDto §3.3> ], "nextCursor": null }
```

- The vendors offering visits now (`offered`, §3.5), active (not suspended).
- The platform vendor comes first, then by Arabic name.

#### `GET /v1/public/vendors/:id/visit-slots?from&to` → slots

```json
{
  "vendorId": "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060",
  "visitFeeHalalas": 5000,
  "feeCreditAvailable": true,
  "maxVisitorsPerBooking": 10,
  "days": [ <VisitSlotDayDto §3.1> ]
}
```

- `from` defaults to today (Riyadh) and `to` to `from + 13`. At most 31 days are asked at once, or `400 VALIDATION_FAILED` on `to`.
- Days before today or after today + `bookingHorizonDays` are left out.
- A vendor that isn't offered, a suspended vendor or an unknown id answers `404 NOT_FOUND`, the same answer for all three.

### 5.2 Customer (`visits` flag)

#### `POST /v1/customer/visits` → `201` booking (§3.4)

Header `Idempotency-Key: <uuid>` is required. The same key with the same body answers that booking as it is now (D9). The same key with another body answers `422 IDEMPOTENCY_KEY_REUSED`.

```json
{ "vendorId": "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060", "date": "2027-01-07", "start": "16:00", "visitors": 3, "method": "card", "channel": "app", "locale": "ar" }
```

- `visitors` is an integer from 1 to `maxVisitorsPerBooking`, or `422 VISIT_VISITORS_LIMIT` with `details: { max }`.
- `method` is required when the vendor's fee is above 0: missing → `400 VALIDATION_FAILED` on `method`. It is ignored when the fee is 0. `channel` (`app|web`) and `locale` (`ar|en`) pick the return page, as for occasion pay.
- The slot must exist for that vendor and date now (D3), and its `startsAt` must be at least `minLeadMinutes` away. Otherwise the answer is `422 VISIT_SLOT_NOT_AVAILABLE` with `details.reason`:
  - `not_offered`: the vendor is unknown, suspended or not offered (one answer for all three, as the public slots' 404);
  - `closed`: the day is closed;
  - `no_slot`: there is no slot at that start;
  - `too_soon`: the slot starts within `minLeadMinutes`;
  - `out_of_range`: the date is before today or after the booking horizon.
- **Seats** are taken in the same transaction as the insert, with a conditional `UPDATE … SET visitors_booked = visitors_booked + :n WHERE visitors_booked + :n <= :capacity` on the slot load row (the Adha pattern). Zero rows changed → `409 SLOT_FULL` with `details: { date, start, remaining }`, the same status and shape as `DAY_FULL` and `KITCHEN_FULL` (`{ date, remaining }`), plus the slot `start`. Two customers racing for the last seats get one success and one `SLOT_FULL`.
- `409 VISIT_ALREADY_BOOKED` with `details: { bookingId }` (D9).
- Answer: a free or wallet booking is `booked`, with `payment: null`. A card or mada booking is `pending_payment`, and `booking.payment.nextAction.redirectUrl` opens the hosted page.

#### `POST /v1/customer/visits/:id/pay` → `200` booking

- Header: `Idempotency-Key`.
- Body: `{ "method": "card", "channel": "app", "locale": "ar" }`.
- Only from `pending_payment`, otherwise `409 VISIT_ACTION_NOT_ALLOWED`.
- The order retry rule applies while an online attempt is open:
  - the same method answers the open attempt again (same `redirectUrl`);
  - another method, `wallet` included, answers `409 PAYMENT_IN_PROGRESS` with `details.paymentId`, so a card and the wallet can't both be charged;
  - after 10 minutes the provider is asked, and a dead attempt is closed so a new one can open.
- `method: wallet` with no open attempt pays at once and books.

#### `GET /v1/customer/visits?when=upcoming|past&cursor&limit` → page of bookings (§3.4)

```json
{ "items": [ <VisitBookingResponseDto §3.4> ], "nextCursor": "WyIyMDI3LTAxLTA3VDEzOjAwOjAwLjAwMFoiLCIwYjhmIl0" }
```

- `upcoming`: the active bookings (D9) whose day is today or later, soonest first.
- `past`: everything else, newest first. Expired bookings are listed here too.
- The default is `upcoming`.

#### `GET /v1/customer/visits/:id` → booking

Another customer's booking answers `404 NOT_FOUND`.

#### `POST /v1/customer/visits/:id/cancel` → booking

- Body: `{ "reason": "ظرف طارئ" }`. `reason` is optional, up to 300 characters.
- The refund follows §4.2.
- A repeat on a cancelled booking answers the same booking (200) and refunds nothing more.

### 5.3 Vendor (`visits` flag)

These routes take the vendor's own store from the token, as for vendor orders.

**Without `visitsEnabled`:**
- the settings write, the overrides and the calendar answer `403 VISITS_NOT_ENABLED`;
- the bookings list, the detail and the booking actions still work, so a vendor the admin turned off can finish the bookings they have (D4);
- `GET /v1/vendor/visit-settings` always works, so the dashboard can show why visits are off.

#### `GET /v1/vendor/visit-settings` → `VendorVisitSettingsDto` (§3.5)

#### `PUT /v1/vendor/visit-settings` → `VendorVisitSettingsDto`

```json
{ "visitFeeHalalas": 5000, "feeCreditAvailable": true, "farm": { "latitude": 24.7136, "longitude": 46.6753, "address": "مزرعة الخير، طريق الثمامة، الرياض", "instructions": { "ar": "ادخل من البوابة الشرقية، والموقف بجانب الحظيرة", "en": "Use the east gate; parking is next to the barn." } } }
```

- Every field is required. `farm` can be `null`, which takes the vendor off the public list.
- `latitude` must be from 16 to 33 and `longitude` from 34 to 56 (Saudi Arabia), or `400 VALIDATION_FAILED`.
- `farm.instructions` is optional: `{ ar, en }`, each side 1–500 characters or `null` (at least one set), or `null` to clear. The phone is not sent here; it is the store's contact phone.
- `visitsEnabled` can't be sent here. It is the admin's.

#### `GET /v1/vendor/visit-slots/overrides` → `VendorVisitOverridesDto` (§3.6)

#### `PUT /v1/vendor/visit-slots/weekdays/:weekday` → `VendorVisitOverridesDto`

- Body: `{ "closed": false, "slots": [ { "start": "08:00", "end": "11:00", "capacity": 30 } ] }`.
- It sets or replaces that weekday's override.

#### `DELETE /v1/vendor/visit-slots/weekdays/:weekday` → `VendorVisitOverridesDto`

The weekday goes back to the admin default.

#### `PUT /v1/vendor/visit-slots/dates/:date` → `VendorVisitOverridesDto`

- Body as for weekdays.
- `date` is today up to today + `bookingHorizonDays`, or `400 VALIDATION_FAILED` on `date`.

#### `DELETE /v1/vendor/visit-slots/dates/:date` → `VendorVisitOverridesDto`

Every override write is audited and leaves bookings as they are (D4).

#### `GET /v1/vendor/visit-slots?from&to` → calendar

```json
{
  "days": [
    {
      "date": "2027-01-07",
      "source": "weekday",
      "closed": false,
      "slots": [ { "start": "16:00", "end": "19:00", "capacity": 20, "booked": 17, "remaining": 3 } ],
      "keptBookings": 0,
      "bookings": 4
    }
  ]
}
```

- `source` is `date`, `weekday` or `default` (D3).
- `booked` counts seats.
- `bookings` counts the day's active bookings (D9) that reached `booked`, kept ones included.
- At most 31 days are asked at once. The past is allowed (history).

#### `GET /v1/vendor/visits?from&to&status&cursor&limit` → page of bookings (vendor view §3.4)

- Filters: `from`/`to` are days (`to − from` up to 31), and `status` is one or more of `booked`, `checked_in`, `completed`, `cancelled`, `no_show` (comma list); any other value → `400 VALIDATION_FAILED`.
- Order: `startsAt` ascending, then `id`.
- The vendor sees only bookings that reached `booked` (`bookedAt` set): `pending_payment`, `expired` and bookings cancelled while `pending_payment` are not listed. Pending seats still count in the calendar.

```json
{ "items": [ <VendorVisitBookingResponseDto §3.4> ], "nextCursor": null }
```

#### `GET /v1/vendor/visits/:id` → booking (vendor view)

Another vendor's booking answers `404 NOT_FOUND`.

#### `POST /v1/vendor/visits/:id/check-in` → booking

From `booked`, on the visit day or the day after (Riyadh). Otherwise `409 VISIT_ACTION_NOT_ALLOWED`.

#### `POST /v1/vendor/visits/:id/no-show` → booking

From `booked`, once `now ≥ startsAt`.

#### `POST /v1/vendor/visits/:id/cancel` → booking

- Body: `{ "reason": "المزرعة مغلقة لظرف طارئ" }`. `reason` is required, 2–300 characters.
- From `booked`. It always refunds in full and sends the customer a push (§7).

A repeated check-in, no-show or cancel in the same state answers the same booking (200) with no second effect (double submit).

### 5.4 Admin

The routes use the staff areas `settings` (settings and vendor switch) and `orders` (bookings). A staff member without the area gets `403 PERMISSION_DENIED`.

#### `GET /v1/admin/visits/settings` → settings (open while the flag is off)

```json
{
  "defaultSlots": {
    "sun": [{ "start": "09:00", "end": "12:00", "capacity": 20 }, { "start": "16:00", "end": "19:00", "capacity": 20 }],
    "mon": [{ "start": "09:00", "end": "12:00", "capacity": 20 }, { "start": "16:00", "end": "19:00", "capacity": 20 }],
    "tue": [{ "start": "09:00", "end": "12:00", "capacity": 20 }, { "start": "16:00", "end": "19:00", "capacity": 20 }],
    "wed": [{ "start": "09:00", "end": "12:00", "capacity": 20 }, { "start": "16:00", "end": "19:00", "capacity": 20 }],
    "thu": [{ "start": "09:00", "end": "12:00", "capacity": 20 }, { "start": "16:00", "end": "19:00", "capacity": 20 }],
    "fri": [{ "start": "16:00", "end": "19:00", "capacity": 20 }],
    "sat": [{ "start": "09:00", "end": "12:00", "capacity": 20 }, { "start": "16:00", "end": "19:00", "capacity": 20 }]
  },
  "maxVisitorsPerBooking": 10,
  "bookingHorizonDays": 30,
  "minLeadMinutes": 60,
  "depositPayHours": 48
}
```

#### `PUT /v1/admin/visits/settings` → settings (open while the flag is off)

- The same body, every field required. The ranges are in §8. The slot list rules are in §3.6; an empty list means that weekday is closed by default.
- It is audited.

#### `GET /v1/admin/visits/vendors?visitsEnabled&cursor&limit` → page of vendors (open while the flag is off)

```json
{
  "items": [
    {
      "vendorId": "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060",
      "name": { "ar": "جزلة", "en": "Jazlah" },
      "isPlatform": true,
      "status": "active",
      "visitsEnabled": true,
      "visitFeeHalalas": 5000,
      "feeCreditAvailable": true,
      "farm": { "latitude": 24.7136, "longitude": 46.6753, "address": "مزرعة الخير، طريق الثمامة، الرياض", "instructions": { "ar": "ادخل من البوابة الشرقية، والموقف بجانب الحظيرة", "en": "Use the east gate; parking is next to the barn." }, "phone": null, "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753" },
      "offered": true
    }
  ],
  "nextCursor": null
}
```

`status` is the vendor status (`active` or `suspended`). A suspended vendor is never offered.

Every vendor, platform first, then by Arabic name. `visitsEnabled=true|false` filters.

Staff with the `settings` **or** the `orders` area can read this list (amendment, #166; the `GET /admin/dishes` pattern). The `PUT` routes stay `settings` only.

#### `PUT /v1/admin/vendors/:id/visits` → `VendorVisitSettingsDto` (open while the flag is off)

- Body: `{ "visitsEnabled": true, "visitFeeHalalas": 5000, "feeCreditAvailable": true, "farm": { … } | null }`.
- Only `visitsEnabled` is required. The other fields are optional and checked as in §5.3, so the admin can set up the platform store.
- It is audited.

#### `GET /v1/admin/visits?vendorId&status&from&to&cursor&limit` → page of bookings (admin view)

```json
{ "items": [ <AdminVisitBookingResponseDto §3.4> ], "nextCursor": null }
```

Every status (any of the 7), `startsAt` ascending. `from`/`to` as for the vendor list.

#### `GET /v1/admin/visits/:id` → booking (admin view)

There are no admin booking actions in this part (§11).

## 6. Realtime

The existing gateway: namespace `/rt`, Redis pub/sub across replicas, `Realtime.emitTo` after commit.

| Event | Room | When | Payload |
|---|---|---|---|
| `visit.booked` | `vendor:{vendorId}` | a booking becomes `booked` (at create, free or wallet; at capture, card or mada) | `{ "bookingId": "0b8f3d6c-…", "vendorId": "6f1c2a8e-…", "status": "booked", "date": "2027-01-07", "start": "16:00", "end": "19:00", "visitors": 3 }` |
| `visit.cancelled` | `vendor:{vendorId}` | a `booked` booking is cancelled, by the customer or the vendor | `{ "bookingId": "0b8f3d6c-…", "vendorId": "6f1c2a8e-…", "status": "cancelled", "date": "2027-01-07", "start": "16:00", "end": "19:00", "visitors": 3, "cancelledBy": "customer" }` |

- For vendors, `organisationId` in the token is the vendor id, so the room is `vendor:{vendorId}`.
- The events are sent only while `visits` is on.
- A vendor dashboard on any replica gets `visit.booked` in under 1 s. CI proves it with two API instances.
- The client re-reads the calendar or the list over HTTP. The payload is a hint, and an event can be missed while disconnected. After a reconnect, the dashboard re-reads.
- Nothing is sent to customers on the socket. They get pushes (§7).

## 7. Notifications and jobs

### 7.1 Customer notifications (push + inbox)

They are sent only while `visits` is on. Every one has route `visit` and id `<bookingId>`. Mobile opens the booking detail.

| Kind | When | AR title / body | EN title / body |
|---|---|---|---|
| `visit_booked` | the booking becomes `booked` | «تم تأكيد زيارتك» / «زيارتك لـ{vendorName} يوم {day} الساعة {time}» | "Your visit is booked" / "Your visit to {vendorName} on {day} at {time}" |
| `visit_reminder_24h` | 24 h before `startsAt` | «تذكير بزيارتك» / «زيارتك لـ{vendorName} يوم {day} الساعة {time}» | "Visit reminder" / "Your visit to {vendorName} is on {day} at {time}" |
| `visit_reminder_2h` | 2 h before `startsAt` | «زيارتك بعد ساعتين» / «موعدك في {vendorName} الساعة {time}، والاتجاهات في تفاصيل الحجز» | "Your visit is in 2 hours" / "Your visit to {vendorName} is at {time}. Directions are in the booking." |
| `visit_cancelled_by_vendor` | the vendor cancels | «ألغى البائع زيارتك» / «ألغى {vendorName} زيارتك يوم {day}، وسنعيد لك رسوم الزيارة كاملة» (the part after the comma only when the fee is above 0) | "The vendor cancelled your visit" / "{vendorName} cancelled your visit on {day}. We'll refund the visit fee in full." (the second sentence only when the fee is above 0) |

Template values:
- `{vendorName}`: in the recipient's language.
- `{day}`: the Riyadh day, in the shared server format, «الخميس 7 يناير» / "Thursday 7 January".
- `{time}`: `start` in the shared format, «4:00 م» / "4:00 PM".
- The texts have no visitor count, so they need no plurals.

The vendor gets the realtime event (§6), not a push.

### 7.2 Jobs

They are repeating BullMQ jobs (`keepJobScheduled`), and each one locks and re-checks the booking before acting.

| Job | Cadence | What |
|---|---|---|
| `visit-payment-expiry` | every minute | `pending_payment` past `paymentExpiresAt` → `expired`, seats freed. A late capture is refunded whole by the webhook path. |
| `visit-reminders` | every 5 minutes | `booked` bookings. The 24 h reminder is sent when `startsAt − 24 h ≤ now < startsAt − 2 h` and the booking was booked before `startsAt − 24 h`. The 2 h reminder is sent when `startsAt − 2 h ≤ now < startsAt` and the booking was booked before `startsAt − 2 h`. Each goes once, through the outbox key `visit-reminder-24h:{bookingId}` or `visit-reminder-2h:{bookingId}`. None goes while the flag is off. |
| `visit-completion` | every 15 minutes | `checked_in` whose `date` is before today (Riyadh) → `completed`. `booked` whose `date` is two or more days before today → `no_show` (D5). |

There is no SMS and no email. An `expired` booking sends nothing: the customer is on the payment page or comes back to the booking detail, which shows «انتهت مهلة الدفع».

## 8. Settings

One singleton table `visit_settings`. It is read and written through §5.4 and seeded by the migration.

| Key | Default | Range | Used by |
|---|---|---|---|
| `visits.defaultSlots` | §5.4 example: every day 09:00–12:00 and 16:00–19:00 with 20 visitors each, and Friday 16:00–19:00 only | §3.6 slot rules per weekday | slots (D3) |
| `visits.maxVisitorsPerBooking` | 10 | 1–50 | booking |
| `visits.bookingHorizonDays` | 30 | 1–90 | slots, booking, date overrides |
| `visits.minLeadMinutes` | 60 | 0–1440 | slots, booking |
| `visits.depositPayHours` | 48 | 1–168 | **#167** (deposit window, playbook §3). It is stored and edited here so the admin has one visits page; `animals.md` defines its use. |

These rules are code constants, not settings:
- the free cancel window is 24 h (§3);
- the payment hold is 15 minutes (`PAYMENT_WINDOW_MS`);
- the reminders are at 24 h and 2 h.

Vendor fields (§3.5):

| Field | Default | Range | Who sets it |
|---|---|---|---|
| `visitsEnabled` | `false` | boolean | admin only |
| `visitFeeHalalas` | 0 | 0–100,000 | vendor, admin |
| `feeCreditAvailable` | `false` | boolean | vendor, admin |
| `farm` | `null` | latitude 16–33, longitude 34–56, address 2–200 characters or `null`, instructions `null` or `{ar, en}` with each side 1–500 characters or `null`, at least one set | vendor, admin |

## 8a. Media

None. Visits upload no files. The animal photo is `animals.md` (#167).

## 9. Migration `20261228000100_visits`

The migration is additive.

| Change | Detail |
|---|---|
| `vendors` | add `visits_enabled` boolean not null default false; `visit_fee_halalas` int not null default 0, check 0–100000; `fee_credit_available` boolean not null default false; `farm_latitude` and `farm_longitude` double null; `farm_address` text null. Check: both coordinates null or both set. |
| `visit_settings` (new) | singleton: `default_slots` jsonb, `max_visitors_per_booking`, `booking_horizon_days`, `min_lead_minutes`, `deposit_pay_hours`, with range checks. One row is seeded with the §8 defaults. |
| `vendor_visit_overrides` (new) | `id`, `vendor_id` → vendors, `weekday` text null, `date` date null, `closed` boolean, `slots` jsonb, `created_at`, `updated_at`. Checks: exactly one of `weekday`/`date`; `weekday in ('sun','mon','tue','wed','thu','fri','sat')`; closed ⇒ `slots = '[]'`. Unique (`vendor_id`, `weekday`) and (`vendor_id`, `date`). |
| `visit_bookings` (new) | `id`, `user_id` → users, `vendor_id` → vendors, `date` date, `start_minute` and `end_minute` int, `starts_at` and `ends_at` timestamptz, `visitors` int check ≥ 1, `status` text with a check on the 7 values, `fee_halalas` int ≥ 0, `fee_credit_available` boolean, `fee_paid_with` text null check (`mada`, `card`, `wallet`), `fee_paid_at` timestamptz null, `payment_expires_at`, `booked_at`, `checked_in_at`, `completed_at`, `cancelled_at`, `no_show_at` timestamptz null, `cancelled_by` text null check (`customer`, `vendor`), `cancel_reason` text null, `refund_halalas` int null, `refund_status` text null check (`pending`, `refunded`), `created_at`, `updated_at`. Partial unique (`user_id`, `vendor_id`, `date`, `start_minute`) where `status in ('pending_payment','booked','checked_in')`. Indexes: (`vendor_id`, `starts_at`), (`user_id`, `starts_at` desc), (`status`, `starts_at`), (`status`, `payment_expires_at`). |
| `visit_slot_loads` (new) | `vendor_id`, `date`, `start_minute`, `visitors_booked` int check ≥ 0. Primary key (`vendor_id`, `date`, `start_minute`). It is the seat counter (§5.2). |
| `payments` | add `visit_booking_id` uuid null → visit_bookings. `payments_one_target_check` is replaced to allow exactly one of `order_id`, `charity_contribution_id`, `visit_booking_id`. Index on `visit_booking_id`. |
| `notifications` | add `visit_booking_id` uuid null → visit_bookings. The one-target check is replaced to include it. It gives route `visit`. |
| `wallet_transaction_kind` | add the values `visit_payment` and `visit_refund` (`ALTER TYPE … ADD VALUE`). |
| `refunds` | no change. A visit refund is a row with `reason: visit_cancel` on the booking's payment (§4.2). |

The Prisma models are `VisitSettings`, `VendorVisitOverride`, `VisitBooking` and `VisitSlotLoad`. The status and weekday are text with checks, so they add no Postgres enum.

### 9.1 Amendment migration (#166, timestamp from the manager)

| Change | Detail |
|---|---|
| `visit_bookings` | add `number` SERIAL, unique, starting at 1001 (shown `VS-<number>`). |
| `vendors` | add `farm_instructions_ar` and `farm_instructions_en` text null, each null or 1–500 characters. Both null means `instructions: null`. |

## 10. Error codes (new)

| Code | HTTP | `details` |
|---|---|---|
| `SLOT_FULL` | 409 | `{ date, start, remaining }`, like `DAY_FULL`/`KITCHEN_FULL` |
| `VISIT_SLOT_NOT_AVAILABLE` | 422 | `{ reason: not_offered \| closed \| no_slot \| too_soon \| out_of_range }` |
| `VISIT_VISITORS_LIMIT` | 422 | `{ max }` |
| `VISIT_ALREADY_BOOKED` | 409 | `{ bookingId }` |
| `VISIT_ACTION_NOT_ALLOWED` | 409 | `{ status, action }` |
| `VISITS_NOT_ENABLED` | 403 | — (a vendor without `visitsEnabled`, §5.3) |

These already exist and are reused:
- `FEATURE_DISABLED` (404), `NOT_FOUND` (404), `VALIDATION_FAILED` (400);
- `IDEMPOTENCY_KEY_REUSED` (422);
- `PAYMENT_IN_PROGRESS` (409), `PAYMENT_METHOD_NOT_AVAILABLE` (422), `WALLET_INSUFFICIENT` (409);
- `PERMISSION_DENIED` (403), `ACCOUNT_DISABLED` (403).

The AR and EN messages go in `error-messages.constants.ts`, for example:
- `SLOT_FULL`: «الموعد اكتمل، اختر موعدًا آخر» / "This slot is full. Pick another one.";
- `VISIT_ALREADY_BOOKED`: «عندك حجز في نفس الموعد» / "You already have a booking at this time.".

## 11. Out of scope (goes in `docs/frontend/not-built-yet.md`)

- Admin actions on a booking (cancel, refund, move). The admin reads only.
- Moving a booking to another slot. The customer cancels and books again.
- Partial refunds of a visit fee.
- A push to the vendor. The vendor gets realtime only.
- An SMS for a booking or reminder.
- Per-visitor pricing.

## 12. 1.0 / 1.1 / 1.2 impact

An unchanged store app (1.0, 1.1 or 1.2), with `visits` off in production:
- **New endpoints:** never called. They answer `404 FEATURE_DISABLED`.
- **`GET /v1/public/settings/client`:** `features` gains `visits` (false). The apps ignore unknown keys (#1039, as with `feed`/`chat`).
- **Payments:** `PaymentResponseDto` is unchanged. `visit_booking_id` is a column only, and the order and charity paths don't change.
- **Notifications:** route `visit` is a new value. The generated Dart enum has `unknownDefaultOpenApi`, and the inbox and push taps open only the routes they know, so on an old app a visit row shows its text and opens nothing (as for feed in Part 4). The visit kinds go only to customers who booked, which takes the new app.
- **Wallet:** `visit_payment` and `visit_refund` are new `kind` values. The 1.1 and 1.2 wallet screen maps unknown kinds to «أخرى» (`walletKindOther`, `wallet_screen.dart`). They appear only for customers who paid a visit fee from the wallet.
- **Order `source`:** this file adds none (`animal` is #167's, `animals.md`).
- **Vendors:** the public vendor endpoints don't change. The new vendor fields appear only in the new visit DTOs.

## 13. Acceptance tests (CI)

| # | Test |
|---|---|
| VIS-1 | **SLOT_FULL under concurrency:** a slot with 2 seats left; two customers book 2 visitors each in parallel → one `booked` or `pending_payment`, one `409 SLOT_FULL`; the calendar shows `remaining: 0`. |
| VIS-2 | **Closed override hides slots:** a date override `closed: true` → public slots show that day `closed: true, slots: []`, and booking it answers `VISIT_SLOT_NOT_AVAILABLE` (`closed`). A weekday override replaces the default, and deleting it restores the default. |
| VIS-3 | **Realtime across two instances:** a booking made on instance 1 → the vendor socket on instance 2 gets `visit.booked` in < 1 s with the payload. A cancel → `visit.cancelled`. With the flag off → no event. |
| VIS-4 | **Refund per cancel path:** a card-paid booking cancelled 25 h before → one refund of the full fee; 23 h before → none (`refundHalalas: 0`); vendor cancel → full refund + `visit_cancelled_by_vendor`; no-show → none; a wallet-paid booking → `visit_refund` movement; a late capture after `expired` → refunded whole; a repeated cancel → no second refund. |
| VIS-5 | **Flag off:** every public, customer and vendor route answers `FEATURE_DISABLED`; the admin settings and the vendor switch stay open; no reminders and no events. |
| VIS-6 | **Payment:** card booking → `pending_payment` with `redirectUrl`; webhook capture → `booked` + `visit_booked` + `visit.booked`; a duplicate webhook changes nothing; expiry → `expired` and the seats are freed. |
| VIS-7 | **Idempotency and double submit:** the same `Idempotency-Key` → the same booking; another key for the same slot → `VISIT_ALREADY_BOOKED`; a double check-in or cancel → one effect. |
| VIS-8 | **Roles and ownership:** another customer's booking → 404; another vendor's booking → 404; a vendor without `visitsEnabled` → `VISITS_NOT_ENABLED` on settings write, overrides and calendar, while its existing bookings still work; a customer token on vendor routes → 403; a deactivated customer → `ACCOUNT_DISABLED`. |
| VIS-9 | **Reminders:** with a test clock, a booking 3 days ahead gets the 24 h reminder once and the 2 h reminder once; one booked 10 h ahead gets only the 2 h one; a cancelled one gets none. |
| VIS-10 | **Kept bookings (D4):** closing a day with bookings keeps them (`keptBookings: 2`), and they stay in the vendor list and the customer detail. |
| VIS-11 | **Action = GET:** every action answer equals the next GET for that audience (create, pay, cancel, check-in, no-show, vendor cancel, settings, overrides). |
| VIS-12 | **Fee credit:** `feeCreditHalalas` is the fee when it is allowed and paid, and 0 when cancelled, refunded, free or not allowed. |
| VIS-13 | **Completion:** a `checked_in` booking reads `completed` after the job runs the next day; a `booked` one never checked in reads `no_show` two days after its date. |
| VIS-14 | **Card refund retry:** the provider refuses the first refund → `refundStatus: pending`; the outbox retry succeeds → `refunded`, one ledger `refund` entry, payment `refunded`. |
| VIS-15 | **Pay rule:** with a card attempt open, `pay` with `wallet` → `PAYMENT_IN_PROGRESS` and the wallet is not debited; the same method answers the same `redirectUrl`. |
