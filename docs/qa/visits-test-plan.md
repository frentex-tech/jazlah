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

**Status:** this plan was written on 2026-12-28, before the contracts were merged. Its rows follow the owner's decisions (playbook §3) and the issue bodies.

- Anything a contract still has to fix is marked **`TBD-C`**: exact paths, field names, error codes, push texts and settings ranges.
- When `docs/contracts/v11-part5/visits.md`, `animals.md` and `vendor-emails.md` merge, JAZ-OPS replaces every `TBD-C` with the contract's value in a follow-up PR.
- If a row and a merged contract disagree, the contract wins, except on a playbook §3 decision.

## How to read this plan

- **Source of truth.** Playbook §3 and §5 are binding. The issue bodies give the scope and the acceptance criteria (AC).
- **Names fixed by the playbook:**
  - the flag `visits`;
  - the payment purposes `visit_fee` and `animal_deposit`;
  - the vendor fields `visitsEnabled` (admin only), `visitFeeHalalas` and `feeCreditAvailable`;
  - the setting `visits.depositPayHours` (default 48), the template `visits.defaultSlots`, the override `VendorVisitOverride`;
  - the order `source` value `animal`;
  - the realtime events `visit.booked` and `visit.cancelled` to `vendor:{organisationId}`;
  - the error codes `SLOT_FULL` (new in #166; `TBD-C` its HTTP status; the existing `DAY_FULL`/`KITCHEN_FULL` are the pattern) and `FEATURE_DISABLED` (404).
- **Status machines (playbook §2):**

  | Entity | From → to | Who | Notes |
  |---|---|---|---|
  | `VisitBooking` | (new) → `booked` | customer | after the fee is paid; when the fee is 0, straight away. `TBD-C`: the pre-payment state (no booking row until paid, or a new state) |
  | | `booked` → `checked_in` | vendor | on the visit day (`TBD-C` the window) |
  | | `checked_in` → `completed` | vendor or job `TBD-C` | |
  | | `booked` → `cancelled` | customer, vendor | refund rule in VCN rows |
  | | `booked` → `no_show` | vendor | after the slot start (`TBD-C`) |
  | `ReservedAnimal` | (new) → `reserved` | vendor | only for a `checked_in` or `completed` booking |
  | | `reserved` → `deposit_paid` | customer | within `depositPayHours` |
  | | `reserved` → `cancelled` | job | deposit not paid in time |
  | | `deposit_paid` → `scheduled` | customer | creates the order (`source` `animal`) |
  | | → `linked_occasion` | customer | `occasionRequestId` set; the animal follows the occasion flow (`TBD-C`: a status value or a field, and which animal states may be linked) |
  | | `scheduled` → `slaughtered` | order flow | follows the order status (`TBD-C`) |
  | | `reserved`/`deposit_paid` → `cancelled` | customer, vendor | refund rule in ANM rows |

  A transition that isn't in the table answers 409 (`TBD-C` the code, e.g. `VISIT_ACTION_NOT_ALLOWED` / `ANIMAL_ACTION_NOT_ALLOWED`, with `details: {status, action}`).
- **Money (CLAUDE.md, playbook §3).**
  - Every amount is integer halalas.
  - Prices include 15% VAT, and the plan does no VAT math on the visit fee or the deposit.
  - Payments use the existing methods: card, mada and wallet. Cash is never offered for `visit_fee` or `animal_deposit`.
  - Refunds go to the original method.
  - The vendor's commission rate applies to the visit fee and the deposit. A deposit that becomes part of an order is counted once, in the order.
- **Action answer = GET (DoD 1).** After every POST/PATCH/PUT, the next GET returns the same body, for every audience that can read it. This applies to every row and isn't repeated in each cell.
- **Frozen time.** The suite uses the same `FixedClock` on `CLOCK` as `docs/qa/scheduling-test-plan.md`.
  - D0 = **2027-03-10 09:00** Riyadh (UTC+3).
  - Jobs run by calling their use case at the frozen time: the reminders, the deposit expiry, and `TBD-C` completion.
- **Paths (from the issue bodies, all under `/v1`; `TBD-C` until the contract merges):**
  - public: `GET /public/vendors/:id/visit-slots?from&to`, and `TBD-C` a list of vendors offering visits;
  - customer visits: `POST /customer/visits {vendorId, date, slotStart, visitors}`, `GET /customer/visits`, `GET /customer/visits/:id`, `POST /customer/visits/:id/cancel`;
  - vendor visits: `GET /vendor/visits`, `PUT /vendor/visit-slots`, `POST /vendor/visits/:id/check-in`, `POST /vendor/visits/:id/no-show`, `TBD-C` vendor cancel, `TBD-C` vendor visit settings (fee, credit);
  - animals: `POST /vendor/visits/:id/animals`, `GET /customer/animals`, `GET /customer/animals/:id`, `POST /customer/animals/:id/pay-deposit`, `POST /customer/animals/:id/schedule {date, cutId, packagingId, exclusionIds, fulfilment}`, `POST /customer/animals/:id/link-occasion {occasionRequestId}`, `TBD-C` customer and vendor animal cancel;
  - admin: `TBD-C` `GET|PUT /admin/settings/visits` (default slots), the per-vendor `visitsEnabled`, and the visits overview.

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
| `visits.depositPayHours` | 48 (`TBD-C` range) |
| `visits.defaultSlots` | Sat–Thu `09:00–11:00` and `16:00–18:00`, capacity 10 visitors each; Fri none (`TBD-C` the shape of `capacityGroups`) |
| cancel window | 24 h before `slotStart` (playbook §3; `TBD-C` whether it's a setting or a constant) |
| reminders | 24 h and 2 h before `slotStart`, push + inbox |
| mail | `MAIL_PROVIDER` `fake` in CI, `log` on staging and prod until Resend is set up (§3); sender `جزلة <no-reply@jazla-sa.com>` |
| SMS | `log` for non-OTP SMS (the approval SMS) |
| payments | the `fake` provider in CI and on staging |

## Test data: the suite creates it

| Key | What | Values |
|---|---|---|
| V1 | partner vendor, `visitsEnabled` true | `visitFeeHalalas` **5000** (50.00 ﷼), `feeCreditAvailable` **true**, commission **10%** (ASSUMPTION: the test vendor's rate), farm location set |
| V2 | partner vendor, `visitsEnabled` true | `visitFeeHalalas` **0** (free), `feeCreditAvailable` false |
| V3 | partner vendor, `visitsEnabled` **false** | has slots in the template; must not be bookable |
| J | Jazlah's own store, `visitsEnabled` true | `visitFeeHalalas` 5000, `feeCreditAvailable` false |
| C1, C2 | customers with a card on the fake provider and a wallet balance of 10000 | C2 is for the race and ownership rows |
| PJ | J carcass product | for SCH-03 |
| C3 | customer, deactivated | |
| VS1 | vendor staff of V1 | |
| VS2 | vendor staff of V2 | |
| A | admin with `settings`; A0, staff without `settings` | |
| P1 | V1 carcass product, size S1 | the cut and packaging from the V1 catalogue |
| T-far | a V1 slot at **D0 + 3 days 10:00** (2027-03-13) | outside 24 h |
| T-near | a V1 slot at **D0 + 20 h** (2027-03-11 05:00, an override slot) | inside 24 h |

**Worked money example (used across the rows; playbook §2.3):**

| Item | Halalas | ﷼ |
|---|---|---|
| visit fee paid (`visit_fee`) | 5000 | 50.00 |
| agreed animal price | 180000 | 1,800.00 |
| deposit (`animal_deposit`) | 50000 | 500.00 |
| fee credit (V1 allows it, once) | 5000 | 50.00 |
| **order total = agreed − deposit − credit** | **125000** | **1,250.00** |
| commission at 10% on a fee that isn't credited (FIN-01) | 500 | 5.00 |
| commission at 10% on the animal, counted once in the order: 10% of 180000 (deposit + credit + the rest) | 18000 | 180.00 |

`TBD-C`: does the commission on a credited fee move into the order, or stay on the fee? The rule is "no double counting" (#170), and FIN-03 asserts it either way.

## Slots (VSL, #166)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| VSL-01 | `GET /public/vendors/V1/visit-slots?from=D0&to=D0+7d` | — | 200; the template slots per day, with the seats left; Fri empty | #166 |
| VSL-02 | the same for V3 (`visitsEnabled` false) | — | 404 `TBD-C` (`NOT_FOUND` or `VISITS_NOT_ENABLED`); no slots | §3 who offers visits |
| VSL-03 | VS1 `PUT /vendor/visit-slots` closes 2027-03-14; then VSL-01 | VS1 | 200; that day has no slots | **#166 AC1** (a closed override hides the slots) |
| VSL-04 | VS1 adds an override slot on 2027-03-11 05:00 (T-near) with capacity 2 | VS1 | 200; the slot is listed with 2 seats | #166 |
| VSL-05 | VS1 closes a day that has a booking | VS1 | `TBD-C`: 409, or allowed with a vendor cancel and refund of each booking (then as VVN-04) | #166 |
| VSL-06 | admin sets `visits.defaultSlots`; a vendor without overrides gets them | A | 200; VSL-01 shows the new template | #168 B |
| VSL-07 | A0 (no `settings`) writes the default slots | A0 | 403 `PERMISSION_DENIED` | DoD 4 |
| VSL-08 | `from` after `to`, a range over `TBD-C` days, or a past date | — | 400 `VALIDATION_FAILED`; past slots are never listed | #166 |

## Booking and fee payment (VBK, #166)

Each paid booking has a `visit_fee` payment. Seats are held from when the payment is created (`TBD-C`: hold, or count only after paid).

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| VBK-01 | C1 `POST /customer/visits {V1, T-far, visitors: 3}` | C1 | 201 with `payment.nextAction`; the booking state before payment is `TBD-C` | a `visit_fee` intent of **5000** |
| VBK-02 | the fake provider confirms (webhook) | — | booking `booked`; the vendor gets `visit.booked` (RTM-01); C1's GET shows the farm location and `directionsUrl` | 5000 paid; no earnings entry yet (written per FIN-01, `TBD-C` timing) |
| VBK-03 | the webhook replays | — | 200; one payment, one booking, one event | idempotent (DoD 5) |
| VBK-04 | C1 books V2 (fee 0) | C1 | 201, `booked` at once; no payment | 0 |
| VBK-05 | C1 pays the fee with the wallet; and with mada | C1 | 201, `booked` | wallet −5000; mada 5000 |
| VBK-06 | cash or COD for `visit_fee` | C1 | 400/422 `TBD-C`; cash isn't offered | §3 never cash |
| VBK-07 | **race:** C1 and C2 both book the last 2 seats of T-near (capacity 2, `visitors: 2`) | C1, C2 | one 201; the other **`SLOT_FULL`** (`TBD-C` status); no payment for the loser | **#166 AC1**; DoD 6 |
| VBK-08 | `visitors` larger than the seats left | C1 | `SLOT_FULL` | #166 AC1 |
| VBK-09 | `visitors` 0, or over `TBD-C` max | C1 | 400 `VALIDATION_FAILED` | |
| VBK-10 | a double submit with the same `Idempotency-Key` | C1 | 200, the same booking | DoD 6 |
| VBK-11 | book V3 (`visitsEnabled` false), a closed day, or a past slot | C1 | 404/409 `TBD-C` | §3 |
| VBK-12 | the payment fails or expires | — | booking `TBD-C` (cancelled or expired); seats freed | 0 charged |
| VBK-13 | the plural in the summary: 1 / 2 / 3–10 / 11+ visitors | C1 | «زائر واحد» / «زائران» / «3 زوار» / «11 زائرًا» (`TBD-C` texts) | DoD 8 |

## Customer cancel (VCN, #166)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| VCN-01 | C1 cancels the T-far booking at D0 (more than 24 h before) | C1 | 200, `cancelled`; vendor gets `visit.cancelled`; seats freed | **full refund 5000** to the original method; no vendor earnings |
| VCN-02 | C1 cancels the T-near booking at D0 (20 h before, inside 24 h) | C1 | 200, `cancelled` (`TBD-C`: or 409 if a late cancel isn't allowed) | **no refund**; 5000 stays with the vendor as earnings |
| VCN-03 | exactly 24 h before (`slotStart − 24h`) | C1 | the boundary is inclusive or exclusive per `TBD-C`; the test pins both sides at −1 s and +1 s | |
| VCN-04 | a wallet-paid booking cancelled outside 24 h | C1 | 200 | +5000 to the wallet |
| VCN-05 | a free booking (V2) cancelled at any time | C1 | 200, `cancelled` | 0 |
| VCN-06 | cancel twice | C1 | 200, same body, one refund | idempotent |
| VCN-07 | cancel after `checked_in`, `completed` or `no_show` | C1 | 409 `TBD-C` | |
| VCN-08 | the refund webhook replays | — | one refund row | idempotent |

## Vendor actions (VVN, #166, #168)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| VVN-01 | VS1 checks in C1's T-far booking on the day | VS1 | 200, `checked_in` | |
| VVN-02 | check-in before the visit day | VS1 | 409 `TBD-C` | |
| VVN-03 | VS1 marks no-show after the slot start | VS1 | 200, `no_show` | **no refund**; 5000 to the vendor's earnings |
| VVN-04 | VS1 cancels a `booked` visit (any time) | VS1 | 200, `cancelled`; C1 gets a push (`TBD-C` text) | **full refund 5000** |
| VVN-05 | no-show before the slot start; check-in after `no_show` | VS1 | 409 | |
| VVN-06 | VS2 acts on V1's booking | VS2 | 404 | DoD 4 |
| VVN-07 | `checked_in` → `completed` (`TBD-C`: action or job) | VS1 / job | `completed` | per FIN-01 / FIN-03 (no fee entry while a credit is still possible, or a reversal when it's used: `TBD-C`) |
| VVN-08 | VS1 changes `visitFeeHalalas` and `feeCreditAvailable` | VS1 | 200; new bookings use the new fee; existing bookings keep their `feeHalalas` and credit flag | |
| VVN-09 | VS1 sets `visitsEnabled` | VS1 | 403, or the field is ignored (`TBD-C`); `visitsEnabled` unchanged; only the admin sets it | §3 admin only |

## Realtime and reminders (RTM, #166)

| ID | Step | Expected | Covers |
|---|---|---|---|
| RTM-01 | VBK-02 on instance 1; VS1's socket on instance 2 | `visit.booked` reaches `vendor:{V1 org}` in **< 1 s**, with the full payload (`TBD-C` the fields) | **#166 AC2**; DoD 7 |
| RTM-02 | VCN-01 | `visit.cancelled` to the vendor room | #166 |
| RTM-03 | the 24 h and 2 h reminders for T-far | one push + inbox each, at `slotStart − 24h` and `− 2h`; never twice when the job runs again | DoD 7 |
| RTM-04 | a booking cancelled before its reminder time | no reminder | |
| RTM-05 | a T-near booking made 20 h before | no 24 h reminder; the 2 h one only | |
| RTM-06 | the reminder deep link | opens the booking detail (`TBD-C` route) | #169 |

## Reserved animals (ANM, #167)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| ANM-01 | VS1 registers an animal on C1's `checked_in` booking: P1/S1, tag `SA-1001`, photo, agreed **180000**, deposit **50000** | VS1 | 201, `reserved`; it shows in C1's `GET /customer/animals` at once, with tag and photo | **#168 AC1** |
| ANM-02 | register on a `booked` (not yet checked in), `cancelled` or `no_show` booking | VS1 | 409 `TBD-C` | |
| ANM-03 | deposit > agreed price; deposit 0 (`TBD-C` allowed?); a negative or non-integer amount | VS1 | 400 `VALIDATION_FAILED` | §3 deposit ≤ agreed |
| ANM-04 | the photo: purpose `TBD-C` (e.g. `animal.photo`), jpeg/png/webp, `TBD-C` size; who reads it: C1, V1 and the admin only | VS1 | another customer gets 404 | playbook §2.9 |
| ANM-05 | C1 `POST …/pay-deposit` (card) | C1 | 200, `payment.nextAction`; after the webhook, `deposit_paid` | **`animal_deposit` 50000** |
| ANM-06 | the deposit webhook replays; pay-deposit twice | C1 | one payment | idempotent |
| ANM-07 | **the deposit expiry:** no payment by registration + 48 h; the job runs at +48 h 1 min | job | `cancelled`; a push to C1 and V1 (`TBD-C` texts) | 0 charged |
| ANM-08 | the expiry job runs twice; and a deposit paid at +47 h 59 min | job | one cancel and one push; the paid animal stays `deposit_paid` | DoD 7 |
| ANM-09 | `visits.depositPayHours` changed to 24 | A | new registrations expire at +24 h; existing ones keep their deadline (`TBD-C`) | |
| ANM-10 | C1 cancels a `deposit_paid` animal | C1 | 200, `cancelled` | **no refund**; 50000 goes to V1 as earnings (FIN-04) |
| ANM-11 | V1 cancels a `deposit_paid` animal | VS1 | 200, `cancelled`; a push to C1 (`TBD-C`) | **full refund 50000** to the original method |
| ANM-12 | either side cancels a `reserved` animal (no deposit yet) | C1/VS1 | 200, `cancelled` | 0 |
| ANM-13 | C2 reads or pays C1's animal | C2 | 404 | DoD 4 |
| ANM-14 | pay a deposit on a `cancelled` animal | C1 | 409 | |

## Schedule → order (SCH, #167)

| ID | Step | Actor | Expected | Money |
|---|---|---|---|---|
| SCH-01 | C1 `POST …/schedule {date from the scheduling engine, cutId, packagingId, exclusionIds, fulfilment}` on the `deposit_paid` animal | C1 | 201/200; the animal is `scheduled`, with `orderId`; the order has `source` `animal` and is a carcass order from P1/S1 | **order total 125000** = 180000 − 50000 − 5000 credit |
| SCH-02 | the order pays the rest through the normal checkout (card) | C1 | the order is paid and follows the normal flow | 125000 charged |
| SCH-03 | the same without credit, at J's store (`feeCreditAvailable` false), product PJ agreed 180000, deposit 50000 | C1 | order total = 180000 − 50000 = **130000** | no credit |
| SCH-04 | a free visit (V2): credit 0 | C1 | total = agreed − deposit | |
| SCH-05 | the credit is used **once**: a second animal from the same booking, agreed 100000, deposit 20000 | C1 | the second order total = 100000 − 20000 = **80000**, no credit | §3 once |
| SCH-06 | a day the scheduling engine doesn't offer (closed, full, past) | C1 | 409/400 `TBD-C`, as the normal checkout | |
| SCH-07 | schedule twice | C1 | one order (idempotent) | DoD 6 |
| SCH-08 | schedule a `reserved` (unpaid) or `cancelled` animal | C1 | 409 | |
| SCH-09 | the order is cancelled under the normal order rules | C1 | the normal refund of what the order charged (125000 per the order rules); the deposit follows the animal cancel rule (`TBD-C`: is the animal `cancelled`, and the deposit kept?) | |
| SCH-10 | the order reaches its final status | — | the animal is `slaughtered` | |
| SCH-11 | **#167 AC:** register → deposit (fee credited) → schedule | e2e | order total = agreed − deposit − credit = 125000 | **#167 AC1** |

## Link to an occasion (OCC, #167)

| ID | Step | Actor | Expected |
|---|---|---|---|
| OCC-01 | C1 links the `deposit_paid` animal to C1's **open** occasion request at V1 | C1 | 200; `occasionRequestId` set; the animal follows the occasion flow; it can't be scheduled |
| OCC-02 | link to another customer's occasion | C1 | 404 |
| OCC-03 | link to C1's occasion at another vendor | C1 | 409 `TBD-C` (same vendor only) |
| OCC-04 | link to a closed, cancelled or quoted-and-accepted occasion (`TBD-C` which statuses count as open) | C1 | 409 |
| OCC-05 | link a `reserved` (no deposit) or `scheduled` animal | C1 | `TBD-C` which states may be linked; a `scheduled` animal → 409 |
| OCC-06 | the money in the occasion quote | A | `TBD-C`: how the deposit and the credit show in the occasion quote |

## Finance (FIN, #170)

| ID | Case | Expected (V1 ledger, commission 10%) | Covers |
|---|---|---|---|
| FIN-01 | a fee 5000 on a visit that completes and is never credited (no animal, or `feeCreditAvailable` false) | a fee earnings entry of 5000 − 500 commission = 4500 (`TBD-C` the entry type and when it is written) | #170 |
| FIN-02 | a fee kept on a late cancel (VCN-02) or a no-show (VVN-03) | the same 4500 entry | |
| FIN-03 | a fee credited into an order (SCH-01; in FIN-08 the visit completes first) | no fee entry is left standing: it is deferred while a credit is possible, or reversed when the credit is applied (`TBD-C` which); the order counts the full 180000 once | **#170 AC1** (no double counting) |
| FIN-04 | a deposit kept after a customer cancel (ANM-10) | a deposit earnings entry of 50000 − 5000 = 45000 | #170 |
| FIN-05 | a deposit that becomes part of an order (SCH-01) | counted once, in the order; no separate deposit entry | **#170 AC1** |
| FIN-06 | the full refunds (VCN-01, VVN-04, ANM-11) | no earnings; a reversal if an entry was written | |
| FIN-07 | the payout and the reports for the period | the totals include FIN-01…05 exactly once | **#170 AC1** |
| FIN-08 | **the journey** `visit-animal-order.e2e-spec.ts`: book → pay the fee → check-in → register → pay the deposit → schedule → pay the order → ledger | passes in CI | **#170 AC2** |

## Vendor application emails (MAIL, #252)

| ID | Step | Expected | Covers |
|---|---|---|---|
| MAIL-01 | an applicant submits a vendor application with the required contact email, the business type (`butcher`/`slaughterhouse`/`farm`) and the bank name | 201; **one** "received" email to that address, with the application number, in the applicant's language (`TBD-C` the language rule) | **#252 AC1** |
| MAIL-02 | a missing or invalid email; a business type outside the 3 | 400 `VALIDATION_FAILED` | #252 |
| MAIL-03 | the admin approves | 200, approved; **one** "approved" email (dashboard link, commission) and **one** SMS without a link | **#252 AC1** |
| MAIL-04 | the admin rejects with a note | 200, rejected; **one** "rejected" email (the review note, the re-apply link); no SMS | **#252 AC1** |
| MAIL-05 | the fake mail provider fails on approve | the application **stays approved**; the send is retried through the queue (`TBD-C` attempts and backoff) and then delivered once | **#252 AC2** |
| MAIL-06 | the retries run out | the application is still approved; the failure is logged (`TBD-C` where); nothing is rolled back | #252 AC2 |
| MAIL-07 | the send happens only after the transaction commits: a rolled-back approve sends nothing | no email | #252 |
| MAIL-08 | the templates in AR and EN, with every variable filled in (no `{{…}}` left) and the sender `جزلة <no-reply@jazla-sa.com>` | snapshot of each of the 6 renders | playbook §2.10 |
| MAIL-09 | the `log` provider (staging and prod until Resend) | the mail is logged; no error, the review succeeds | §3 |
| MAIL-10 | the approval SMS with `SMS_PROVIDERS=log` | logged; OTP sign-in still goes through Twilio Verify | §3 |

## Flag off (FLG)

| ID | Step | Expected | Covers |
|---|---|---|---|
| FLG-01 | `visits` off: every visit, slot and animal route (public, customer, vendor, admin visits) | 404 `FEATURE_DISABLED`, `details.feature` `visits` | DoD 3 |
| FLG-02 | off: no `visit.booked`/`visit.cancelled` events, no reminders, no deposit-expiry pushes | none sent; the jobs claim nothing | DoD 3 |
| FLG-03 | off with existing bookings and animals; then back on | the data is kept and shows again | |
| FLG-04 | off: an order with `source` `animal` that already exists | still readable through the normal order routes | |
| FLG-05 | `GET /v1/public/settings/client` | `features.visits` false/true | |
| FLG-06 | off: the vendor application emails (#252) | not gated by `visits`; they still send (`TBD-C`: confirm in the contract) | |

## Roles and ownership (ROL)

| ID | Case | Expected |
|---|---|---|
| ROL-01 | a customer token on vendor and admin visit routes; a vendor token on customer routes | 403 `FORBIDDEN` |
| ROL-02 | another customer's booking or animal | 404 |
| ROL-03 | another vendor's booking, slots or animal | 404 |
| ROL-04 | a vendor without `visitsEnabled` calls the vendor visit routes | 403/404 `TBD-C` |
| ROL-05 | the deactivated customer C3; deactivated vendor staff (`organisation-status.guard.ts`) | 403 `ACCOUNT_DISABLED` |
| ROL-06 | no token on customer, vendor or admin routes | 401 `UNAUTHORIZED` |
| ROL-07 | only the admin sets `visitsEnabled` | vendor: 403 or ignored (`TBD-C`); unchanged |

## Store compat (CMP)

| ID | Case | Expected |
|---|---|---|
| CMP-01 | 1.0, 1.1.0 and 1.2.0 against the new API (static spec diff of the operations each app uses) | no removed or renamed field, no new required field |
| CMP-02 | an order with `source` `animal` in the order list and detail of 1.0, 1.1 and 1.2 | no parse error. Check how each build parses `source` (an unknown value must fall back, or the field isn't read); if not safe, the contract hides it from 1.x (`TBD-C`) |
| CMP-03 | new notification kinds (visit reminder, deposit expiry, vendor cancel) on 1.x | ignored without a crash (as O-7 / #941) |
| CMP-04 | `features.visits` in the settings response | 1.x ignores the unknown key |

## Dashboard (DSH, #168, staging)

| ID | Step | Expected | Covers |
|---|---|---|---|
| DSH-01 | `/vendor/visits` calendar: bookings per day and slot, with visitor counts | matches the API; Riyadh time «10:00 ص» | #168 A |
| DSH-02 | overrides: add a slot, close a day | as VSL-03/04 | #168 A |
| DSH-03 | booking detail: check-in, no-show, vendor cancel (with the confirm dialog) | as VVN rows; the screen re-reads | #168 A |
| DSH-04 | register an animal (product/size, tag, photo, agreed price, deposit ≤ agreed) | as ANM-01/03; it shows in the app at once | **#168 AC1** |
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
| MOB-02 | cancel outside and inside 24 h | the texts tell the customer about the refund or no refund before confirming (`TBD-C` texts) | VCN-01/02 |
| MOB-03 | a free visit (fee 0): no payment step | as VBK-04 | §3 |
| MOB-04 | the reminder push opens the booking | as RTM-06 | #169 |
| MOB-05 | link to an occasion from the animal detail | only the customer's open occasions at the same vendor are offered | OCC-01…04 |
| MOB-06 | a deposit expiring: countdown or deadline shown; after the job, «ملغي» with the reason | ANM-07 | |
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
| link to an occasion: same customer, same vendor, open | OCC-01…05 |
| commission on fee and deposit, counted once | FIN-01…07 |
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
| 5 | money, refunds, idempotent webhooks, order total | VBK-03, VCN-01…08, ANM-05…11, SCH-01…11, FIN-01…08 |
| 6 | capacity and concurrency | VBK-07, VBK-10, ANM-06, SCH-07 |
| 7 | realtime and jobs | RTM-01…05, ANM-07, ANM-08 |
| 8 | AR/EN, plurals, Riyadh time, RTL | VBK-13, DSH-08, MOB-08 |
| 9 | generated client, client states, re-read, Figma | DSH-03, DSH-08, MOB-08 |
| 10 | maps «الاتجاهات», no new key | MOB-01 |
| 11 | store compat | CMP-01…04 |
| 12 | docs in the same PR | not a test row (PR review) |
| 13 | tests, `follow()` | every row; DSH-10 |

## Open until the contracts merge (`TBD-C`)

- **Paths and codes:** the exact paths, the 409 codes and their `details`, and the booking status while the fee is unpaid.
- **Slots and seats:** the shape of `capacityGroups` and the seat-hold rule.
- **Booking:** the pre-payment state, the `SLOT_FULL` HTTP status, and whether a vendor sending `visitsEnabled` gets 403 or is ignored.
- **Time rules:** the 24 h boundary (inclusive or exclusive), the check-in and no-show windows, and whether `completed` is set by the vendor or a job.
- **The animal:** the `linked_occasion` representation, the photo purpose and its size limit, and the deposit-expiry rule after a settings change.
- **Ledger:** the entry types, when the fee entry is written (deferred or reversed on credit), the commission split for a credited fee, and the occasion quote with a linked animal.
- **Compat:** how 1.x parses order `source`.
- **Mail:** the push and email texts, the language rule for email, and the mail retry policy.
- **Flag:** whether #252 is outside the `visits` flag.
