# Farm visits, reserved animals and vendor emails test plan (Part 5)

This plan covers the journeys of v1.1 Part 5:

- farm visits, epic #165:
  - #166 VIS-API-1 (slots, bookings and fees);
  - #167 VIS-API-2 (reserved animals);
  - #168 VIS-DSH-1 (dashboard);
  - #169 VIS-MOB-1 (mobile);
  - #170 VIS-API-3 (finance and the journey);
- vendor application emails, #252 NOT-API-2.

Each row gives the step, the expected HTTP status and the resulting entity status. Where money moves, it also gives the amounts in halalas, who receives them, and the refund.

- Each API row becomes one automated test, named by its id. The tests live in `services/api/test/journeys/`, and the end-to-end journey is in `visit-animal-order.e2e-spec.ts` (#170).
- The rows in the UI sections are checks on staging, followed by production with the flag on.
- The working rules and the Definition of Done are in the Part 5 playbook: `docs/delivery/v11-part5-playbook.md`, §3 decisions and §5 DoD.

**Status:** this plan is filled from the three merged contracts: `docs/contracts/v11-part5/visits.md` (#1044), `animals.md` (#1043) and `vendor-emails.md` (#1040), plus the merged #1046 for the mail env names and #1064 for the ledger (visits.md §4.4, entries E1–E4). Paths, codes, fields, settings, jobs and texts below are the contracts' values. If a row and a contract disagree, the contract wins, except on a playbook §3 decision.

A few cells are still marked **`TBD-C`**. They are listed in the last section: client strings that come from the ARB/Figma.

## How to read this plan

- **Source of truth.** Playbook §3 and §5 are binding. The issue bodies give the scope and the acceptance criteria (AC).
- **Names fixed by the playbook:**
  - the flag `visits`;
  - the payment purposes `visit_fee` and `animal_deposit`. A card or mada deposit is a payment whose target is `payments.reserved_animal_id` (animals.md D5); a wallet deposit has no Payment row and writes the wallet kinds `animal_deposit_payment` / `animal_deposit_refund`. A wallet fee writes `visit_payment` / `visit_refund`;
  - the vendor fields `visitsEnabled` (admin only), `visitFeeHalalas` and `feeCreditAvailable`;
  - the setting `visits.depositPayHours` (default 48), the template `visits.defaultSlots`, the override `VendorVisitOverride`;
  - the order `source` value `animal`. There is no `source` column: `source` is derived in responses (`animal` when `orders.reserved_animal_id` is set, `occasion` when `occasionRequestId` is set, else `cart`), and `orderType` stays `carcass` (animals.md D2);
  - the realtime events `visit.booked` and `visit.cancelled` to `vendor:{organisationId}`;
  - the error codes `SLOT_FULL` (409, `details: { date, start, remaining }`, the pattern of `DAY_FULL`/`KITCHEN_FULL`) and `FEATURE_DISABLED` (404).
- **Status machines (playbook §2):**

  | Entity | From → to | Who | Notes |
  |---|---|---|---|
  | `VisitBooking` | (new) → `booked` | customer | at once when the fee is 0 or paid from the wallet. A card or mada booking starts as `pending_payment` (it holds its seats until `paymentExpiresAt`, 15 min) and becomes `booked` at capture; with no capture the job `visit-payment-expiry` makes it `expired` and frees the seats |
  | | `booked` → `checked_in` | vendor | on the visit day or the day after (Riyadh) |
  | | `checked_in` → `completed` | job `visit-completion` | at 00:00 Riyadh after `date`; there is no vendor "complete" action |
  | | `booked` → `cancelled` | customer, vendor | refund rule in VCN rows |
  | | `booked` → `no_show` | vendor, job | vendor: once `now ≥ startsAt`; job: at 00:00 Riyadh two days after `date` if never checked in |
  | `ReservedAnimal` | (new) → `reserved` | vendor | only for a `checked_in` or `completed` booking |
  | | `reserved` → `deposit_paid` | customer | when the deposit is captured, before `depositDueAt` (= `registeredAt + depositPayHours`). A pending card or mada payment leaves it `reserved` with `paymentPending` true. A deposit of 0 creates the animal as `deposit_paid` with `depositDueAt` null |
  | | `reserved` → `cancelled` | job `visits-animal-deposit-expiry` | deposit not paid by `depositDueAt`; `cancelReason` `deposit_expired` |
  | | `deposit_paid` → `scheduled` | customer | creates the order (`source` `animal`) |
  | | `deposit_paid` → `linked_occasion` | customer | a status value, with `occasionRequestId` set; only from `deposit_paid`, and only for a platform-vendor (Jazlah) animal (animals.md D7) |
  | | `scheduled` → `slaughtered` | system | when the order gets `slaughteredAt` or reaches `delivered`/`collected`; final |
  | | `reserved`/`deposit_paid` → `cancelled` | customer, vendor | `cancelReason` `customer_cancelled` / `vendor_cancelled`; refund rule in ANM rows. No cancel from `scheduled` or `linked_occasion`: the customer cancels the order or the occasion, and the animal goes back to `deposit_paid` (SCH-09, OCC-08) |

  A transition that isn't in the table answers 409: `VISIT_ACTION_NOT_ALLOWED` with `details: {status, action}` for a booking, `ANIMAL_STATUS_CONFLICT` with `details.status` for an animal.
- **Money (CLAUDE.md, playbook §3).**
  - Every amount is integer halalas.
  - Prices include 15% VAT. The plan does no VAT math on the visit fee or the deposit receipt. The animal order's VAT covers the whole sale: `round((totalHalalas + depositHalalas + visitFeeCreditHalalas) × 15 / 115)` (animals.md D4; SCH-15).
  - Payments use the existing methods: card, mada and wallet. Cash is never offered for `visit_fee` or `animal_deposit`.
  - Refunds go to the original method.
  - The vendor's commission rate applies to the visit fee and to a forfeited deposit. A deposit that becomes part of an order is counted once, in the order. A credited fee is counted once in total: E1 = fee − credit (none when that is 0), and the order counts its full subtotal (E4) (FIN-03, visits.md §4.4).
- **Action answer = GET (DoD 1).** After every POST/PATCH/PUT, the next GET returns the same body, for every audience that can read it. This applies to every row and isn't repeated in each cell.
- **Frozen time.** The suite uses the same `FixedClock` on `CLOCK` as `docs/qa/scheduling-test-plan.md`.
  - D0 = **2027-03-10 09:00** Riyadh (UTC+3).
  - Jobs run by calling their use case at the frozen time: `visit-reminders` (every 5 min), `visit-payment-expiry` (every minute), `visit-completion` (every 15 min) and `visits-animal-deposit-expiry` (with the due-soon notice).
- **Paths (from the contracts, all under `/v1`):**
  - public: `GET /public/vendors/:id/visit-slots?from&to` and `GET /public/visit-vendors?cursor&limit`;
  - customer visits: `POST /customer/visits {vendorId, date, start, visitors, method, channel, locale}` (header `Idempotency-Key` required), `POST /customer/visits/:id/pay {method, channel, locale}`, `GET /customer/visits?when=upcoming|past`, `GET /customer/visits/:id`, `POST /customer/visits/:id/cancel {reason?}`;
  - vendor visits: `GET /vendor/visits?from&to&status`, `GET /vendor/visits/:id`, `GET /vendor/visit-slots?from&to` (calendar), `GET /vendor/visit-slots/overrides`, `PUT|DELETE /vendor/visit-slots/weekdays/:weekday`, `PUT|DELETE /vendor/visit-slots/dates/:date`, `POST /vendor/visits/:id/check-in`, `POST /vendor/visits/:id/no-show`, `POST /vendor/visits/:id/cancel {reason}`, `GET|PUT /vendor/visit-settings` (fee, credit, farm);
  - vendor animals: `POST /vendor/visits/:bookingId/animals {productId, sizeId, tagNumber, weightKg?, ageMonths?, photoMediaId?, agreedPriceHalalas, depositHalalas}`, `GET /vendor/animals/products`, `GET /vendor/animals?status&bookingId&cursor&limit`, `GET /vendor/animals/:id`, `POST /vendor/animals/:id/cancel {note}`;
  - customer animals: `GET /customer/animals?status&cursor&limit`, `GET /customer/animals/:id`, `POST /customer/animals/:id/pay-deposit {method, channel, locale}` (header `Idempotency-Key`), `POST /customer/animals/:id/cancel` (no body), `GET /customer/animals/:id/days?method&deliveryAddressId`, `GET /customer/animals/:id/options`, `POST /customer/animals/:id/quote`, `POST /customer/animals/:id/schedule {fulfilment{method, addressId, date}, cuttingStyleId, packaging, exclusionItemIds, notes, paymentMethod, walletAmountHalalas, channel, locale}` (header `Idempotency-Key`), `POST /customer/animals/:id/link-occasion {occasionRequestId}`;
  - admin: `GET|PUT /admin/visits/settings` (default slots and limits), `GET /admin/visits/vendors?visitsEnabled`, `PUT /admin/vendors/:id/visits` (per-vendor `visitsEnabled`), and the overview `GET /admin/visits?vendorId&status&from&to`, `GET /admin/visits/:id`.

## Environments and flags

| Environment | `visits` | Notes |
|---|---|---|
| CI e2e | on (FLG rows turn it off) | the fake payment provider; at least 2 API instances for RTM-01 |
| Staging | on | UI rows; the #169 AC journey (`PAYMENT_PROVIDER=fake`, queue workers off, so jobs are checked in CI only) |
| Production | **off** | stays off until the owner approves it (playbook §3, §6); the release card-session checks run in the runbook |

**Baseline settings** (written before each case, restored after the suite):

| Setting | Value |
|---|---|
| flag | `visits` on |
| `visits.depositPayHours` | 48 (range 1–168; in the `visit_settings` row, edited on `PUT /v1/admin/visits/settings`; not retroactive) |
| `visits.defaultSlots` | `{ sun…thu, sat: [{ "start": "09:00", "end": "11:00", "capacity": 10 }, { "start": "16:00", "end": "18:00", "capacity": 10 }], fri: [] }`, one slot list per weekday with capacity in visitors (no `capacityGroups`); `maxVisitorsPerBooking` 10, `bookingHorizonDays` 30, `minLeadMinutes` 60 |
| cancel window | 24 h before `startsAt`, a code constant (not a setting); the payment hold is 15 min |
| reminders | 24 h and 2 h before `startsAt`, push + inbox (code constants) |
| mail | the `fake` mail provider in CI; `RESEND_API_KEY` unset → the `log` provider on staging and prod until Resend is set up (vendor-emails §1, §9); sender `EMAIL_FROM` = `جزلة <no-reply@jazla-sa.com>` (required only with `RESEND_API_KEY`); `DASHBOARD_PUBLIC_BASE_URL` `https://dashboard.jazla-sa.com` |
| SMS | `SMS_PROVIDERS` `log` for non-OTP SMS (the approval SMS, sent through `SmsService`, not Twilio Verify); OTP unchanged (vendor-emails §6, §9) |
| payments | the `fake` provider in CI and on staging |

## Test data: the suite creates it

| Key | What | Values |
|---|---|---|
| V1 | partner vendor, `visitsEnabled` true | `visitFeeHalalas` **5000** (50.00 ﷼), `feeCreditAvailable` **true**, commission **10%** (ASSUMPTION: the test vendor's rate), farm location set |
| V2 | partner vendor, `visitsEnabled` true | `visitFeeHalalas` **0** (free), `feeCreditAvailable` false |
| V3 | partner vendor, `visitsEnabled` **false** | has slots in the template; must not be bookable |
| J | Jazlah's own store, `visitsEnabled` true | `visitFeeHalalas` 5000, `feeCreditAvailable` false |
| C1, C2 | customers with a card on the fake provider and a wallet balance of 10000 | C2 is for the race and ownership rows |
| PJ | J carcass product | for SCH-03 and the OCC rows (only platform-vendor animals can be linked, animals.md D7) |
| C3 | customer, deactivated | |
| VS1 | vendor staff of V1 | |
| VS2 | vendor staff of V2 | |
| A | admin with `settings`; A0, staff without `settings` | |
| P1 | V1 carcass product, size S1 | the cut and packaging from the V1 catalogue |
| T-far | the V1 template slot at **2027-03-13 09:00** (Sat, 09:00–11:00) | outside 24 h |
| T-near | a V1 slot at **D0 + 20 h** (2027-03-11 05:00, an override slot) | inside 24 h |

**Worked money example (used across the rows; playbook §2.3):**

| Item | Halalas | ﷼ |
|---|---|---|
| visit fee paid (`visit_fee`) | 5000 | 50.00 |
| agreed animal price | 180000 | 1,800.00 |
| deposit (`animal_deposit`) | 50000 | 500.00 |
| fee credit (V1 allows it, once) | 5000 | 50.00 |
| **remaining before fees = agreed − deposit − credit** (`remainingBeforeFeesHalalas`); the order total = agreed + packaging + delivery − deposit − credit, and the rows use pickup with packaging `bags` (0) (test data), so **order total = 125000** | **125000** | **1,250.00** |
| commission at 10% on the fee (FIN-01) | 500 | 5.00 |
| total commission for the fee + animal journey, counted once (E1 = 5000 − 5000 = 0, no entry; E4 = the order subtotal 180000) | 18000 | 180.00 |

The vendor's total sale for the journey is 180000 (fee 5000 + agreed 180000 − credit 5000), counted once, and the total commission is 18000. Per visits.md §4.4 (#1064) the vendor earns `(fee − c) + subtotal` = (5000 − 5000) + 180000: no E1 entry (0), and one E4 `order-sale` of 180000 (commission 18000) at delivery. FIN-03 asserts it. The order VAT on the whole sale is round(180000 × 15 / 115) = **23478** (animals.md D4).

## Slots (VSL, #166)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| VSL-01 | `GET /public/vendors/V1/visit-slots?from=D0&to=D0+7d` | — | 200 `{ vendorId, visitFeeHalalas: 5000, feeCreditAvailable: true, maxVisitorsPerBooking: 10, days }`; each day lists `{ start, end, capacity, remaining, available }`; Fri 2027-03-12 has `slots: []`; slots that start within `minLeadMinutes` (60) aren't listed | #166 |
| VSL-02 | the same for V3 (`visitsEnabled` false), a V1 copy with `farm: null`, a suspended vendor, an unknown id | — | 404 `NOT_FOUND`, the same answer for all four; V3 is also missing from `GET /public/visit-vendors` | §3 who offers visits |
| VSL-03 | VS1 `PUT /vendor/visit-slots/dates/2027-03-14 { "closed": true, "slots": [] }`; then VSL-01 | VS1 | 200; the public day shows `"closed": true, "slots": []`; booking it → 422 `VISIT_SLOT_NOT_AVAILABLE` (`reason: closed`) | **#166 AC1** (a closed override hides the slots) |
| VSL-04 | VS1 `PUT /vendor/visit-slots/dates/2027-03-11 { "closed": false, "slots": [{ "start": "05:00", "end": "07:00", "capacity": 2 }] }` (T-near) | VS1 | 200; the public day lists `05:00` with `capacity: 2, remaining: 2`; a date override replaces the whole day, so that day's template slots go away | #166 |
| VSL-05 | VS1 closes a day that has 2 active bookings | VS1 | 200; the bookings are kept (no cancel, no refund); the override and the calendar show `keptBookings: 2`; VS1 can cancel each one (then as VVN-04) | #166 |
| VSL-06 | A `PUT /admin/visits/settings` (every field required: `defaultSlots`, `maxVisitorsPerBooking`, `bookingHorizonDays`, `minLeadMinutes`, `depositPayHours`); a vendor without overrides gets them | A | 200, audited; VSL-01 shows the new template; existing bookings unchanged | #168 B |
| VSL-07 | A0 (no `settings`) writes the default slots | A0 | 403 `PERMISSION_DENIED` | DoD 4 |
| VSL-08 | `from` after `to`, or a range over 31 days; a past `from`; a `to` after today + 30 | — | 400 `VALIDATION_FAILED` on `to` for the first two; 200 for the others, with days before today and after today + `bookingHorizonDays` left out | #166 |

## Booking and fee payment (VBK, #166)

Each card or mada booking has a `visit_fee` payment (`payments.visit_booking_id`). A wallet booking has no `Payment` row (`payment: null`, `paidWith: wallet`). The seats are taken when the booking is created: `pending_payment` holds them for 15 min.

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| VBK-01 | C1 `POST /customer/visits {vendorId: V1, date: "2027-03-13", start: "09:00", visitors: 3, method: "card", channel: "app", locale: "ar"}` | C1 | 201, `pending_payment`; `paymentExpiresAt` = now + 15 min; `payment.nextAction.redirectUrl` set; `remaining` drops by 3; not in the vendor list yet | a `visit_fee` payment of **5000** |
| VBK-02 | the fake provider confirms (webhook) | — | booking `booked` (`paidWith: card`, `feePaidAt`, `bookedAt`, `paymentExpiresAt: null`); the vendor gets `visit.booked` (RTM-01); C1 gets the `visit_booked` push; C1's GET shows `farm` with `latitude`, `longitude`, `address` and `directionsUrl` | 5000 captured; no earnings entry yet (visits.md §4.4 timing, FIN-01…03) |
| VBK-03 | the webhook replays | — | 200; one payment, one booking, one event | idempotent (DoD 5) |
| VBK-04 | C1 books V2 (fee 0) | C1 | 201, `booked` at once; no payment | 0 |
| VBK-05 | C1 books with `method: wallet`; and with `method: mada` | C1 | wallet: 201, `booked` at once, `payment: null`, `paidWith: wallet`; mada: 201 `pending_payment`, then `booked` after the webhook | wallet: one `visit_payment` movement −5000; mada: 5000 captured |
| VBK-06 | `method: cash` (or `cod`); `method: applepay`; no `method` while the fee is above 0 | C1 | cash/cod and missing: 400 `VALIDATION_FAILED` on `method`; applepay: 422 `PAYMENT_METHOD_NOT_AVAILABLE` | §3 never cash |
| VBK-07 | **race:** C1 and C2 both book the last 2 seats of T-near (capacity 2, `visitors: 2`) | C1, C2 | one 201 (`pending_payment`); the other **409 `SLOT_FULL`** `{ date: "2027-03-11", start: "05:00", remaining: 0 }`; no booking and no payment for the loser; the calendar shows `remaining: 0` | **#166 AC1**; DoD 6 |
| VBK-08 | `visitors` larger than the seats left | C1 | 409 `SLOT_FULL` with `details.remaining` = the seats left | #166 AC1 |
| VBK-09 | `visitors` 11 (over `maxVisitorsPerBooking` 10); `visitors` 0 or not an integer | C1 | 11: 422 `VISIT_VISITORS_LIMIT` `{ max: 10 }`; 0 or not an integer: 400 `VALIDATION_FAILED` on `visitors` (ASSUMPTION: 0 is a DTO error) | |
| VBK-10 | a double submit with the same `Idempotency-Key` | C1 | 200, the same booking | DoD 6 |
| VBK-11 | book V3 (`visitsEnabled` false); a closed day; a start with no slot; a slot within 60 min; a past date or one after today + 30 | C1 | 422 `VISIT_SLOT_NOT_AVAILABLE` with `details.reason` `not_offered` / `closed` / `no_slot` / `too_soon` / `out_of_range` | §3 |
| VBK-12 | the payment fails, then `pay` again; nothing is captured by `paymentExpiresAt`, then `visit-payment-expiry` runs; then a late capture arrives | C1 / job | a failure keeps `pending_payment` and `pay` opens a new attempt (`paymentExpiresAt` doesn't move); at expiry: `expired`, `refundHalalas: 0`, seats freed, no push, under `when=past`, not in the vendor list; the late capture leaves it `expired` | 0 kept; the late capture is refunded whole to the card |
| VBK-13 | the plural in the summary: 1 / 2 / 3–10 visitors (max 10) | C1 | «زائر واحد» / «زائران» / «3 زوار» (client strings, `TBD-C` ARB/Figma; visits.md push texts have no plurals) | DoD 8 |
| VBK-14 | the same `Idempotency-Key` with another body; another key for the same vendor, date and start while one is active | C1 | 422 `IDEMPOTENCY_KEY_REUSED`; 409 `VISIT_ALREADY_BOOKED` `{ bookingId }` | DoD 6 |
| VBK-15 | wallet balance short; the `wallet` flag off | C1 | 409 `WALLET_INSUFFICIENT`; 422 `PAYMENT_METHOD_NOT_AVAILABLE`; no booking, no movement | 0 |
| VBK-16 | with a card attempt open, `POST /customer/visits/:id/pay {method: wallet}`; then `pay {method: card}`; `pay` on a `booked` booking | C1 | 409 `PAYMENT_IN_PROGRESS` `{ paymentId }`, wallet not debited; the card retry answers the same `redirectUrl`; 409 `VISIT_ACTION_NOT_ALLOWED` | no double charge |
| VBK-17 | `feeCreditHalalas` per state: booked, checked_in, cancelled/refunded, free (V2), `feeCreditAvailable` false (J) | C1 | 0 / 5000 / 0 / 0 / 0 | |

## Customer cancel (VCN, #166)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| VCN-01 | C1 `POST /customer/visits/:id/cancel` on the T-far booking at D0 (more than 24 h before) | C1 | 200, `cancelled` (`cancelledBy: customer`, `refundHalalas: 5000`, `refundStatus: pending` → `refunded`); vendor gets `visit.cancelled`; seats freed | **full refund 5000** to the card (`refunds` row, `reason: visit_cancel`, outbox `payments.visit-refund`); no vendor earnings |
| VCN-02 | C1 cancels the T-near booking at D0 (20 h before, inside 24 h) | C1 | 200, `cancelled` (`refundHalalas: 0`, `refundStatus: null`); vendor gets `visit.cancelled` | **no refund**; 5000 stays with the vendor, earning written at the cancel |
| VCN-03 | exactly at `freeCancelUntil` (`startsAt − 24h`), and 1 s before and 1 s after | C1 | inclusive: free while `now ≤ startsAt − 24h`; −1 s and 0 → full refund; +1 s → no refund | 5000 / 5000 / 0 |
| VCN-04 | a wallet-paid booking cancelled outside 24 h | C1 | 200, `refundStatus: refunded` at once | one `visit_refund` movement +5000 to the wallet |
| VCN-05 | a free booking (V2) cancelled at any time | C1 | 200, `cancelled` | 0 |
| VCN-06 | cancel twice | C1 | 200, same body, one refund | idempotent |
| VCN-07 | cancel after `checked_in`, `completed` or `no_show`, or once `now ≥ startsAt` on a `booked` one | C1 | 409 `VISIT_ACTION_NOT_ALLOWED` `{ status, action: "cancel" }`; `cancel` not in `allowedActions` | |
| VCN-08 | the outbox `payments.visit-refund` runs twice; a cancel racing the expiry job | — | one `refunds` row (`payment_id` unique), one ledger `refund` entry, payment `refunded` | idempotent |
| VCN-09 | C1 cancels a `pending_payment` booking; then a late capture arrives | C1 | 200, `cancelled`, seats freed, no `visit.cancelled` | nothing kept; the late capture is refunded whole to the card |
| VCN-10 | the provider refuses the first card refund | — | `refundStatus: pending`; the outbox retry goes through → `refunded`, one ledger `refund` entry | 5000 refunded once |

## Vendor actions (VVN, #166, #168)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| VVN-01 | VS1 `POST /vendor/visits/:id/check-in` on C1's T-far booking on the day (and, in a copy, on the day after) | VS1 | 200, `checked_in`, `checkedInAt` set; `feeCreditHalalas: 5000` | |
| VVN-02 | check-in before the visit day, or two days after | VS1 | 409 `VISIT_ACTION_NOT_ALLOWED` `{ status: "booked", action: "check_in" }` | |
| VVN-03 | VS1 `POST /vendor/visits/:id/no-show` once `now ≥ startsAt` | VS1 | 200, `no_show`, `noShowAt` set | **no refund**; 5000 to the vendor's earnings, written when it becomes `no_show` |
| VVN-04 | VS1 `POST /vendor/visits/:id/cancel { "reason": "المزرعة مغلقة لظرف طارئ" }` on a `booked` visit (any time) | VS1 | 200, `cancelled` (`cancelledBy: vendor`); `visit.cancelled` with `cancelledBy: "vendor"`; C1 gets `visit_cancelled_by_vendor`: «ألغى البائع زيارتك» / «ألغى {vendorName} زيارتك يوم {day}، وسنعيد لك رسوم الزيارة كاملة» (EN "The vendor cancelled your visit" / "{vendorName} cancelled your visit on {day}. We'll refund the visit fee in full."); no `reason` or under 2 characters → 400 `VALIDATION_FAILED` | **full refund 5000** to the original method |
| VVN-05 | no-show before the slot start; check-in after `no_show` | VS1 | 409 `VISIT_ACTION_NOT_ALLOWED` | |
| VVN-06 | VS2 acts on V1's booking | VS2 | 404 | DoD 4 |
| VVN-07 | `checked_in` → `completed`: job `visit-completion` at D+1 00:00 Riyadh (no vendor action); a `booked` booking never checked in becomes `no_show` at D+2 00:00 | job | `completed` (`completedAt` set) / `no_show` | `feeCreditAvailable` false: fee earning at `completed`; true: deferred; E1 `fee − c` when an animal takes the credit (only if above 0), or the full fee by the completion job's lapse sweep at `completedAt + 7 d` (FIN-01, FIN-03) |
| VVN-08 | VS1 `PUT /vendor/visit-settings { visitFeeHalalas, feeCreditAvailable, farm }` (every field required; fee 0–100,000; latitude 16–33, longitude 34–56) | VS1 | 200; new bookings use the new fee; existing bookings keep their `feeHalalas` and `feeCreditAvailable`; out of range → 400 `VALIDATION_FAILED`; `farm: null` → `offered: false` | |
| VVN-09 | VS1 sends `visitsEnabled` in `PUT /vendor/visit-settings` | VS1 | 400 `VALIDATION_FAILED` on `visitsEnabled` (`forbidNonWhitelisted`); unchanged; only `PUT /admin/vendors/:id/visits` sets it | §3 admin only |
| VVN-10 | VS1 `GET /vendor/visits?status=pending_payment`; a `pending_payment` and an `expired` booking exist | VS1 | 400 `VALIDATION_FAILED` on `status`; the plain list hides both, but the calendar counts the pending seats | |

## Realtime and reminders (RTM, #166)

| ID | Step | Expected | Covers |
|---|---|---|---|
| RTM-01 | VBK-02 on instance 1; VS1's socket on instance 2 | `visit.booked` reaches `vendor:{vendorId}` in **< 1 s** with `{ bookingId, vendorId, status: "booked", date, start, end, visitors }`; sent at capture for card/mada and at create for free/wallet; not sent for `pending_payment` | **#166 AC2**; DoD 7 |
| RTM-02 | VCN-01; VVN-04; a `pending_payment` cancel | `visit.cancelled` to `vendor:{vendorId}` with `{ bookingId, vendorId, status: "cancelled", date, start, end, visitors, cancelledBy }` (`customer` / `vendor`); none for the `pending_payment` cancel | #166 |
| RTM-03 | the 24 h and 2 h reminders for T-far | `visit_reminder_24h` («تذكير بزيارتك» / "Visit reminder") when `startsAt − 24h ≤ now < startsAt − 2h`; `visit_reminder_2h` («زيارتك بعد ساعتين» / "Your visit is in 2 hours") when `startsAt − 2h ≤ now < startsAt`; one push + inbox each; never twice (outbox keys `visit-reminder-24h:{bookingId}`, `visit-reminder-2h:{bookingId}`) | DoD 7 |
| RTM-04 | a booking cancelled before its reminder time | no reminder | |
| RTM-05 | a T-near booking made 20 h before | no 24 h reminder; the 2 h one only | |
| RTM-06 | the reminder deep link | notification route `visit` with id `<bookingId>`; it opens the booking detail | #169 |

## Reserved animals (ANM, #167)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| ANM-01 | VS1 `POST /vendor/visits/:bookingId/animals` on C1's `checked_in` booking: P1/S1, tag `SA-1001`, photo, agreed **180000**, deposit **50000** | VS1 | 201, `reserved`, `number` `AN-` + 6 digits, `depositDueAt` = registeredAt + 48 h, `visitFeeCreditHalalas` 5000, `remainingBeforeFeesHalalas` 125000; it shows in C1's `GET /customer/animals` at once with tag and photo (`allowedActions` `["pay_deposit","cancel"]`); C1 gets push + inbox `animal_registered` «سجّل لك {vendor} ذبيحتك (SA-1001). ادفع العربون خلال 48 ساعة عشان نثبت الحجز.» / "{vendor} registered your animal (SA-1001). Pay the deposit within 48 hours to keep it."; the booking's `animals[]` lists it | **#168 AC1** |
| ANM-02 | register on a `booked` (not yet checked in), `cancelled` or `no_show` booking | VS1 | 409 `VISIT_ACTION_NOT_ALLOWED` `{status, action: "register_animal"}`; `completed` is allowed | |
| ANM-03 | deposit > agreed; deposit 0; a negative or non-integer amount, agreed outside 1–100,000,000, `weightKg` outside 0.1–2000, `ageMonths` outside 0–240 | VS1 | deposit > agreed → 422 `ANIMAL_DEPOSIT_TOO_HIGH`; deposit 0 → 201, `deposit_paid` at once, `depositDueAt` null; the rest → 400 `VALIDATION_FAILED` | §3 deposit ≤ agreed |
| ANM-04 | the photo: purpose `visits.animal-photo` (private, jpeg/png/webp, at most 5 MB, vendor upload); the booking's vendor and the animal's customer read it through a signed GET that lasts `STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS` (5 minutes by default); no admin read in #167 | VS1 | over 5 MB or another type → rejected on upload; a `photoMediaId` that isn't VS1's own confirmed upload of this purpose → 404 `MEDIA_NOT_FOUND`; another customer → 404 `NOT_FOUND` | playbook §2.9 |
| ANM-05 | C1 `POST /customer/animals/:id/pay-deposit {method: "card", channel, locale}` with `Idempotency-Key` | C1 | 200 `{animal, payment}`: `payment.status` `initiated` with `nextAction`; the animal stays `reserved` with `paymentPending` true; after the webhook `deposit_paid`, `depositPaidWith` `card`, `allowedActions` `["schedule","cancel"]`; push + inbox `animal_deposit_paid` to C1 «وصلنا عربون الذبيحة (SA-1001). تقدر الحين تحدد موعد الذبح.» / "We got the deposit for animal SA-1001. You can now schedule the slaughter." and to V1 «دفع العميل عربون الذبيحة (SA-1001).» | **`animal_deposit` 50000** |
| ANM-06 | the deposit webhook replays; pay-deposit twice with the same key; a new key while one is `initiated`; the same key with another body | C1 | one capture, `deposit_paid` once; same key → same payment; new key → the pending attempt is cancelled at the provider and a new one opens; another body → 409 `IDEMPOTENCY_KEY_REUSED` | idempotent |
| ANM-07 | **the deposit expiry:** no payment by registration + 48 h; `visits-animal-deposit-expiry` runs at +48 h 1 min | job | `cancelled`, `cancelReason` `deposit_expired`; an `initiated` payment is cancelled at the provider; push + inbox `animal_deposit_expired` to C1 and V1 «انتهت مهلة دفع عربون الذبيحة (SA-1001) وتم إلغاء الحجز.» / "The deposit for animal SA-1001 wasn't paid in time, so the reservation was cancelled." | 0 charged |
| ANM-08 | the expiry job runs twice; and a deposit paid at +47 h 59 min | job | one cancel and one push; the paid animal stays `deposit_paid` | DoD 7 |
| ANM-09 | `depositPayHours` changed to 24 on `PUT /v1/admin/visits/settings`; then 0 and 169 | A | new registrations get `depositDueAt` +24 h; existing animals keep theirs; 0 and 169 → 400 `VALIDATION_FAILED` (ASSUMPTION: the DTO range check) | |
| ANM-10 | C1 `POST /customer/animals/:id/cancel` on a `deposit_paid` animal (the app first shows «العربون غير مسترد بعد الدفع. متأكد تبي تلغي؟» / "The deposit isn't refundable once paid. Cancel anyway?") | C1 | 200, `cancelled`, `cancelReason` `customer_cancelled`; V1 gets `animal_cancelled_by_customer` «ألغى العميل حجز الذبيحة (SA-1001).» | **no refund** (no refund row); 50000 goes to V1 as earnings (FIN-04) |
| ANM-11 | VS1 `POST /vendor/animals/:id/cancel {note: "الذبيحة مرضت"}` on a `deposit_paid` animal | VS1 | 200, `cancelled`, `cancelReason` `vendor_cancelled`, `cancelNote` set; `refundStatus` `pending` → `refunded` (card via the outbox `payments.animal-deposit-refund`; wallet at once); C1 gets `animal_cancelled_by_vendor` «ألغى {vendor} حجز الذبيحة (SA-1001). بيرجع لك العربون كامل.» / "{vendor} cancelled animal SA-1001. Your deposit will be refunded in full." | **full refund 50000** to the original method (wallet: `animal_deposit_refund`) |
| ANM-12 | either side cancels a `reserved` animal (no deposit yet; once with an `initiated` payment) | C1/VS1 | 200, `cancelled`; the `initiated` payment is cancelled at the provider | 0 |
| ANM-13 | C2 reads or pays C1's animal | C2 | 404 `NOT_FOUND` | DoD 4 |
| ANM-14 | pay a deposit on a `cancelled` or `deposit_paid` animal | C1 | 409 `ANIMAL_STATUS_CONFLICT` (`details.status`) | |
| ANM-15 | C1 pays the deposit with the wallet; and with a balance below 50000 | C1 | 200, `payment` null, `deposit_paid` at once, `depositPaidWith` `wallet`; below → 409 `WALLET_INSUFFICIENT` (no split) | wallet −50000 (`animal_deposit_payment`) |
| ANM-16 | pay-deposit after `depositDueAt` before the job runs; a capture that lands after the animal was cancelled | C1 / — | 409 `ANIMAL_DEPOSIT_EXPIRED`; the late capture is refunded in full, automatically | full refund |
| ANM-17 | the due-soon notice: an animal still `reserved` at `depositDueAt` − 6 h (lead = max(1 h, min(6 h, depositPayHours / 2))); the job runs twice | job | one push + inbox `animal_deposit_due_soon` «باقي 6 ساعات على مهلة عربون الذبيحة (SA-1001). ادفعه عشان ما ينلغي الحجز.»; not twice | DoD 7 |
| ANM-18 | a second live V1 animal with tag `sa-1001` (any case); the same tag after the first is cancelled; a product of another vendor, inactive or not a carcass | VS1 | 409 `ANIMAL_TAG_TAKEN`; after cancel → 201; product → 404 `PRODUCT_NOT_FOUND` | |
| ANM-19 | vendor cancel without a note, or a note under 3 or over 300 characters; either side cancels a `scheduled`, `linked_occasion` or `cancelled` animal | VS1 / C1 | 400 `VALIDATION_FAILED`; 409 `ANIMAL_STATUS_CONFLICT` | |
| ANM-20 | VS2 registers on V1's booking, or reads or cancels V1's animal | VS2 | 404 `NOT_FOUND` | DoD 4 |

## Schedule → order (SCH, #167)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| SCH-01 | C1 `POST /customer/animals/:id/schedule {fulfilment{method: "pickup", date from /days}, cuttingStyleId, packaging: "bags", exclusionItemIds, notes, paymentMethod: "card", walletAmountHalalas: 0, channel, locale}` with `Idempotency-Key` on the `deposit_paid` animal | C1 | 201 `{order, payment}`; the animal is `scheduled` with `order.id`; the order has `orderType` `carcass`, `source` `animal`, `reservedAnimalId`, `depositHalalas` 50000, `visitFeeCreditHalalas` 5000, one line P1/S1 qty 1; `GET /customer/orders/:id` carries the same fields | **order total 125000** = 180000 + 0 packaging + 0 delivery − 50000 − 5000 credit |
| SCH-02 | the order pays the rest through the normal checkout (card) | C1 | the order is paid and follows the normal flow | 125000 charged |
| SCH-03 | the same without credit, at J's store (`feeCreditAvailable` false), product PJ agreed 180000, deposit 50000, pickup, `bags` | C1 | `visitFeeCreditHalalas` 0; order total = 180000 − 50000 = **130000** | no credit |
| SCH-04 | a free visit (V2): credit 0 | C1 | total = agreed + packaging + delivery − deposit | |
| SCH-05 | the credit is used **once**: a second live animal from the same booking, agreed 100000, deposit 20000 | C1 | `visitFeeCreditHalalas` 0; order total = 100000 − 20000 = **80000** | §3 once |
| SCH-06 | a day the scheduling engine doesn't offer (closed, full, past) | C1 | 409 `DAY_FULL` / 409 `DAY_NOT_AVAILABLE` (`details.reason`), the checkout day codes; `/quote` for that day answers 200 with `isAvailable` false; an uncovered address → 422 `ADDRESS_NOT_COVERED` | |
| SCH-07 | schedule twice with one `Idempotency-Key`; and with two keys | C1 | one key → the same order; two keys → one `scheduled`, the second 409 `ANIMAL_STATUS_CONFLICT` | DoD 6 |
| SCH-08 | `/options`, `/quote` or `/schedule` on a `reserved` (unpaid) or `cancelled` animal; `/days` on a `reserved` animal | C1 | 409 `ANIMAL_STATUS_CONFLICT`; `/days` in `reserved` → 200 | |
| SCH-09 | the order is cancelled before slaughter (no `slaughteredAt`) under the normal order rules | C1 | the animal goes back to `deposit_paid`: `orderId` cleared, `previousOrderIds` keeps it, and C1 can schedule again; cancelled after slaughter → the animal stays `slaughtered` | the normal refund of what the order charged (125000 per the order rules); the deposit 50000 and the credit 5000 stay with the animal |
| SCH-10 | the order gets `slaughteredAt`, or reaches `delivered`/`collected` | — | the animal is `slaughtered` (final) | |
| SCH-11 | **#167 AC:** register → deposit (fee credited) → schedule | e2e | order total = agreed + packaging + delivery − deposit − credit = 125000 (pickup, `bags`) | **#167 AC1** |
| SCH-12 | the schedule order stays unpaid past its 15-minute payment window; then C1 (or VS1) reads the animal, or calls `schedule` | C1 / VS1 (read) | no job: the order expires lazily, on the order routes, the animal reads and `schedule` (#1092). On that first read the animal is back to `deposit_paid`, `orderId` cleared; a new schedule makes a new order | deposit and credit untouched |
| SCH-13 | remaining 0: a V2 animal with deposit = agreed, pickup, `bags` | C1 | 201, the order `confirmed` at once (nothing to pay, #1068), `payment` null (`paymentMethod` still required) | 0 charged |
| SCH-14 | the credit cap: a V1 booking, agreed 100000, deposit 97000 | VS1 / C1 | `visitFeeCreditHalalas` = min(5000, 3000) = 3000; order total 0 with pickup, `bags` | |
| SCH-15 | the VAT of the SCH-01 order | C1 | `vatHalalas` = round((125000 + 50000 + 5000) × 15 / 115) = **23478** (not on the remaining amount) | |
| SCH-16 | capacity: two animals schedule the last carcass place of a day | C1, C2 | one 201; the other 409 `DAY_FULL`; `/days` shows the day `FULL` | DoD 6 |
| SCH-17 | `/quote` with the SCH-01 body | C1 | 200, `totalHalalas` 125000 = the schedule total, `isAvailable` true; no capacity taken, nothing created | |
| SCH-18 | the credited animal is cancelled; a new animal is registered from the same booking | VS1 | the new animal gets `visitFeeCreditHalalas` **0**: the credit lapsed with the cancelled animal (animals.md §3.1; visits.md §4.4 "an animal that took it counts even after it is cancelled"); the booking's `feeCreditHalalas` reads 0; one E2 `visit-fee-credit` 5000 for the cancelled animal (FIN-09), so the fee is never counted twice | §3 once |

## Link to an occasion (OCC, #167)

| ID | Step | Actor | Expected |
|---|---|---|---|
| OCC-01 | C1 `POST /customer/animals/:id/link-occasion {occasionRequestId}` for a `deposit_paid` **J** animal (PJ) and C1's `needs_quote` occasion request | C1 | 200, `linked_occasion`, `occasionRequestId` set, `allowedActions` []; the request shows `linkedAnimal {…, prepaidHalalas}`; `/schedule` → 409 `ANIMAL_STATUS_CONFLICT` |
| OCC-02 | link to another customer's occasion | C1 | 404 `NOT_FOUND` (animals.md §4.4) |
| OCC-03 | link a V1 (partner vendor) animal | C1 | 422 `ANIMAL_NOT_LINKABLE`, `details.reason` `vendor_not_platform`; `link_occasion` isn't in its `allowedActions` (occasions have no vendor: animals.md D7) |
| OCC-04 | link to a request that isn't `needs_quote` (e.g. `quoted`, cancelled); link to a request that already has an animal | C1 | 422 `ANIMAL_NOT_LINKABLE`, `details.reason` `occasion_not_open` / `occasion_has_animal` |
| OCC-05 | link a `reserved` (no deposit), `scheduled`, `linked_occasion` or `cancelled` animal | C1 | 409 `ANIMAL_STATUS_CONFLICT`; only `deposit_paid` may be linked |
| OCC-06 | the occasion quote: J animal agreed 180000, deposit 50000, credit 0; the admin quotes the customer's lines 180000 + services 10000; the API adds the animal line at 180000 (P5U2-1) = 370000 at `depositPct` 30% (ASSUMPTION: test setting) | A | `lines[]` ends with the animal's line (qty 1, `unitPriceHalalas` 180000, `reservedAnimalId` = J), added once over a re-quote; `prepaidHalalas` 50000 comes off the occasion deposit first: deposit due 111000 − 50000 = **61000**, balance due 370000 − 111000 = **259000**; the occasion order carries `reservedAnimalId`, `depositHalalas`, `visitFeeCreditHalalas` |
| OCC-07 | the `occasions` flag off | C1 | `link_occasion` isn't in `allowedActions`; link-occasion → 404 `FEATURE_DISABLED` (`details.feature` `occasions`) |
| OCC-08 | the linked occasion request is cancelled (paid or not) or expires, before slaughter | — | the animal is back to `deposit_paid`, `occasionRequestId` cleared; deposit and credit stay with the animal; the occasion refund follows the occasion rules |
| OCC-09 | the occasion order is slaughtered or delivered | — | the animal is `slaughtered` |
| OCC-10 | the animal prepaid more than the occasion deposit (150000 against 120000 on a 400000 total) | A / C1 | deposit due 0; the extra 30000 comes off the balance (balance due 250000) |
| OCC-11 | C1 links a `deposit_paid` J animal to C1's open request that has a **cooked** line | C1 | 409 `ANIMAL_OCCASION_COOKED` «ما ينفع تربط الحيوان بطلب طبخ.» / "You can't link the animal to a cooked request."; the animal stays `deposit_paid`, the request unchanged (animals.md §4.4, manager decision 2026-12-30) |
| OCC-12 | C1's customer occasion list: one request with a cooked line, one without | C1 | each list item has `hasCooking` (`true` / `false`), for the app's link sheet |
| OCC-13 | every open `needs_quote` request of C1 is cooked; then one uncooked request is added | C1 | the `deposit_paid` J animal has **no** `link_occasion` in `allowedActions`; after the uncooked request is added, `link_occasion` is offered again |

## Finance (FIN, #170)

| ID | Case | Expected (V1 ledger, commission 10%) | Covers |
|---|---|---|---|
| FIN-01 | a fee 5000 that is never credited: `feeCreditAvailable` false, at `completed`; or credit on and no animal took it by `completedAt + 7 d` (the completion job's lapse sweep) | one E1 `visit-fee` / booking: sale 5000, commission −500 (net 4500), written at `completed` / at the sweep; `feeCreditHalalas` 0 after the sweep | #170 |
| FIN-02 | a fee kept on a late cancel (VCN-02), a vendor no-show (VVN-03) or the D+2 job no-show | the same E1 5000, written at the cancel / at `no_show` | |
| FIN-03 | a fee credited into an order (SCH-01; in FIN-08 the visit completes first) | E1 = fee − c = 0, so **no E1**; E4 `order-sale` = the full subtotal 180000 (commission 18000) when delivered; no `visit-fee-credit` entry. Total for fee + animal: sale 180000, commission 18000, each counted once | **#170 AC1** (no double counting) |
| FIN-04 | a paid deposit kept after a customer cancel (ANM-10) | one E3 `animal-deposit` / animal: sale 50000, commission −5000 (net 45000), at the cancel | #170 |
| FIN-05 | a deposit that becomes part of an order (SCH-01) | counted once, inside E4 (`depositHalalas` 50000 inside the order's subtotal); no E3; the order VAT 23478 on the whole sale | **#170 AC1** |
| FIN-06 | the full refunds (VCN-01, VVN-04 vendor cancel, ANM-11 vendor animal cancel, a late capture) | no entry at all: every refund happens in a state with no entry, and nothing earned is refunded later | |
| FIN-07 | the payout and the reports for the period | the totals include FIN-01…05 and FIN-09…10 exactly once; for the SCH-01 journey the vendor's sale is 180000 and the commission 18000 in total; the sales report counts as "orders" only entries with an order (E4) | **#170 AC1** |
| FIN-08 | **the journey** `visit-animal-order.e2e-spec.ts`: book → pay the fee → check-in → register → pay the deposit → schedule → pay the order → ledger | passes in CI | **#170 AC2** |
| FIN-09 | the credited animal is cancelled (customer or vendor) after it took c = 5000, or its order is cancelled (admin) or returned (failed delivery) **after slaughter** | E2 `visit-fee-credit` / animal = 5000; after slaughter also E3 = the deposit 50000; no E4 for that order; the order refund covers only what was paid on the order | #170 (manager 2026-12-29) |
| FIN-10 | a capped credit (c < fee, the A1 cap); credit off (no c); the outbox `finance.visit-earnings` fed twice; Jazlah's own store (platform vendor) | E1 = fee − c at registration; credit off: E1 at `completed` as FIN-01; one entry per (`reference_type`, `reference_id`); **no ledger entry** for the platform vendor and none for a 0 amount; the admin VAT report counts E1–E3, the platform vendor's too, each with its own VAT (#1055); ZATCA still leaves them out | #170 |

## Vendor application emails (MAIL, #252)

| ID | Step | Expected | Covers |
|---|---|---|---|
| MAIL-01 | C1 `POST /v1/customer/vendor-applications` with `contactEmail` `Owner@AlWaha.sa`, `businessType` `butcher` and `bankName` `مصرف الراجحي` (all three optional in the API; the dashboard form requires them) | 201; the answer has `number` `V-…`, `contactEmail` stored lowercase, and equals the next `GET …/latest`; **one** `received` email to that address, subject `استلمنا طلب انضمامك إلى جزلة ({number}) · We received your Jazlah application ({number})`, body Arabic then English in one message (no stored language) | **#252 AC1**; vendor-emails §3, §4, §5.1 |
| MAIL-02 | an invalid `contactEmail` (no `@`, a display name `Name <a@b.sa>`, over 254 characters); a `businessType` outside `butcher`/`slaughterhouse`/`farm` (e.g. `butchery`); a 1-character or 101-character `bankName` | 400 `VALIDATION_FAILED` with the field in `details`; nothing stored, no email | #252; vendor-emails §3, §13 |
| MAIL-03 | A `POST /v1/admin/vendor-applications/:id/approve` (area `vendors`) with commission 1250 | 200, approved; the vendor's `contactEmail` = the application's; **one** `approved` email, subject `تم قبول طلب انضمامك إلى جزلة · Your Jazlah application is approved`, with `12.5%` and the links `{base}/login` / `{base}/en/login`; **one** SMS to the account phone: `جزلة: تم قبول طلبك {number}. التفاصيل في بريدك.` (no link) | **#252 AC1**; vendor-emails §4, §5.2, §6 |
| MAIL-04 | A `POST /v1/admin/vendor-applications/:id/reject` with a note | 200, rejected; **one** `rejected` email, subject `بخصوص طلب انضمامك إلى جزلة ({number}) · About your Jazlah application ({number})`, with the note as written and the links `{base}/vendor/apply?reapply=1` / `{base}/en/vendor/apply?reapply=1`; no SMS | **#252 AC1**; vendor-emails §4, §5.3 |
| MAIL-05 | the fake mail provider fails once with a retryable error (`unavailable`/`timeout`/`throttled`/`unknown`) on approve | the application **stays approved** and the review answer doesn't wait; the `mail` job is retried (queue default: 5 attempts, exponential backoff from 1 s) and then delivered once, with an idempotency key per outbox row | **#252 AC2**; vendor-emails §7 |
| MAIL-06 | the retries run out (5 retryable failures), or one non-retryable failure (`invalid-message`, `sender-rejected`, `provider-misconfigured`, `quota-exceeded`, an invalid phone) that fails the job at once | the application is still approved; the job stays failed in the queue `vendor-application-messages` (kept 14 days) and is logged in the API log with the application id only (no address, no text); nothing is rolled back | #252 AC2; vendor-emails §7 |
| MAIL-07 | the send happens only after the commit (an outbox row, topic `vendors.application-messages`, key `vendor-application:{applicationId}:{received\|approved\|rejected}`, relayed every 30 s): a rolled-back approve writes no row and sends nothing | no email, no SMS | #252; vendor-emails §7 |
| MAIL-08 | the 3 email templates (`received`, `approved`, `rejected`), each Arabic then English in one message (subject `<ar> · <en>`, a plain-text body, an HTML body with `dir="rtl"`/`dir="ltr"` blocks and the link as a button, values escaped), and the 2 SMS texts; every variable (`{number}`, `{businessNameAr}`/`{businessNameEn}`, `{commission}`, `{note}`, `{dashboardUrlAr}`/`{dashboardUrlEn}`, `{reapplyUrlAr}`/`{reapplyUrlEn}`) filled in (no `{…}` left); sender `جزلة <no-reply@jazla-sa.com>` | snapshot of each render (3 emails × text + HTML, 2 SMS) | playbook §2.10; vendor-emails §5, §6 |
| MAIL-09 | the `log` provider (`RESEND_API_KEY` unset: staging and prod until Resend) | the send is recorded in the log without the address, subject or body; no error, the review succeeds | §3; vendor-emails §1, §5 |
| MAIL-10 | the approval SMS with `SMS_PROVIDERS=log` | logged (Arabic only, under 70 characters, no link); OTP sign-in still goes through Twilio Verify | §3; vendor-emails §6 |
| MAIL-11 | submit, approve and reject with no `contactEmail` | `contactEmail` null; no email at any step; the approval SMS still goes out: `جزلة: تم قبول طلبك {number}. ادخل إلى لوحة التاجر برقم جوالك.` | vendor-emails §3, §6, §13 |
| MAIL-12 | approve twice (or approve and reject racing) | the second is 409 `VENDOR_APPLICATION_NOT_PENDING`; nothing is written or sent a second time | vendor-emails §4, §13 |
| MAIL-13 | commission formatting in the `approved` email: 1000 / 1250 / 1275 / 0 basis points | `10%` / `12.5%` / `12.75%` / `0%`; the commission the admin approved is shown even if the rate changes before the send | vendor-emails §5, §7, §13 |
| MAIL-14 | the application number: old applications after migration `20261228000300_vendor_application_messages`, then a new submit or a re-apply | old rows are numbered in `created_at` order from 1001; a new row continues the sequence; `number` shows in the submit answer, `GET /v1/customer/vendor-applications/latest`, the admin list and detail | vendor-emails §3, §8 |
| MAIL-15 | a retryable failure in MAIL-05 hits the SMS instead | the SMS may, rarely, go out twice (the SMS port has no idempotency key); accepted, not a failure | vendor-emails §7 |

## Flag off (FLG)

| ID | Step | Expected | Covers |
|---|---|---|---|
| FLG-01 | `visits` off: every visit, slot and animal route (public, customer, vendor, the admin `GET /admin/visits` and `/admin/visits/:id`) | 404 `FEATURE_DISABLED`, `details.feature` `visits`, before body validation; `GET|PUT /admin/visits/settings`, `GET /admin/visits/vendors` and `PUT /admin/vendors/:id/visits` stay open (200) | DoD 3 |
| FLG-02 | off: no `visit.booked`/`visit.cancelled` events, no reminders or visit notifications, no deposit-expiry pushes | none sent; `visit-payment-expiry` and `visit-completion` still run (no stranded booking; a late capture is still refunded) | DoD 3 |
| FLG-03 | off with existing bookings and animals; then back on | the data is kept and shows again | |
| FLG-04 | off: an order with `source` `animal` that already exists | still readable through the normal order routes | |
| FLG-05 | `GET /v1/public/settings/client` | `features.visits` false/true | |
| FLG-06 | `visits` off: submit, approve and reject a vendor application | not gated by any flag (no new flag); the emails and the approval SMS still send | vendor-emails §2 |
| FLG-07 | `visits` off: an animal `reserved` past `depositDueAt` | the expiry job does nothing and sends no notices; the animal stays unchanged | DoD 3 |

## Roles and ownership (ROL)

| ID | Case | Expected |
|---|---|---|
| ROL-01 | a customer token on vendor and admin visit routes; a vendor token on customer routes; A0 without `orders` on the admin bookings | 403 `FORBIDDEN` (wrong audience) / 403 `PERMISSION_DENIED` (staff without the area) |
| ROL-02 | another customer's booking or animal | 404 |
| ROL-03 | another vendor's booking, slots or animal | 404 |
| ROL-04 | a vendor without `visitsEnabled` calls the vendor visit and animal routes | 403 `VISITS_NOT_ENABLED` on `PUT /vendor/visit-settings`, the overrides, the calendar and the animal routes; `GET /vendor/visit-settings`, the bookings list and detail and check-in/no-show/cancel still answer 200 |
| ROL-05 | the deactivated customer C3; deactivated vendor staff (`organisation-status.guard.ts`) | 403 `ACCOUNT_DISABLED` |
| ROL-06 | no token on customer, vendor or admin routes | 401 `UNAUTHORIZED` |
| ROL-07 | only the admin sets `visitsEnabled` (`PUT /admin/vendors/:id/visits`, staff area `settings`) | vendor: 400 `VALIDATION_FAILED` (as VVN-09); unchanged |

## Store compat (CMP)

| ID | Case | Expected |
|---|---|---|
| CMP-01 | 1.0, 1.1.0 and 1.2.0 against the new API (static spec diff of the operations each app uses) | no removed or renamed field, no new required field |
| CMP-02 | an order with `source` `animal` in the order list and detail of 1.0 (`67799505`), 1.1.0 (`957c48f0`) and 1.2.0 (`2b9a216b`) | no parse error: no build has an order `source` field and the client ignores unknown keys, so `source`, `reservedAnimalId`, `depositHalalas` and `visitFeeCreditHalalas` are ignored; `orderType` `carcass` is an existing value; known cosmetic gap: an old app's sum doesn't show the deposit and credit lines |
| CMP-03 | new notification kinds `visit_booked`, `visit_reminder_24h`, `visit_reminder_2h`, `visit_cancelled_by_vendor` (route `visit`) and `animal_registered`, `animal_deposit_due_soon`, `animal_deposit_paid`, `animal_deposit_expired`, `animal_cancelled_by_vendor`, `animal_cancelled_by_customer` (route `animal`) on 1.x | shown in the inbox with their text; a tap opens nothing; no crash (as O-7 / #941) |
| CMP-04 | `features.visits` in the settings response | 1.x ignores the unknown key |
| CMP-05 | the wallet kinds `visit_payment`, `visit_refund`, `animal_deposit_payment`, `animal_deposit_refund` on the 1.1 and 1.2 wallet screen | shown as «أخرى»; no crash |
| CMP-06 | `PaymentResponseDto` and the order and charity payment paths after the `visit_booking_id` and `reserved_animal_id` columns | unchanged (static spec diff) |

## Dashboard (DSH, #168, staging)

| ID | Step | Expected | Covers |
|---|---|---|---|
| DSH-01 | `/vendor/visits` calendar: bookings per day and slot, with visitor counts | matches the API; Riyadh time «10:00 ص» | #168 A |
| DSH-02 | overrides: add a slot, close a day | as VSL-03/04 | #168 A |
| DSH-03 | booking detail: check-in, no-show, vendor cancel (with the confirm dialog) | as VVN rows; the screen re-reads | #168 A |
| DSH-04 | register an animal (product/size from `GET /vendor/animals/products`, tag, optional weight/age, photo, agreed price, deposit 0…agreed); vendor cancel with a required note (3–300) | as ANM-01/03/11; it shows in the app at once | **#168 AC1** |
| DSH-05 | vendor visit settings: fee and fee credit | as VVN-08 | #168 A |
| DSH-06 | a new booking appears live without a reload | as RTM-01 | #166 AC2 |
| DSH-07 | `/admin/settings/visits`: default weekly slots; `visitsEnabled` per vendor; the visits overview | as VSL-06, ROL-07 | #168 B |
| DSH-08 | AR/EN, RTL, plurals, one shared time formatter, loading/empty/error states; generated client only, no mocks left; every Figma state at a 100% match or listed in `docs/frontend/not-built-yet.md` | DoD 8, 9 | |
| DSH-09 | `visits` off | no visits menu items or pages | DoD 3 |
| DSH-10 | the dashboard e2e uses `follow()` | | DoD 13 |

## Mobile (MOB, #169, staging)

| ID | Step | Expected | Covers |
|---|---|---|---|
| MOB-01 | **the full journey:** vendors offering visits → V1 → day → slot → visitors → pay the fee → booking detail (map, «الاتجاهات» opens Apple Maps on iOS and Google Maps on Android with the farm coordinates; no new Maps API key) → the vendor checks in and registers the animal → «مواشيّ» shows it → pay the deposit → schedule slaughter (engine day picker, cut, packaging) → the order | each step's status as the API rows; order total 125000 | **#169 AC1** |
| MOB-02 | cancel outside and inside 24 h | the confirm text follows `freeCancelUntil` and tells the customer about the refund or no refund before confirming (client strings, `TBD-C` ARB/Figma); after `startsAt` no cancel button (`allowedActions`) | VCN-01/02 |
| MOB-03 | a free visit (fee 0): no payment step | as VBK-04 | §3 |
| MOB-04 | the reminder push opens the booking | as RTM-06 | #169 |
| MOB-05 | link to an occasion from the animal detail | offered only when `allowedActions` has `link_occasion` (a platform-vendor animal, `occasions` on, a `needs_quote` request with no animal); only those requests are listed | OCC-01…04, OCC-07 |
| MOB-06 | a deposit expiring: the `depositDueAt` deadline shown; after the job, «ملغاة» with the reason «انتهت مهلة دفع العربون» / "The deposit wasn't paid in time" | ANM-07, ANM-17 | |
| MOB-07 | from a completed booking, open the animal (`openAnimal(animalId)`, MOB-2) | the right animal | playbook §1 |
| MOB-08 | AR/EN, RTL, «2:00 م» from one shared formatter, plurals of visitors, loading/empty/error/offline; generated client only, no mocks left; every Figma state of «المواعيد والزيارة» at a 100% match or listed in `docs/frontend/not-built-yet.md` | DoD 8, 9 | |
| MOB-09 | `visits` off | no entry points, no «مواشيّ», deep links open home | DoD 3 |

## Coverage

### Acceptance criteria

| Issue | Acceptance criterion | Rows |
|---|---|---|
| #165 | epic, no AC of its own | all rows |
| #166 AC1 | a slot at capacity → `SLOT_FULL`; a closed override hides the slots | VBK-07, VBK-08, VSL-03 |
| #166 AC2 | the vendor sees a new booking in real time | RTM-01, DSH-06 |
| #167 AC1 | register → deposit (fee credited) → schedule → order total = agreed − deposit − credit | SCH-11 (SCH-01, ANM-01, ANM-05) |
| #168 AC1 | a registered animal appears in the customer's app immediately | ANM-01, DSH-04 |
| #169 AC1 | the full visit → animal → order flow works on staging | MOB-01 |
| #170 AC1 | ledger and payout totals include fees and deposits, no double counting | FIN-03, FIN-05, FIN-07 |
| #170 AC2 | the visit → animal → deposit → order journey passes in CI | FIN-08 |
| #252 AC1 | submit, approve and reject each send exactly one email | MAIL-01, MAIL-03, MAIL-04 |
| #252 AC2 | a provider failure leaves the application approved, and the send is retried | MAIL-05, MAIL-06 |

Every AC has at least one row.

### Playbook §3 decisions

| Decision | Rows |
|---|---|
| who offers visits; `visitsEnabled` admin only | VSL-02, VBK-11, VVN-09, ROL-07 |
| visit fee optional, online, never cash | VBK-01, VBK-04, VBK-05, VBK-06 |
| cancel free up to 24 h; no refund inside 24 h or no-show; vendor cancel full refund + push | VCN-01…03, VVN-03, VVN-04 |
| fee credit once | SCH-01, SCH-03, SCH-05 |
| animal registration, deposit ≤ agreed | ANM-01…04 |
| deposit within 48 h, then cancelled by the job with pushes | ANM-07…09 |
| deposit refund: customer cancel kept, vendor cancel full refund | ANM-10, ANM-11 |
| schedule creates a normal order, total agreed − deposit − credit | SCH-01…11 |
| link to an occasion: same customer, platform-vendor animal only (animals.md D7), `needs_quote` request, one animal per request, no cooked request | OCC-01…13 |
| commission on fee and deposit, counted once | FIN-01…07, FIN-09, FIN-10 |
| emails through Resend, `log` until it's set up | MAIL-08, MAIL-09 |
| approval SMS through `log` | MAIL-03, MAIL-10 |
| new flag `visits`, off on prod | FLG-01…06 |

### Definition of Done lines (playbook §5)

| DoD | Line | Rows |
|---|---|---|
| 1 | action answer = GET | every POST/PATCH/PUT row (rule in "How to read") |
| 2 | no placeholder fields | reviewer check on every response |
| 3 | flag off | FLG-01…06, DSH-09, MOB-09 |
| 4 | roles and ownership (incl. deactivated customer and staff) | ROL-01…07, VVN-06, ANM-13, OCC-02, VSL-07 |
| 5 | money, refunds, idempotent webhooks, order total | VBK-03, VBK-12, VBK-16, VCN-01…10, ANM-05…16, SCH-01…18, OCC-06, OCC-10, FIN-01…10 |
| 6 | capacity and concurrency | VBK-07, VBK-10, VBK-14, ANM-06, SCH-07, SCH-16 |
| 7 | realtime and jobs | RTM-01…05, VBK-12, VVN-07, ANM-07, ANM-08, ANM-17 |
| 8 | AR/EN, plurals, Riyadh time, RTL | VBK-13, DSH-08, MOB-08 |
| 9 | generated client, client states, re-read, Figma | DSH-03, DSH-08, MOB-08 |
| 10 | maps «الاتجاهات», no new key | MOB-01 |
| 11 | store compat | CMP-01…06 |
| 12 | docs in the same PR | not a test row (PR review) |
| 13 | tests, `follow()` | every row; DSH-10 |

## Still open (`TBD-C`)

- **Client strings:** the visitor plurals (VBK-13) and the cancel confirm texts (MOB-02) come from the client ARB/Figma, not the contracts.
- **VAT on E1–E3:** the admin VAT report counts them since #1055 (FIN-10); ZATCA does not yet.
- **Not in #167:** the admin read of the animal photo (ANM-04), and how a coupon or points on an animal schedule are refused (animals.md §4.3 says "not accepted" with no code).
- **Test-data assumptions:** pickup delivery fee 0 and V1 `bags` packaging 0 (SCH rows), occasion `depositPct` 30% (OCC-06), commission 10%.
