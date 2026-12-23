# Special services test plan (SVC-QA-1, part of #136)

The journeys for v1.1 Part 3 are occasions (#119 #121–#124), cooking and kitchens (#125–#129) and Eid al-Adha (#130–#133). Each row gives the expected money **in halalas** (integers, VAT included) and the expected status. Each row will be one automated test, named by its id, or a UI check on staging where the row says so. The working rules and the Definition of Done are in `docs/delivery/v11-part3-playbook.md`.

## How to read this plan

- **Contracts pending.** The contracts in `docs/contracts/v11-part3/` (`occasions.md`, `kitchens.md`, `adha.md`) are not merged yet. A value written `TBD-C(<epic>: …)` waits on one of them, and the value in brackets marked `ASSUMPTION:` is the one used for now. When a contract merges, JAZ-OPS swaps in its numbers and keeps the rows.
- **Fixed by the manager (2026-12-23):**
  - **Occasions:** the quote is `{carcassUnitHalalas, servicesHalalas, deliveryHalalas}`, and the total includes VAT.
  - **Cooking:** a job starts as `unassigned`.
  - **Adha:** capacity is per slot and per vendor.
- **Money rules from the current code** (`services/api/src`):
  - VAT inside a total is the total × 15/115, rounded half up: `common/money/vat.constants.ts`, `common/money/money.ts:95-111`.
  - Percent splits use `Money.splitByBasisPoints`, rounded half up, and the parts always add back to the whole (`common/money/money.ts:158-204`).
  - Every worked example below was re-checked with that integer formula.
- **No new `OrderStatus` values.** Occasion requests and cooking jobs have their own status fields. The order moves through the normal states.
- **Frozen time** works as in `docs/qa/scheduling-test-plan.md`. All times are in Riyadh time.

## Occasions (OCC)

Occasion journeys from request to fulfilment: estimate, quote, deposit (عربون), balance (باقي), and cancellation at every stage. Proves #121 OCC-API-1, #122 OCC-API-2, #123 OCC-DSH-1, #124 OCC-MOB-1 and the occasion journey of #136 SVC-QA-1 (epic #119, SVC epic #134). Each row is one test in `services/api/test/journeys/occasions.e2e-spec.ts`, named by its id. Dashboard and mobile rows (OCC-8x) are UI checks on staging.

The contract `docs/contracts/v11-part3/occasions.md` is not merged yet. A value written `TBD-C(occ: …)` waits on it, and the value in brackets marked `ASSUMPTION:` is the one used here. Swap it in when the contract lands and keep the rows. Endpoint paths come from #121/#122. A path the issues do not name is written `TBD path`.

### How the cases run

- **Frozen time.** Same `FixedClock` on `CLOCK` as `docs/qa/scheduling-test-plan.md`. D0 is **2027-03-10** (Wednesday), Riyadh time (UTC+3). The default clock is D0 09:00 and the event date is **D+5**. Nothing sleeps. Jobs (quote expiry, the payment timeout, balance-due reminders) are run by calling their use case at the frozen time.
- **Money facts from the current code** (binding until the contract says otherwise):
  - Every price and amount is in halalas with VAT included: `common/money/vat.constants.ts:2-7`, `catalog/domain/price-line.ts:9-10`, `prisma/models/orders.prisma` ("Money in halalas, VAT included").
  - VAT inside a total = round half up of `total × 15 / 115`: `orders/domain/price-order.ts:42-45`, `cart/domain/price-cart.ts:17`. It uses integer arithmetic, `floor((2·h·15 + 115) / 230)`: `common/money/money.ts:95-111`.
  - A percent split uses `Money.splitByBasisPoints`, half up, and the parts always add back to the whole: `common/money/money.ts:158-204`. The deposit is assumed to be `split([depositBps, 10000 − depositBps])`.
  - Points earned = floor(items after discounts × `pointsPerRiyal` / 100), with no delivery: `loyalty/domain/points-for-amount.ts:3-5` and `loyalty/application/apply-order-points.use-case.ts:34-36`. Default 1 point a riyal: `loyalty/domain/default-loyalty-settings.constants.ts:5`.
- **Quote structure (manager's decision, fixed):** `{carcassUnitHalalas, servicesHalalas, deliveryHalalas}`, total VAT-inclusive. The total formula `quotedHalalas = carcassUnitHalalas × carcassCount + servicesHalalas + deliveryHalalas` is `ASSUMPTION:` (the contract must state it). `vatHalalas` is computed from that total with the rounding above.
- **Baseline settings** (written before each case and restored after the suite):

  | Setting | Value |
  |---|---|
  | flags | `occasions` on, `kitchens` on (for cook lines), `loyalty` on, `wallet` on, `cancellation` on |
  | occasion cut-off | 16:00 + 2 days (as in TYP-05/06) |
  | `occasions.carcassesPerDay` | `TBD-C(occ: default)` (ASSUMPTION: 10) |
  | `occasions.depositPct` | `TBD-C(occ: deposit %)` (ASSUMPTION: 30%, i.e. 3000 bps) |
  | `occasions.reviewThreshold` | `TBD-C(occ: threshold shape)` (ASSUMPTION: more than 5 carcasses or more than 1,000,000 halalas → `needs_quote`) |
  | `occasions.quoteValidityHours` | `TBD-C(occ: default)` (ASSUMPTION: 48) |
  | `occasions.balanceDueDaysBefore` | `TBD-C(occ: default)` (ASSUMPTION: 1 → `balanceDueAt` = D+4 00:00 Riyadh) |
  | COD | on, no cap, `allowedOrderTypes` without `occasion` (rows OCC-35/36 add it) |
  | loyalty | 1 point a riyal, 1 halala a point |
  | catalog | vendor V1 sells product "نعيمي" with size price 150,000 and cutting "تقطيع ثلاجة" +2,500. Vendor V2 is a second store. Kitchen K1 has a dish with an extra of `TBD-C(kit: dish extra)` (ASSUMPTION: 25,000 per carcass) |
  | actors | customer A, customer B, vendor V1 staff, vendor V2 staff, admin, customer D (deactivated after setup) |
  | payment provider | `fake`, method `mada` |

### Worked money examples (halalas)

| Ex | Request | carcassUnitHalalas | carcass count | servicesHalalas | deliveryHalalas | quotedHalalas | vatHalalas | deposit (30%) | balance | deposit VAT / balance VAT | points on delivery |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A (small, auto-quoted) | 2 × نعيمي, cutting, delivery | 150,000 | 2 | 5,000 (2 × 2,500 cutting) | 2,500 | **307,500** | **40,109** | **92,250** | **215,250** | 12,033 / 28,076 (sum 40,109) | 3,050 |
| B (large, admin quote) | 10 × نعيمي, special notes | 118,000 | 10 | 49,567 | 5,000 | **1,234,567** | **161,030** | **370,370** | **864,197** | 48,309 / 112,721 (sum 161,030) | 12,295 |
| C (with cooking) | 1 × نعيمي, cutting, K1 dish | 150,000 | 1 | 27,500 (2,500 cutting + 25,000 cook, ASSUMPTION) | 2,500 | **180,000** | **23,478** | **54,000** | **126,000** | 7,043 / 16,435 (sum 23,478) | 1,775 |

Example B's deposit is 1,234,567 × 3000 / 10000 = 370,370.1, which rounds half up to 370,370. The balance is the rest (864,197), so deposit + balance = 1,234,567 exactly. Example A's VAT is 307,500 × 15 / 115 = 40,108.69, which rounds to 40,109. The per-payment VAT figures are shown only for the open question below. The order's VAT is computed once, on the total.

### Cases: happy paths and the request/order status at each step

The status column reads `request: <OccasionRequest.status>` / `order: <Order.status>`. "no order" means no `Order` row exists yet. Under §3, an order is created only when the deposit is captured, and it uses existing `OrderStatus` values only.

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-01 | estimate | Ex A lines, event D+5 | `POST /v1/customer/occasions/estimate` | `estimateHalalas` 307,500; breakdown 150,000 × 2 / 5,000 / 2,500; `vatHalalas` 40,109; `depositHalalas` 92,250 | nothing stored | #121 FR-OCC-02; DoD "no hard-coded fields" |
| OCC-02 | estimate = cart price | Ex A lines also put in a normal cart | estimate vs `GET /customer/cart` | the estimate's item part (305,000) equals the cart subtotal; VAT uses the same rule | — | §3 "pricing via `PricingService.priceLine`" |
| OCC-03 | lead time | D0 16:01 | estimate/submit with event D+2 | 409 `DAY_NOT_AVAILABLE` `PAST_CUTOFF` (code `TBD-C`); D+3 accepted | no request | #121 lead time; #124 "earlier dates disabled" |
| OCC-04 | submit, small | Ex A | `POST /v1/customer/occasions` | `quotedHalalas` 307,500 = estimate; quote fields as in Ex A | request: `quoted`; no order | #121 AC 1 (auto-quote) |
| OCC-05 | accept | after OCC-04 | `POST …/:id/accept-quote` | unchanged 307,500 | request: `accepted`; no order | #121 AC 1 |
| OCC-06 | deposit start | after OCC-05 | `POST …/:id/pay {part: deposit, method: mada}` | one `Payment` of 92,250, `initiated`, targeting the request (`TBD-C(occ: payment target)` ASSUMPTION: `occasionRequestId` under `payments_one_target_check`) | request: `accepted`; no order | #122 |
| OCC-07 | deposit captured | webhook `captured` for OCC-06 | fake provider webhook | payment `captured` 92,250; 1 ledger `capture` 92,250; order `totalHalalas` 307,500, `vatHalalas` 40,109, `orderType` `occasion` | request: `deposit_paid`; order: `TBD-C(occ: order status on deposit)` (ASSUMPTION: `confirmed`); 2 carcasses reserved on D+5 | #121 AC 1 ("order created with the right totals and capacity reserved") |
| OCC-08 | balance | after OCC-07 | `pay {part: balance}` + webhook | 2nd payment 215,250 captured; 2 ledger captures adding to 307,500 = `quotedHalalas` = order total | request: `scheduled` (ASSUMPTION; `TBD-C(occ: status after balance)`); order: `confirmed` | #122 AC "deposit + balance = quoted total" |
| OCC-09 | full payment | Ex A accepted | `pay {part: full}` + webhook | 1 payment 307,500; 1 ledger capture | request: `scheduled` (ASSUMPTION); order: `confirmed` | #122 "or all at once" |
| OCC-10 | fulfilment | after OCC-08 | V1: confirmed → preparing → ready → picked_up → out_for_delivery → delivered | money unchanged; points +3,050 once (`earn:<orderId>`) | request: `fulfilled`; order: `delivered` | FR-OCC-05 normal order states |
| OCC-11 | pickup | Ex A with pickup (deliveryHalalas 0 → total 305,000, VAT 39,783, deposit 91,500, balance 213,500) | as OCC-07/08, then ready → collected | 305,000 captured over 2 payments | request: `fulfilled`; order: `collected` | pickup path |
| OCC-12 | large → quote | Ex B | submit | estimate shown; `quotedHalalas` null | request: `needs_quote`; no order | #121 AC 2 |
| OCC-13 | admin quote | after OCC-12 | `POST /v1/admin/occasions/:id/quote {carcassUnitHalalas: 118000, servicesHalalas: 49567, deliveryHalalas: 5000, note}` | `quotedHalalas` 1,234,567, `vatHalalas` 161,030, deposit 370,370 | request: `quoted`; customer gets 1 notification | #121 AC 2; #123 AC |
| OCC-14 | large accept + pay | after OCC-13 | accept, deposit, balance | 370,370 + 864,197 = 1,234,567 = order total | request `scheduled` (ASSUMPTION); order `confirmed` | #121 AC 2; #122 AC |
| OCC-15 | quote expiry | OCC-04 at D0 09:00 | clock D0+48h 00:01; run the expiry job; then accept | 0 | request: `expired`; accept → 409 (`TBD-C(occ: error code)`, ASSUMPTION `QUOTE_EXPIRED`) | #121 AC 3 |
| OCC-16 | quote expiry boundary | as OCC-15 | accept at exactly +48h 00:00 | accepted (same rule as CUT-02, ASSUMPTION) | request: `accepted` | #121 AC 3 edge |
| OCC-17 | cook line | Ex C | submit → accept → deposit → balance | 54,000 + 126,000 = 180,000; VAT 23,478 | order line carries `cookDishId`; cooking job created (KIT-API-2) | #121 `cookDishId`; §3 pricing |
| OCC-18 | capacity | `carcassesPerDay` 10; 9 carcasses already reserved on D+5 | deposit for Ex A (2 carcasses) | no capture is accepted, or a captured deposit is refunded whole (`TBD-C(occ: full at deposit)`) | 409 `DAY_FULL`; request stays `accepted` | #121 capacity "reserve on deposit"; DoD "can't be oversold" |
| OCC-19 | capacity race | 8 reserved; customers A and B each pay a 2-carcass deposit in parallel | two parallel webhooks | exactly one order; the other payment is refunded whole by the late-capture path (`Refund` row, ledger capture + refund) | one `deposit_paid`, one `accepted` (or `TBD-C`) | DoD "two parallel e2e requests" |

### Cases: cancellation at every stage

Refunds go through the existing path: `POST /v1/customer/orders/:id/cancel` and `POST /v1/admin/orders/:id/cancel` (`refunds/api/controllers/*.controller.ts`) once an order exists. Before that they go through `POST /v1/customer/occasions/:id/cancel`. One cancel call must refund **both** payments: one `OrderRefund` per payment back to its card, each with its own ledger `refund` entry (`PaymentLedgerEntry` is per payment, `prisma/models/payments.prisma`).

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-20 | before quote (customer) | OCC-12 (`needs_quote`) | `POST …/occasions/:id/cancel` | 0 paid, 0 refunded | request: `cancelled`; no order | #121 "free before deposit" |
| OCC-21 | after quote, not accepted | OCC-04 | customer cancel | 0 / 0 | request: `cancelled`; accept afterwards → 409 | #121 |
| OCC-22 | after accept, deposit initiated not captured | OCC-06 | customer cancel; then a late webhook `captured` | cancel 0; the late capture 92,250 is refunded whole (`Refund` + ledger refund 92,250) | request: `cancelled`; no order | late-capture path |
| OCC-23 | after deposit (customer) | OCC-07, order `confirmed` | `GET /customer/orders/:id/cancellation-quote`, then cancel | quote refundable 92,250; refund `TBD-C(occ: deposit refund % before slaughter)` (ASSUMPTION: 100% = 92,250 to card, per #121 "before slaughter: full"); ledger: capture 92,250, refund 92,250; net 0 | request: `cancelled`; order: `cancelled`; 2 carcasses released | #121 How; §3 refund path |
| OCC-24 | after deposit, forfeit variant | as OCC-23 with `TBD-C(occ: deposit forfeit)` ASSUMPTION alternative 0% | cancel | refund 0; `refundPendingHalalas` 0 | as OCC-23 | runs only if the contract keeps a forfeit |
| OCC-25 | after balance (customer) | OCC-08 | cancellation-quote, then cancel `{refundTo: card}` | refundable 307,500; refunds 92,250 → deposit payment and 215,250 → balance payment; 2 ledger refunds adding to 307,500; order net 0 | request: `cancelled`; order: `cancelled`; capacity released | **#122 AC** "a refund covers both payments" |
| OCC-26 | after balance, to wallet | OCC-08 | cancel `{refundTo: wallet}` | wallet +307,500 in one `order_refund` movement; 0 card refunds | as OCC-25 | refund destination |
| OCC-27 | after full payment | OCC-09 | customer cancel | 1 card refund 307,500 | request/order `cancelled` | full-pay path |
| OCC-28 | after preparing (customer) | OCC-08, V1 moved to `preparing` | customer cancel | 0 refunded | 409 `CANCEL_NOT_ALLOWED`; request `scheduled`, order `preparing` | `order-state-machine.ts:79-92` |
| OCC-29 | after preparing (admin, full) | as OCC-28 | admin cancel, no `amount` | 307,500 over both payments (92,250 + 215,250); capacity **not** released | request: `cancelled`; order: `cancelled` | admin cancel; §3 one refund |
| OCC-30 | after dispatch (admin, partial) | order `out_for_delivery` | admin cancel `{amount: 153750}` (50%, `TBD-C(occ: refund % after slaughter)`) | 153,750: card first, the balance payment first (ASSUMPTION, `TBD-C(occ: which payment is refunded first)`); refundable left 153,750 | request: `cancelled`; order: `cancelled` | partial refund across two payments |
| OCC-31 | admin over-refund | as OCC-30 | admin cancel `{amount: 307501}` | 0 | 4xx `REFUND_EXCEEDS_PAID`; nothing moves | refund cap |
| OCC-32 | admin cancel before deposit | OCC-13 (`quoted`) | admin cancel of the request (`TBD path`) | 0 | request: `cancelled`; customer notified | admin cancel |
| OCC-33 | after delivery | OCC-10 | customer cancel; admin cancel | 0 | 409 for both (no `delivered → cancelled` row) | state machine |
| OCC-34 | cancel → points | OCC-10 delivered, then admin refund of a return (`refund` path) | — | +3,050 earned, then reversal −3,050 once (`reversal:earn:<orderId>`) | order: `returned` | loyalty reversal |

### Cases: balance options, unpaid balance, timeout

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-35 | balance by COD, allowed | COD `allowedOrderTypes` += `occasion`; OCC-07 | choose COD for the balance (`TBD path`); deliver; courier collects | cash 215,250 collected; deposit 92,250 card; total 307,500 | order `delivered`; request `fulfilled` | #122 "COD for the balance only" |
| OCC-36 | balance by COD, not allowed | baseline COD | choose COD for the balance | 0 | 4xx (`TBD-C(occ: error code)`); request `deposit_paid` | #122 `ops.cod` |
| OCC-37 | COD deposit refused | COD allows occasion | `pay {part: deposit, method: cod}` | 0 | 4xx; only the balance may be COD | #122 |
| OCC-38 | balance unpaid at due date | OCC-07; clock D+4 00:01 | run the balance-due job; V1 tries `confirmed → preparing` | 0 | admin alert (1 notification); move refused (`TBD-C(occ: hold error code)`); order stays `confirmed` | #122 "held from preparing" |
| OCC-39 | balance-due boundary | clock D+3 23:59 | job | no alert | — | due-date edge |
| OCC-40 | payment timeout never cancels | OCC-07; balance payment `initiated` and abandoned | clock +16 min (window 15 min, `orders/domain/payment-window.constants.ts:2`); run the order-expiry job | deposit 92,250 still captured; no refund | order **not** `cancelled` (stays `confirmed`); `expiresAt` null; request `deposit_paid` | §3 "timeout job never cancels an occasion order"; `prisma-order.repository.ts:224` selects `pending_payment` with `expires_at < now` |
| OCC-41 | timeout on the deposit session | OCC-06 abandoned | +16 min; expiry job | payment `cancelled`/`failed`; 0 captured | request `accepted` (can pay again); no order | no order before capture |
| OCC-42 | reminders | OCC-08 | clock D+2 09:00 and D+4 09:00; reminder job | — | 1 push + 1 SMS (`log`) each, AR/EN text from the contract; none for a `cancelled` request | #121 reminder jobs |

### Cases: idempotency and concurrency

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-50 | double pay, same key | OCC-05 | `pay {deposit}` twice with the same `Idempotency-Key` | 1 payment 92,250; the same response twice | request `accepted` | DoD idempotent |
| OCC-51 | same key, other body | OCC-05 | `pay {deposit}` then `pay {full}` with the same key | 1 payment | 2nd: 4xx `IDEMPOTENCY_KEY_REUSED` | DoD |
| OCC-52 | double pay, two keys | OCC-07 (deposit captured) | `pay {deposit}` again | 0 new | 409 (`TBD-C`); 1 deposit payment only | DoD double-pay |
| OCC-53 | webhook replay | OCC-07 | replay the same capture webhook (same `eventId`) | still 1 ledger capture 92,250; 1 order | unchanged | `payment_events_provider_event_id_key` |
| OCC-54 | balance overpay | OCC-08 | `pay {balance}` again | 0 | 409; ledger captures still 307,500 | deposit + balance = total |
| OCC-55 | double cancel | OCC-25 | same cancel request twice (same key), then with a new key | refunds stay 307,500 total | 1st result replayed; new key → 409 | DoD |
| OCC-56 | cancel vs balance webhook race | OCC-07 with the balance `initiated` | customer cancel and the balance capture in parallel | at the end: captured − refunded = 0 (late capture refunded whole) | order `cancelled` | lock order then payment |
| OCC-57 | admin money timeline | after OCC-25 | `GET /v1/admin/orders/:id` timeline + occasion detail (`GET /v1/admin/occasions/:id`) | exactly 2 captures (92,250, 215,250) and 2 refunds, each **once**; the sums equal the ledger and `order_refunds` | — | §3 M-1 lesson; DoD money reconciled |
| OCC-58 | finance reports | after OCC-25 | VAT report for D0 | output VAT 40,109; refunded VAT = round(92,250·15/115) + round(215,250·15/115) = 12,033 + 28,076 = 40,109; net 0 | — | `finance/domain/ports/finance-reports.port.ts:14` |

### Cases: roles, flag, 1.0 compat

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-60 | other customer | A's request after OCC-07 | B: GET detail, accept, pay, cancel (request and order) | 0 | 404 `NOT_FOUND` on each | DoD roles |
| OCC-61 | customer on admin routes | — | A: `GET /v1/admin/occasions`, `POST …/quote` | — | 403 | DoD roles |
| OCC-62 | vendor | V1 is the order's store | V1: admin occasion routes → 403; V1 sees the order (`orderType occasion`) and moves it through normal states | — | 403 / 200 | DoD roles |
| OCC-63 | other vendor | V2 | V2: GET/transition V1's occasion order | — | 404 | DoD roles |
| OCC-64 | deactivated | D has a `quoted` request; D deactivated | D: any occasion route | 0 | 401 (session revoked, same as existing deactivated tests) | DoD roles |
| OCC-65 | flag off, customer | `occasions` off | estimate, submit, list, detail, accept, pay, cancel | 0 | 409/403 `FEATURE_DISABLED` (HTTP `TBD-C`) on every route | §2.4, DoD flag off |
| OCC-66 | flag off, admin + settings | `occasions` off | admin queue/quote; `GET` client settings | — | `FEATURE_DISABLED`; `occasions` false in the flags DTO; occasion products hidden from the catalog | §2.4 |
| OCC-67 | flag off, existing order | OCC-08 done, then flag off | customer `GET /customer/orders/:id`; customer/admin cancel | refund still works through the orders path (ASSUMPTION; `TBD-C(occ: flag off and live orders)`) | order readable | no stranded money |
| OCC-68 | 1.0 compat, order parse | OCC-08 | `GET /v1/customer/orders` and detail through the 1.0 response schema (Part 1 contract test) | totals as Ex A | `status` is an existing `OrderStatus`; `orderType` `occasion` already exists; new fields additive only | §3 no new OrderStatus; DoD 1.0 compat |
| OCC-69 | 1.0 compat, flags off | all three flags off | every endpoint 1.0 calls (`part-1-contract.e2e-spec.ts`) | — | byte-identical to develop before Part 3 | §2.6 |
| OCC-70 | action = GET | after each POST in OCC-04…OCC-25 | compare the POST body with the next GET (customer and admin) | equal | equal | DoD K-1/K-2 |

### UI checks (staging)

| Id | Stage | Setup | Action | Expected money (halalas → shown as SAR) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-80 | dashboard queue | OCC-12, OCC-04 | `/admin/occasions` | Ex B shows the estimate; "needs quote" first | AR/EN status labels from the contract | #123 |
| OCC-81 | dashboard quote | OCC-12 | quote editor with the 3 fields → send | total 12,345.67 SAR, VAT 1,610.30, deposit 3,703.70 (all from the API, not computed in the browser) | `quoted`; notification sent | #123 AC; §3 "clients compute nothing" |
| OCC-82 | dashboard payment status | OCC-07, OCC-08, OCC-25 | detail | deposit/balance paid/refunded; link to the order | — | #123 |
| OCC-83 | mobile wizard | D0 16:01 | date picker | D+2 disabled, D+3 enabled | — | #124 AC 1 |
| OCC-84 | mobile full flow | staging | wizard → submit Ex B → admin quote → accept → deposit → balance → tracking | 3,703.70 + 8,641.97 = 12,345.67 SAR | statuses as OCC-12…14 | #124 AC 2 |
| OCC-85 | clients, flag off | `occasions` off | home, Services tab, dashboard nav | — | no entry point, count or badge | DoD L-7 |

### Risks the current code already shows (each needs a test above to fail first)

1. `refunds/application/read-refundable.use-case.ts:33` reads only `payments.latest(order.id)`, and `refunds/domain/refundable-of.ts:14,19` takes **one** payment. Unchanged, OCC-25 would refund only the balance (215,250) and lose the 92,250 deposit. Two payments per order need a change here.
2. `orders/domain/order-paid-parts.ts:28-39` treats the whole non-wallet rest as card-paid once the order leaves `pending_payment`. After only the deposit (OCC-07) it would report 307,500 paid instead of 92,250, so the timeline and money totals break (OCC-57).
3. `prisma/models/payments.prisma` `Payment` has no purpose field and a one-target check (`orderId` xor `charityContributionId`). The deposit is captured before the order exists, so there must be a new target. The `occasion_deposit`/`occasion_balance` "purposes" in #122 do not exist in code.
4. `orders/domain/initial-status-for.ts:9-11` puts an online order in `pending_payment` with `expiresAt` +15 min (`create-order.use-case.ts:59-62`). If the occasion order is created that way, the expiry job cancels it (OCC-40).
5. `orders/domain/price-order.ts:20-35` builds the total from lines and a delivery fee. The contract must say how an admin quote that differs from the priced lines (Ex B) lands on `subtotalHalalas`/`deliveryFeeHalalas` so that `totalHalalas` = `quotedHalalas`.
6. `settings/feature-flags.constants.ts:7-19` has no `occasions`/`kitchens`/`adha` yet (the day-1 flags PR).

### Open questions for the contract

1. The total formula: is it `carcassUnitHalalas × count + servicesHalalas + deliveryHalalas`? Does `servicesHalalas` include cooking extras? Is there one `carcassUnitHalalas` per request or one per line (mixed sizes)?
2. Deposit %: default, range, rounding (is it `splitByBasisPoints` half up, with the balance as the rest?), and is it snapshotted at submit or at accept?
3. The payment target: is it `occasionRequestId` on `Payment`, and does the balance payment point at the request or at the order?
4. The order status when it is created on deposit (`confirmed` or `new`?), and its `paymentMethod` when deposit and balance use different methods (card + COD).
5. The request status after the balance or a full payment (`scheduled`?), and when it becomes `fulfilled` (on `delivered`/`collected`?).
6. The refund % per stage: before the deposit 0 paid; after the deposit before slaughter (issue: full); is there a deposit forfeit; after `preparing` (admin only, amount free?); after dispatch.
7. With a partial refund over two payments, which payment is refunded first? Is it one `OrderRefund` per payment (current model) or one row covering both?
8. Is VAT shown per payment (receipts)? Per-payment VAT rounding can differ from the order VAT by 1 halala. Which one is reported?
9. Can wallet and loyalty points pay a deposit or a balance? If so, how do `walletHalalas`/`pointsDiscountHalalas` split between the two parts? Do points earn on the quoted items, excluding `deliveryHalalas`?
10. Is capacity reserved on deposit capture or on the pay call? What happens to a captured deposit when the day is full (refund whole vs refuse before the provider)?
11. Error codes and HTTP statuses: expired quote, balance not due/already paid, COD not allowed for the balance, held from `preparing`, a second deposit.
12. The quote-expiry boundary (`>` vs `>=`) and the balance-due time of day (Riyadh 00:00?).
13. With the flag off, what happens to live occasion orders: do cancel/refund through the orders routes keep working?
14. Does the admin occasion detail repeat payment lines that the order timeline already shows (M-1: each line once, but on which screen)?
15. Is there an admin cancel endpoint for a request with no order yet (path)?

## Cooking and kitchens (KIT)

Cooking through contracted kitchens: the cook option priced on the order line (#126), automatic assignment and kitchen capacity (#127), the cooking job's own status machine with "ready means a shipment from the kitchen" (#127), the kitchen board and admin screens (#128), the mobile flow (#129), and the end-to-end journey (#136, `services/api/test/journeys/`). Binding decisions: playbook §3. Contract `docs/contracts/v11-part3/kitchens.md` is not merged yet. Every value that depends on it is written `TBD-C(kit: ...)` with the value these tests assume until then (`ASSUMPTION:`).

### How the cases run

- **Frozen time**, as in SCH-QA-1: the shared `CLOCK` is a `FixedClock` per case. D0 = **2027-03-10** (Wednesday), Riyadh (UTC+3). Default clock D0 09:00.
- **Money arithmetic, today's code (it does not change in Part 3, except for the cook extra):**
  - Prices include VAT. VAT = round half up of `total × 15 / 115` (`common/money/vat.constants.ts:7`, `common/money/money.ts:95-112`, applied in `cart/domain/price-cart.ts:77-80` and `orders/domain/price-order.ts:42-45`).
  - 15/115 reduces to 3/23. The denominator is odd, so an exact half never happens and "half up" never decides a case. The VAT is the nearest halala.
  - Unit = size + cutting extra + packaging extra (`catalog/domain/price-line.ts:80-101`). Line = unit × quantity (`:104`). Subtotal = Σ unit × qty. Total = subtotal − coupon − points + delivery fee (`price-order.ts:35`). VAT is reported, never added.
  - **Cook extra:** `TBD-C(kit: cook extra adds to the unit or to the line)`. ASSUMPTION: it is a unit component (breakdown kind `cook`), so it is multiplied by quantity.
  - COD to collect on a shipment = order total − wallet part held (`delivery/application/ensure-order-shipment.use-case.ts:61-64`).
  - Customer cancellation fee = 0 (`refunds/application/quote-order-cancellation.use-case.ts:34`). A refund is everything still refundable, or an admin's `amount` (`refunds/application/cancel-order.use-case.ts:19-26`, `refunds/domain/refundable-of.ts`). With `refundTo: card`, the card takes as much as it can and the rest goes to the wallet (`refunds/domain/split-refund.ts`).
- **Baseline settings** (written to the operations settings row before each case, restored at the end):

  | Setting | Value |
  |---|---|
  | flags | `kitchens` on (all other flags as staging) |
  | cut-off cooked | 14:00 + 0 days (the migration's default is 18:00 + 1, `prisma/migrations/20261126100000_operations_settings/migration.sql:69`, so the suite writes it) |
  | delivery fee | 2,500 (the migration's default is 0, `:72`, so the suite writes it to make VAT visible) |
  | default capacity | 40 orders a day for vendor J (Jazlah) |
  | COD | on, no cap; `cooked` is in the allowed order types (`:71`) |
  | coupon, points | none, unless a case says so |

- **Fixtures.** Vendor **J** = Jazlah. Vendor **V** = another vendor. Zone **Z1** holds the customer's address A1. Zone **Z2** does not.

  | Kitchen | Zones | Daily capacity | Distance to A1 | Active |
  |---|---|---|---|---|
  | K1 | Z1 | 2 | 3 km | yes |
  | K2 | Z1 | 1 | 8 km | yes |
  | K3 | Z2 | 5 | 2 km | yes |
  | K4 | Z1 | 5 | 1 km | **no** |

  `TBD-C(kit: capacity unit)`. ASSUMPTION: 1 cooking job = 1 unit, whatever the servings.

  | Product | Owner | Price | Cook options |
  |---|---|---|---|
  | P1 Naimi carcass, size S | J | 120,000 | mandi: `TBD-C(kit: extraPriceHalalas)`, ASSUMPTION: **25,000**; dish cost (reports only) ASSUMPTION: 15,000 |
  | P2 cooked dish "mandi, 5 people" | J, `orderType=cooked` | 34,900 | none (it is already cooked) |
  | P3 carcass | V | 90,000 | none: a cook option is for Jazlah carcasses only |

- **Worked money examples** (each one is checked in the cart, order, payment, ledger, refund and admin timeline; DoD M-1):

  | Ex | Cart | Unit | Subtotal | Fee | Total | VAT | Paid |
  |---|---|---|---|---|---|---|---|
  | M-A | P1 + mandi × 1, COD | 120,000 + 25,000 = 145,000 | 145,000 | 2,500 | 147,500 | 2,212,500/115 = 19,239.13 → **19,239** | COD 147,500 at delivery |
  | M-B | P2 × 2, mada | 34,900 | 69,800 | 2,500 | 72,300 | 1,084,500/115 = 9,430.43 → **9,430** | card captured 72,300 |
  | M-C | P1 + mandi × 2, wallet 50,000 + card | 145,000 | 290,000 | 2,500 | 292,500 | 4,387,500/115 = 38,152.17 → **38,152** | wallet 50,000 + card 242,500 |

- **Status mapping.** `TBD-C(kit: job ↔ order status map)`. ASSUMPTION:
  - The order is `confirmed` from placing (COD `new` → `confirmed` as today) through `meat_sent`.
  - Jazlah's `meat_preparing` moves the order to `preparing`.
  - The kitchen's `ready` moves the order to `ready` (actor `kitchen`, which already exists in `OrderActorType`).
  - After that the customer shipment drives the order as today (`delivery/domain/order-status-for-shipment.ts`).
  - No new `OrderStatus` value (playbook §3).

### Cooking job status machine (every transition)

Manager's decision: a job starts at `unassigned`. Each row is a test; the same move by any other actor is a negative test.

| From | Action | To | Who may do it | Side effect |
|---|---|---|---|---|
| — (order confirmed) | create the job | `unassigned` | system | `assignedBy` null, `kitchenId` null |
| `unassigned` | auto-assign | `assigned` | system | `assignedBy=auto`; one unit of the kitchen's day taken |
| `unassigned` | `POST /v1/admin/cooking-jobs/:id/assign {kitchenId}` | `assigned` | admin | `assignedBy=admin`; capacity checked |
| `assigned` | reassign `{kitchenId}` | `assigned` (other kitchen) | admin | old kitchen's unit freed, new one taken. `TBD-C(kit: reassign allowed after received?)`. ASSUMPTION: only while `assigned`/`meat_preparing` |
| `assigned` | meat prepared, `TBD-C(kit: path)`, ASSUMPTION `POST /v1/admin/cooking-jobs/:id/meat-preparing` | `meat_preparing` | admin; Jazlah vendor user `TBD-C(kit)` | order → `preparing` |
| `meat_preparing` | meat sent, ASSUMPTION `…/meat-sent` | `meat_sent` | admin (Jazlah) | internal shipment J → kitchen, no COD, not shown to the customer (#127 How) |
| `meat_sent` | `POST /v1/kitchen/jobs/:id/received` | `received` | the assigned kitchen's user | — |
| `received` | `POST /v1/kitchen/jobs/:id/cooking` | `cooking` | the assigned kitchen's user | — |
| `cooking` | `POST /v1/kitchen/jobs/:id/ready` | `ready` | the assigned kitchen's user | order → `ready`; customer shipment created, pickup = the kitchen |
| `ready` | courier picks up (shipment `picked_up`) | `picked_up` | system (shipment sync) or admin | order → `picked_up` |
| any up to `ready` | order cancelled | `TBD-C(kit: cancelled job status, not in the #127 list)`. ASSUMPTION `cancelled` | system (follows the order) | kitchen unit freed: `TBD-C(kit: until which stage)` |

### Cases: journey (#136, `services/api/test/journeys/cooking.e2e-spec.ts`)

Example M-A, customer at A1, delivery on D0, placed at D0 10:00.

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status (job / order / shipment) | Proves |
|---|---|---|---|---|---|---|
| KIT-J01 | product | baseline | `GET /v1/public/products/P1` | cook option mandi `extraPriceHalalas` 25,000 (ASSUMPTION) | — | #126 cook option, #129 |
| KIT-J02 | cart | — | `POST /v1/customer/cart/items` P1, size S, `cookDishId=mandi`, qty 1 | line unit 145,000, breakdown size 120,000 + cook 25,000; subtotal 145,000, fee 2,500, total 147,500, VAT 19,239 | cart `canCheckout` true | #126 priceLine + `cookDishId` |
| KIT-J03 | days | D0 10:00 | `GET /checkout/days?method=delivery` | — | D0 available (cooked 14:00 + 0) | #127 lead time `ops.cutoffs.cooked` |
| KIT-J04 | place | COD | `POST /v1/customer/orders` | order subtotal 145,000, deliveryFee 2,500, total 147,500, VAT 19,239; item snapshot cook dish name + 25,000 | job `unassigned` → `assigned` K1 (`assignedBy=auto`) / order `confirmed` / no shipment | #127 AC1 auto-assign |
| KIT-J05 | kitchen board | K1 user | `GET /v1/kitchen/jobs?date=D0` | no price and no dish cost in the response. `TBD-C(kit: does the kitchen see the COD amount?)`. ASSUMPTION: no | job listed with dish, servings, `dueAt` (`TBD-C(kit: dueAt rule)`) | #128 FR-KDB-01 |
| KIT-J06 | meat | admin | meat-preparing | unchanged | `meat_preparing` / `preparing` / none | status map |
| KIT-J07 | meat sent | admin | meat-sent | internal shipment COD 0 | `meat_sent` / `preparing` / internal transfer exists; the customer's order GET shows no shipment; the order's status does **not** follow the internal shipment | #127 How |
| KIT-J08 | kitchen | K1 user | received, then cooking | unchanged | `received`, `cooking` / `preparing` / internal transfer done | FR-KDB-02 |
| KIT-J09 | ready | K1 user | `POST /v1/kitchen/jobs/:id/ready` | customer shipment `codAmountHalalas` 147,500 | `ready` / `ready` / **exactly one** active customer shipment `created`, `pickupPoint.kind=kitchen`, `id=K1`, K1's location and phone | #127 AC2 "ready means a shipment from the kitchen" |
| KIT-J10 | listener skip | same order | inspect shipments after J09 | — | no shipment with `pickupPoint.kind=vendor`; the DLV `ready` listener did not create one | playbook §3 Delivery |
| KIT-J11 | courier | K1 user | `…/request-courier` | unchanged | job `ready`; admin room alerted; no second shipment | #127, #128 |
| KIT-J12 | delivery | admin | shipment `assigned` → `picked_up` → `in_transit` → `delivered` | cash collection 147,500; VAT handed over 19,239 | `picked_up` / `picked_up` → `out_for_delivery` → `delivered` / `delivered` | order follows shipment |
| KIT-J13 | reports | admin | finance / kitchen report | dish cost 15,000 recorded for reports only; no kitchen payable and no kitchen ledger line; vendor J's ledger is the same as for a non-cooked order of 147,500 | — | playbook §3 Kitchens |
| KIT-J14 | timeline | admin | order money timeline | each line once: total 147,500, COD 147,500 | — | DoD M-1 |

### Cases: pricing (`cookDishId` on the order line)

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-P01 | unit | — | `priceLine` P1 + mandi, qty 2 | unit 145,000, line 290,000 | no errors | #126 AC pricing unit test |
| KIT-P02 | unit | — | `priceLine` P1 with a dish that is not P1's option | 0 | `TBD-C(kit: error code)`, ASSUMPTION `OPTION_NOT_IN_PRODUCT`, line zeroed | validates option belongs to product |
| KIT-P03 | unit | — | P3 (vendor V) + any `cookDishId` | 0 | same error | Jazlah carcasses only |
| KIT-P04 | unit | — | P1 without `cookDishId` | unit 120,000 | no errors; existing pricing cases unchanged | frozen interface |
| KIT-P05 | cart | J02 done; admin sets mandi extra to 30,000 | `GET /v1/customer/cart` | accepted 145,000; new 150,000 | issue `PRICE_CHANGED`, `canCheckout` false | price re-check |
| KIT-P06 | order | M-A placed; extra changed to 30,000 | `GET` order | still 145,000 / 147,500 / 19,239 | — | snapshot |
| KIT-P07 | M-C | wallet 50,000 + card | place, pay | total 292,500, VAT 38,152, wallet held 50,000, card captured 242,500 | job `assigned` / `confirmed` | wallet interaction |
| KIT-P08 | parity | shared fixture | `docs/frontend/fixtures/pricing-cases.json` + cook cases, run by API, dashboard, mobile | same halalas everywhere | — | #129 AC parity |
| KIT-P09 | order type | P1 + mandi | place | — | `TBD-C(kit: orderType of a carcass line with cook option)`. ASSUMPTION `cooked`; P1 + plain P1 → `mixed` (`orders/domain/order-type-of.ts`) | cut-off / capacity kind |

### Cases: automatic assignment and full capacity

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-A01 | nearest | baseline | place M-B at A1 for D+1 | 72,300 | job `assigned` **K1** (in-zone, has room; K4 is nearer but inactive; K3 is nearer but out of zone) | #127 AC1: zone, capacity, nearest |
| KIT-A02 | next kitchen | K1 has 2 jobs on D+1 | place M-B | 72,300 | job `assigned` **K2** | AC1 "full → next kitchen" |
| KIT-A03 | every kitchen full | K1 2/2, K2 1/1 on D+1 | place | `TBD-C(kit: refuse at checkout or accept)`. ASSUMPTION: accepted, 72,300 captured | job **`unassigned`** / order `confirmed` / none; admin alert (realtime admin room + notification); `/admin/cooking` lists the job in an "unassigned" filter with order, day, dish, servings | AC1 "or admin alert"; manager decision |
| KIT-A04 | other day | as A03 | place for D+2 | — | job `assigned` K1 (capacity is per day) | per-day capacity |
| KIT-A05 | days list | as A03 | `GET /checkout/days` for a cooked cart | — | `TBD-C(kit: D+1 FULL in the days list?)`. ASSUMPTION: D+1 available (the job waits as unassigned) | #127 "capacity counted in the scheduling engine" |
| KIT-A06 | manual rescue | A03 job | admin assign K3 (out of zone) | unchanged | `TBD-C(kit: admin may pick out of zone / over capacity?)`. ASSUMPTION: out of zone allowed, over capacity 409 `KITCHEN_FULL` | manual assign |
| KIT-A07 | manual into full | K1 full | admin assign K1 | — | 409, ASSUMPTION `KITCHEN_FULL`; job stays `unassigned` | capacity not oversold by admin |
| KIT-A08 | parallel | K2 1/1 left only (K1 full), D+1 | two customers place at the same instant (`Promise.all`) | both 72,300 | exactly one job `assigned` K2, the other `unassigned` + one alert; K2 booked = 1, never 2 | DoD "two parallel requests cannot oversell" |
| KIT-A09 | parallel admin | 1 place left in K2 | admin assign two unassigned jobs to K2 at once | — | one 200, one 409; K2 booked = 1 | same, admin path |
| KIT-A10 | freed | A02 then the K1 job's order cancelled while `assigned` | place another | — | goes to K1 (the unit came back) | release |
| KIT-A11 | address no kitchen | address in a zone no kitchen serves | place M-B | 72,300 | job `unassigned` + alert | no kitchen |
| KIT-A12 | cut-off | D0 13:59 / 14:01 | days through HTTP for a cooked cart | — | first available D0 / D+1 | TYP-03/04 via HTTP; `cart/domain/order-types-of.ts:12-13` must stop returning only `ready_meat` |

### Cases: cooking job transitions and who may do them

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-S01 | skip a step | job `meat_sent` at K1 | K1 `cooking` (without `received`) | — | 409 `TBD-C(kit: code)`, ASSUMPTION `COOKING_TRANSITION_NOT_ALLOWED`; unchanged | machine |
| KIT-S02 | backwards | `cooking` | K1 `received` | — | 409; unchanged | machine |
| KIT-S03 | too early | `assigned` | K1 `received` | — | 409 (meat not sent) | machine |
| KIT-S04 | repeat | `ready` | K1 `ready` twice (and in parallel) | one shipment only | second: `TBD-C(kit: 200 no-op or 409)`; one active shipment (DB index `shipments_one_active_order_key`, `prisma/migrations/20261203120000_delivery_shipments_and_cod/migration.sql:120`) | idempotent, DoD |
| KIT-S05 | kitchen does Jazlah's step | `meat_preparing` | K1 user `meat-sent` | — | 403 (kitchen audience on an admin route, `common/guards/authentication.guard.ts:29-33`) | who may |
| KIT-S06 | vendor marks ready | cooking order, `preparing` | vendor J `POST /v1/vendor/orders/:id/mark-ready` | — | `TBD-C(kit: refused or allowed)`. ASSUMPTION 409; if allowed, no vendor-pickup shipment | listener skip |
| KIT-S07 | action = GET | each 200 above | compare the POST body with `GET /v1/kitchen/jobs`, the admin job GET and the customer order GET | — | identical for each audience | DoD K-1/K-2 |
| KIT-S08 | realtime | K1 board open | auto-assign to K1 | — | event in room `kitchen:{K1}` only (`infra/realtime/realtime-rooms.ts:22`); K2 gets none | #127 realtime, #128 sound |

### Cases: cancellation at each cooking stage, with refund

Order capacity comes back only before `preparing`. The customer may cancel only before `preparing`; an admin may cancel until delivery (`orders/domain/order-state-machine.ts:72-92`, `orders/domain/can-cancel-with-refund.ts`).

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-C01 | `unassigned` | M-B, A03 | customer `GET /v1/customer/orders/:id/cancellation-quote`, then `POST /v1/customer/orders/:id/cancel {refundTo: card}` | quote items 69,800, fee 0, refund 72,300, originalAllowed true; card refund 72,300 `pending` → `succeeded` | job `cancelled` (ASSUMPTION) / `cancelled` / none; alert cleared | cancel + refund |
| KIT-C02 | `assigned` | M-C at K1 | customer cancel `{refundTo: card}` | card 242,500 + wallet 50,000 = 292,500 | `cancelled` / `cancelled` / none; K1 unit freed; K1 board loses the job (realtime) | split refund |
| KIT-C03 | `assigned` | M-A COD | customer cancel | refund 0 (nothing paid) | `cancelled` / `cancelled` | COD |
| KIT-C04 | `meat_preparing` | M-B | customer cancel | — | 409 `CANCEL_NOT_ALLOWED`; unchanged | customer limit |
| KIT-C05 | `meat_preparing` | M-B | admin `POST /v1/admin/orders/:id/cancel {refundTo: card}` | card 72,300 | `cancelled` / `cancelled` / none; kitchen unit freed: `TBD-C(kit)`, ASSUMPTION yes | admin cancel |
| KIT-C06 | `meat_sent` | M-B | admin cancel `{refundTo: wallet}` | wallet 72,300 | `cancelled` / `cancelled`; internal transfer cancelled (`TBD-C(kit: or completed, meat stays with the kitchen)`) | internal shipment |
| KIT-C07 | `cooking` | M-B | admin cancel `{refundTo: card, amount: 34,900}` | card 34,900; refundable left 37,400 | `cancelled` / `cancelled`; unit **not** freed (ASSUMPTION) | partial refund, cost already spent |
| KIT-C08 | `cooking` | M-B | admin cancel amount 72,301 | — | 4xx `REFUND_EXCEEDS_PAID`; nothing changes | over-refund guard |
| KIT-C09 | `ready` | M-A COD, customer shipment `created` | admin cancel | refund 0; COD 147,500 never collected | `cancelled` / `cancelled` / shipment `cancelled`, provider cancel after commit (`ensure-order-shipment.use-case.ts:43-52`) | shipment cancel |
| KIT-C10 | `picked_up` | M-B, shipment `picked_up` | admin cancel | card 72,300 | `picked_up` (job is finished) / `cancelled` / `cancelled` | late cancel |
| KIT-C11 | replay | C01 | the same cancel again with the same idempotency key | one refund 72,300, not 144,600 | unchanged | idempotent |
| KIT-C12 | timeline | C02, C07 | admin money timeline | each payment and each refund once; sums agree with the payment ledger | — | DoD M-1 |

### Cases: roles

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-R01 | login | kitchen user of K1 invited by phone | staff OTP, `audience: kitchen` | — | 200; principal `organisationId=K1` (FK to `kitchens`, not `vendors`, `prisma/models/users.prisma` UserAccess); dashboard lands on `/kitchen` | #126 AC2, playbook §3 |
| KIT-R02 | own jobs | K1 and K2 jobs on D0 | K1 `GET /v1/kitchen/jobs?date=D0` | — | only K1's jobs | #128 AC |
| KIT-R03 | other kitchen | K2's job | K1 `GET`/`POST /v1/kitchen/jobs/:id/…` | — | 404 `NOT_FOUND` (as for another vendor's order); unchanged | DoD roles |
| KIT-R04 | vendor | vendor J token | `GET /v1/kitchen/jobs` | — | 403 `FORBIDDEN` (wrong audience) | roles |
| KIT-R05 | customer | customer token | `/v1/kitchen/*`, `/v1/admin/kitchens` | — | 403 | roles |
| KIT-R06 | kitchen on admin | K1 token | `POST /v1/admin/cooking-jobs/:id/assign` | — | 403 | roles |
| KIT-R07 | admin permission | admin without the kitchens permission (`TBD-C(kit: permission key)`) | admin kitchen CRUD / assign | — | 403 `FORBIDDEN` (`common/guards/admin-permission.guard.ts:65`) | staffRoles |
| KIT-R08 | deactivated user | K1 user's access deactivated | new OTP; then a call with the old token | — | OTP refused. The old token keeps working until it expires (`authentication.guard.ts:37-39`). `TBD-C(kit: check per request like VENDOR_SUSPENDED?)`. ASSUMPTION: 403 at once, as the organisation-status guard does for vendors | DoD deactivated |
| KIT-R09 | kitchen deactivated | K1 `isActive=false` | auto-assign; K1 user calls | — | K1 skipped (like K4); its users 403 (ASSUMPTION); its open jobs stay at K1 until the admin reassigns (`TBD-C(kit)`) | deactivated org |

### Cases: flag `kitchens` off and 1.0 compatibility

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-F01 | API off | `kitchens` off | every `/v1/kitchen/*`, `/v1/admin/kitchens`, `/v1/admin/dishes`, `/v1/admin/cooking-jobs/*` | — | 404 `FEATURE_DISABLED` (`common/errors/error-statuses.constants.ts:86`) | DoD flag off |
| KIT-F02 | catalog | off | public category list, search, category counts, P2 detail | — | the أطباق مطبوخة category and every `orderType=cooked` product hidden (P2 404 `NOT_FOUND`, like an unpublished product); counts exclude them | playbook §2.4 |
| KIT-F03 | cook option | off | `GET` P1; add P1 with `cookDishId` | P1 prices 120,000 | no cook options in the response; add with `cookDishId` refused (`TBD-C(kit: code)`, ASSUMPTION `FEATURE_DISABLED`) | flag off |
| KIT-F04 | cart in flight | cart J02, then flag off | `GET` cart, place | — | line `ITEM_UNAVAILABLE`, `canCheckout` false; no order | flag off |
| KIT-F05 | order in flight | job `cooking`, then flag off | K1 board, customer order GET | unchanged | `TBD-C(kit: do in-flight jobs keep going?)`. ASSUMPTION: the order GET still works; kitchen routes 404 | flag off mid-flight |
| KIT-F06 | 1.0 enums | flag on, all journeys | OpenAPI diff vs v1.0.0: `OrderStatus`, `OrderType`, `ShipmentStatus` enums | — | no new values (`prisma/models/orders.prisma:6-33`); new fields optional and additive only | playbook §3, DoD 1.0 compat |
| KIT-F07 | 1.0 app parse | 1.0 generated client | parse every order of the journeys (orders list, detail, tracking) | totals as above | parses; the order shows normal states; the shipment pickup `kind=kitchen` already exists in the snapshot schema (`delivery/infrastructure/shipment-snapshots.schema.ts:4`) | 1.0 compat |
| KIT-F08 | 1.0 flag off | prod-like, flags off | the 1.0 app's endpoints | — | responses byte-equal to the v1.0 snapshot (no `cookDishId` key or null-only, per contract) | playbook §2.6 |

### Open questions for the contract

1. **Cook extra:** amount, whether it is per unit (assumed) or per line, its breakdown kind, and whether a coupon applies to it.
2. **Order type** of a carcass line with a cook option (`cooked` or `carcass`), and what this does to cut-off, COD and capacity. Today `orderTypesOf` always returns `ready_meat` (`cart/domain/order-types-of.ts:12-13`), and products carry no order type.
3. **Capacity unit** (job, servings or carcasses).
   - Is kitchen capacity also counted in `GET /checkout/days` (days FULL when every in-zone kitchen is full), or does the order go through and the job stay `unassigned`? (#127 says both.)
   - Can the admin assign out of zone or over capacity?
4. **Job ↔ order status map**:
   - Which job step moves the order to `preparing` and which to `ready`.
   - What happens to a vendor's `mark-ready` on a cooking order.
   - `dueAt` rule.
5. **The job status on order cancel** (`cancelled` is not in #127's list), and up to which stage the kitchen's unit is given back.
6. **Internal meat shipment J → kitchen.** The `shipments` table allows one active shipment per order (`migration.sql:120`, `shipments_one_active_order_key`). The `attempts` count, `activeOfOrder` and the order-mirroring in `EnsureOrderShipmentUseCase` (`:28-41`) would treat an internal shipment as the customer's: its `picked_up` would move the order to `picked_up`. Is it a separate table/kind, or deactivated before the kitchen's `ready`? It also must not show in vendor/customer shipment lists.
7. **Kitchen shipment `vendorId`.** Assumed to stay vendor J, so COD settlement stays with Jazlah. Confirm.
8. **Error codes:** wrong dish for product, kitchen full, illegal job transition, repeat action (200 no-op or 409).
9. **Kitchen deactivation:**
   - Is a deactivated kitchen user refused per request (like `VENDOR_SUSPENDED`), or only at token expiry?
   - What happens to a deactivated kitchen's open jobs?
10. **Admin permission key** for kitchens and cooking.
11. **Flag off while jobs are in flight**, and whether the kitchen sees the COD amount on its board.
12. **Notifications** to the customer per cooking stage (text AR/EN, push/SMS).

## Eid al-Adha (ADH)

Covers #130 (epic), #131 ADH-API-1, #132 ADH-DSH-1, #133 ADH-MOB-1 and the Adha journey of #136 SVC-QA-1 ("Adha booking at capacity"). Binding rules: playbook §3: Adha carts never mix (`ADHA_CART_ISOLATED`, 409), never COD, no new `OrderStatus`. Also flag `adha` and migration `20261223000500`. The contract `docs/contracts/v11-part3/adha.md` is not merged yet. Every value that depends on it is `TBD-C(adh: …)` and comes with an `ASSUMPTION:`. When the contract lands, the API-3 session replaces each TBD-C and the row ids stay the same.

**Manager decision (fact, not TBD):** Adha capacity is per **slot and per vendor**. A booking takes a place in one `(vendor, slot)`. Vendors never share places, and slots never share places.

### How the cases run

- **Frozen time**, the same as `docs/qa/scheduling-test-plan.md`: a `FixedClock` replaces `CLOCK` (`src/common/time/clock.port.ts`), and nothing sleeps. Times are Riyadh wall-clock (UTC+3) unless a `Z` instant is given.
- **Season calendar (fixture).** Eid days E1 = **2027-05-16**, E2 = 05-17, E3 = 05-18, E4 = 05-19. `lastBookingDate` = **2027-05-13**. Default clock: **2027-05-10 09:00** (season open, all of E1–E4 inside the 14-day horizon).
- **Slots.** `TBD-C(adh: slot shape)`. ASSUMPTION: a slot is one delivery/pickup period of one season day (FR-ADH-02 «فترات تسليم»), with its own `carcassCapacity` for each vendor. Fixture slots: E1-AM, E1-PM, E2-AM.
- **Through HTTP**, in the same app on a fresh DB, in the serial settings phase (the operations settings row and the season are global). Journeys go in `services/api/test/journeys/adha.e2e-spec.ts`. Unit cases extend `compute-checkout-days.spec.ts` and the capacity specs.
- **Money** is integer halalas. All prices include VAT, and VAT = round half up of `total × 15 / 115` (see "Money facts" below).

**Baseline** (written before every case and restored after the suite):

| Setting | Value |
|---|---|
| flags | `adha` on, `wallet` on, `loyalty` on, `cancellation` on |
| cut-offs | as in the scheduling plan; **adha 20:00 + 3 days** |
| booking horizon | 14 days |
| default capacity | 40 orders, 10 carcasses a day (`day_capacities`, regular days) |
| COD | on, no cap, `allowedOrderTypes` = seed (`ready_meat, carcass, cooked, occasion, mixed`: no `adha`) |
| delivery fee | **2 500** (ASSUMPTION: the seed has 0; 2 500 makes the arithmetic visible) |
| loyalty | defaults: 1 point = 1 halala, minimum 500 points, at most 50% of items |
| vendors | V1 (commission 1 000 bp, ASSUMPTION), V2 (another vendor, same settings) |
| season | active; days E1–E4; slots E1-AM cap **2**, E1-PM cap 2, E2-AM cap 2 for each vendor; allowed cuts on E1 = {whole, quarters} (not "minced"); E1 methods `both`, E2 `delivery` only |
| products | P-ADH-1 "Naeemi sheep" by V1, `orderType=adha`, **185 000** (VAT inclusive); P-ADH-2 the same by V2; P-REG regular ready meat by V1, 10 000 |
| actors | customer C1 (wallet 400 000, points 20 000), customer C2, vendor V1 staff, V2 staff, admin A, a deactivated admin and customer |
| payment | fake provider active (`mada`, `card`) |

### Money worked examples (current code arithmetic)

| Ex | Cart | subtotal | points | delivery | total | VAT (in total) | paid as | vendor sale at delivered/collected |
|---|---|---|---|---|---|---|---|---|
| W1 | 1 × P-ADH-1, delivery | 185 000 | 0 | 2 500 | **187 500** | **24 457** | card 187 500 | sales 160 870, commission −16 087, net **144 783** |
| W2 | 2 × P-ADH-1, pickup | 370 000 | 0 | 0 | **370 000** | **48 261** | wallet 370 000 | sales 321 739, commission −32 174, net **289 565** |
| W3 | 1 × P-ADH-1, delivery, 10 000 points, wallet part 50 000 | 185 000 | 10 000 | 2 500 | **177 500** | **23 152** | wallet 50 000 + card 127 500 | itemsGross = subtotal (Jazlah bears points), so the same as W1: **144 783** |

Arithmetic: VAT 187 500×15/115 = 24 456.52 → 24 457. 370 000 → 48 260.87 → 48 261. 177 500 → 23 152.17 → 23 152. Net of VAT for 185 000 is 185 000 − 24 130 = 160 870. Commission is 160 870 × 1 000/10 000 = 16 087.
`TBD-C(adh: VAT on sacrifices)` ASSUMPTION: 15% inclusive, like every product. `TBD-C(adh: Adha delivery fee)` ASSUMPTION: the normal `delivery_fee_halalas`. `TBD-C(adh: commission rate for Adha)` ASSUMPTION: the vendor's normal rate. `TBD-C(adh: carcasses per line)` ASSUMPTION: carcasses = Σ quantity of the adha lines (W2 takes 2 places).

### Cases: season state (FR-ADH-01, #131 output 1–2)

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-01 | before the season opens | season saved, `isActive=false`, clock 2027-05-01 | `GET /v1/public/adha-season`; catalog list; `POST /v1/customer/cart/items` P-ADH-1 | none; cart total 0 | season `inactive` (TBD-C(adh: public shape) ASSUMPTION `{isActive:false}`); P-ADH-1 not in the catalog; add → 409 TBD-C(adh: code) ASSUMPTION `ADHA_SEASON_CLOSED`; cart unchanged | #131 "purchasable only while active" |
| ADH-02 | admin opens the season | ADH-01 state | admin `PUT /v1/admin/adha-season` then activate (TBD path, ASSUMPTION `POST /v1/admin/adha-season/activate`); then public GET | none | 200; the PUT answer equals the next GET (DoD action = GET); an audit row `adha.season.activated` with actor A; public shows E1–E4 | FR-ADH-01, DoD, #132 AC (the section shows within 1 min: no cache over 60 s on the public GET) |
| ADH-03 | open: only season days are offered | baseline, cart = 1 × P-ADH-1 | `GET /v1/customer/checkout/days?method=delivery` | — | only E1–E4 listed (no regular days, even when they are inside the horizon); E2 listed for delivery; for `method=pickup` E2 absent or `METHOD_NOT_ALLOWED` (TBD-C(adh: reason)) | #131 "season days only", FR-ADH-03 |
| ADH-04 | open: a regular cart is untouched | baseline, cart = P-REG | days, delivery | — | regular days D0…D+13, no Eid-only listing; regular capacity 40/10 | season "independent of regular days" (FR-ADH-02) |
| ADH-05 | cut-off, before | cart P-ADH-1 | clock **2027-05-13 19:59** (16:59Z); days | — | E1 available (adha 20:00 + 3) | cut-off with the season |
| ADH-06 | cut-off, after | same | clock **2027-05-13 20:01** (17:01Z); days; `PATCH /cart/fulfilment` E1 | — | E1 `PAST_CUTOFF`; first is E2; the fulfilment is 409 `DAY_NOT_AVAILABLE` `details.reason` PAST_CUTOFF | cut-off, Riyadh time |
| ADH-07 | last booking date, the Riyadh midnight edge | cart P-ADH-1, chosen E4 | clock **2027-05-13T20:59:59Z** (05-13 23:59:59 Riyadh) place W1; then clock **2027-05-13T21:00:00Z** (05-14 00:00 Riyadh) place again with C2 | first: 187 500 charged; second: 0 | first `pending_payment`; second 409 TBD-C(adh: code) ASSUMPTION `ADHA_SEASON_CLOSED`; no order, no capacity taken | `lastBookingDate` inclusive in Riyadh time (ASSUMPTION), not UTC |
| ADH-08 | booking closed, Eid days running | clock E2 10:00, orders exist on E2–E4 | catalog; add P-ADH-1; vendor GETs own orders | none new | P-ADH-1 hidden or unavailable; existing orders keep moving through the normal states (`confirmed→preparing→ready→…`) | booking closed ≠ season inactive |
| ADH-09 | after the season | clock 2027-05-20 | public GET; add P-ADH-1 | none | season not bookable; add → 409 (ADH-01 code); past orders readable in every audience | season end |
| ADH-10 | admin deactivates mid-season | baseline, C1 cart P-ADH-1 with E1 chosen | admin deactivate; C1 `GET /cart`, `POST /customer/orders` | 0 charged | audit `adha.season.deactivated`; cart `canCheckout=false` with an issue (TBD-C(adh: issue code)); placing → 409; orders already placed stay (status unchanged) | #133 AC "deactivating hides the section and blocks checkout" |
| ADH-11 | disallowed cut | E1 allows {whole, quarters} | add P-ADH-1 cut "minced", choose E1; then E2 (TBD-C: E2 cuts) | — | 409 TBD-C(adh: code) ASSUMPTION `CUT_NOT_ALLOWED_FOR_DAY`, `details.date`; cart unchanged | #131 AC "disallowed cuts", FR-ADH-03 |
| ADH-12 | method not allowed that day | E2 delivery only | `PATCH /cart/fulfilment` pickup E2 | — | 409 `DAY_NOT_AVAILABLE` `details.reason` TBD-C ASSUMPTION `METHOD_NOT_ALLOWED` | FR-ADH-03 |
| ADH-13 | PUT validation | — | admin PUT with a day outside the year, a duplicate date, capacity < 0, `lastBookingDate` after the last day, an unknown cut id | — | 400 `VALIDATION_FAILED` with the field each time; the saved season is unchanged (GET) | contract §7 ranges |

### Cases: capacity per slot and per vendor (FR-ADH-02, #136 "Adha booking at capacity")

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-20 | slot fills | V1 E1-AM cap 2 | C1 places W2 (2 sheep, wallet) on V1 E1-AM; C2 reads days/slots | W1: wallet −370 000 | order `new`→`confirmed` at once (wallet whole); V1 E1-AM remaining 0, shown FULL; C2's choice of V1 E1-AM → 409 `DAY_FULL` (or TBD-C slot code) | per-slot capacity |
| ADH-21 | another vendor's same slot is free | after ADH-20 | C2 cart P-ADH-2 (V2), chooses V2 E1-AM, pays card | 187 500 card | `pending_payment` → `confirmed` on webhook; V2 E1-AM remaining 1 | **one vendor's full slot doesn't block another vendor** |
| ADH-22 | the same vendor's other slot is free | after ADH-20 | C2 cart P-ADH-1 (V1), chooses V1 **E1-PM** | 187 500 card | `confirmed`; V1 E1-PM remaining 1; V1 E1-AM still 0 | **a full slot doesn't block the same vendor's other slot** |
| ADH-23 | two parallel orders for the last place | V1 E2-AM 1 place left; C1 and C2 each have a 1-sheep cart on it | two `POST /v1/customer/orders` at once (`Promise.all`), different idempotency keys | the winner: 187 500 held/charged; the loser: 0, no payment row, no wallet/points movement | exactly one 201 (`pending_payment`); the other 409 `DAY_FULL`; booked = cap, never cap+1 (read the counter) | DoD "capacity can't be oversold (two parallel e2e)" |
| ADH-24 | the same order sent twice | C1 cart, one key | two `POST /orders` with the same key and body | charged once | one order; the second answers the first; capacity taken once | DoD idempotent |
| ADH-25 | a cancellation frees the place in that slot | V1 E1-AM full (ADH-20) | C1 cancels the W2 order (`POST /v1/customer/orders/:id/cancel`, `confirmed`); then C2 chooses V1 E1-AM | refund 370 000 → wallet (it was paid by the wallet) | order `cancelled`; V1 E1-AM remaining 2 again; V1 E1-PM and V2 unchanged; C2's choice 200 | **cancellation frees that slot only** |
| ADH-26 | an unpaid order expires and frees the place | V1 E2-AM cap 1, C1 places card and never pays | clock +15 min 1 s (`PAYMENT_WINDOW_MS`); C2 places on V1 E2-AM | C1 0 charged; C2 187 500 | C1 `pending_payment`→`cancelled` (system); C2 201 | the expiry release path |
| ADH-27 | a quantity larger than the place left | V1 E1-PM 1 left | place 2 × P-ADH-1 there | 0 | 409 `DAY_FULL`; nothing taken | carcasses per line (ASSUMPTION Σ quantity) |
| ADH-28 | season capacity is separate from regular capacity | V1 regular default 10 carcasses/day, E1 is a calendar day too | fill V1 E1 Adha slots; then a regular P-REG order for V1 on 2027-05-16 | regular order 10 000 + 2 500 | regular order 201 (TBD-C(adh: does a season day also count against `day_capacities` 40/10?) ASSUMPTION no) | FR-ADH-02 "independent of regular days" |
| ADH-29 | admin board matches | after ADH-20…23 | `GET` admin daily board (TBD path) | — | per day × vendor × slot: booked/capacity equal to the orders placed minus cancelled/expired | #132 live board |

### Cases: isolated cart (FR-ADH-04)

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-30 | Adha into a regular cart | C1 cart = 1 × P-REG (V1) | `POST /cart/items` P-ADH-1 (V1, same vendor) | cart total stays 10 000 (+ fee if chosen) | **409 `ADHA_CART_ISOLATED`**; the next `GET /cart` is byte-for-byte the cart before (lines, coupon, fulfilment, `updatedAt`) | #131 AC "Adha + regular → 409" |
| ADH-31 | regular into an Adha cart | C1 cart = P-ADH-1 | add P-REG | stays 185 000 | 409 `ADHA_CART_ISOLATED`; cart unchanged | the reverse |
| ADH-32 | with `replaceCart=true` | C1 cart = P-REG | add P-ADH-1 with `replaceCart` | TBD-C(adh: replaceCart) ASSUMPTION: replaces → 185 000 | ASSUMPTION 200, cart holds only P-ADH-1 (the same as `CART_VENDOR_MISMATCH` + replace today) | the existing replace path |
| ADH-33 | Adha from another vendor | C1 cart = P-ADH-1 (V1) | add P-ADH-2 (V2) | stays 185 000 | 409 `CART_VENDOR_MISMATCH` (single-vendor rule still applies) | rule order |
| ADH-34 | regular of another vendor into an Adha cart | cart P-ADH-1 (V1) | add P-REG of V2 | unchanged | TBD-C(adh: which code first) ASSUMPTION `ADHA_CART_ISOLATED` | rule precedence |
| ADH-35 | guest merge mixes | guest cart P-ADH-1, account cart P-REG | `POST /cart/merge` | — | TBD-C(adh: merge rule) ASSUMPTION 409 `ADHA_CART_ISOLATED`, both carts unchanged | the merge path cannot get around isolation |
| ADH-36 | PATCH quantity in an Adha cart | cart P-ADH-1 × 1 | `PATCH /cart/items/:id` qty 3 | 555 000 | 200; carcasses 3 at placing | isolation doesn't break edits |

### Cases: no cash; wallet and points (FR-ADH-04 "mandatory prepayment")

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-40 | COD not offered | cart P-ADH-1, delivery | `GET /v1/customer/checkout/payment-methods` | — | `mada`, `card`, `wallet` (available, balance 400 000 ≥ 187 500); **no `cod`** | #131 AC "COD not offered" |
| ADH-41 | COD forced | same | `POST /orders` `paymentMethod: "cod"` | 0; no order, no capacity | **422 `PAYMENT_METHOD_NOT_AVAILABLE`** `details.method: "cod"` | refused if forced |
| ADH-42 | COD forced after an admin adds `adha` to COD types | admin `PUT` settings `cod.allowedOrderTypes += adha` | payment-methods; `POST /orders` cod | 0 | the PUT is either 400 (TBD-C) or accepted, but COD is **still not offered and still 422** (a hard rule, not a setting) | "never offer COD" can't be configured away |
| ADH-43 | card, W1 | cart W1 | place `card` → fake approve webhook | payment 187 500; order total 187 500, VAT 24 457 | `pending_payment` → `confirmed`; webhook replay → no second payment | money e2e, DoD idempotent |
| ADH-44 | wallet whole, W2 | cart W2 | place `wallet` | wallet 400 000 → 30 000; total 370 000, VAT 48 261 | `new` → `confirmed` in the same transaction | wallet allowed (ASSUMPTION; TBD-C(adh: wallet allowed)) |
| ADH-45 | points + wallet part + card, W3 | cart W3 | place `card`, `pointsToRedeem` 10 000, `walletAmountHalalas` 50 000; approve | points 20 000 → 10 000; wallet −50 000; card 127 500; total 177 500, VAT 23 152 | `pending_payment` → `confirmed` | points/wallet interaction (ASSUMPTION allowed: TBD-C(adh: points on Adha)) |
| ADH-46 | wallet short | wallet 100 000, total 187 500 | payment-methods; place `wallet` | 0 | `wallet` listed `isAvailable:false`, `INSUFFICIENT_BALANCE`; placing → 409 `WALLET_INSUFFICIENT` (TBD-C) | no cash fallback |
| ADH-47 | the delivered sale | W1 delivered (`out_for_delivery→delivered`) | vendor finance ledger; admin money timeline | V1 ledger sale +144 783 (sales 160 870, commission −16 087); timeline lists the payment 187 500 once | `delivered` | M-1 reconciliation |

### Cases: cancellation and refund per stage

Rule today (`order-state-machine.ts:72-92`): the customer may cancel with a refund in `pending_payment`/`new`/`confirmed`, and the place comes back. An admin may cancel up to delivery, but from `preparing` on the place does not come back. `TBD-C(adh: cancelUntilHoursBefore)` ASSUMPTION default 72 h before the slot's day starts (Riyadh), and it narrows the customer window only.

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-50 | unpaid | W1 `pending_payment` | C1 cancel | 0 refund (nothing captured) | `cancelled`; place freed | stage 1 |
| ADH-51 | paid, within the window | W3 `confirmed`, clock E1 − 4 days | `GET …/cancellation-quote`, then cancel | quote: items 175 000, delivery 2 500, fee 0, refund **177 500**; card refund 127 500, wallet +50 000, points +10 000 (once) | `cancelled`; place freed; refund rows add up to 177 500 | one refund through the existing path, DoD money |
| ADH-52 | paid, inside `cancelUntilHoursBefore` | W1 `confirmed`, clock E1 − 48 h | C1 quote/cancel | 0 | 409 `CANCEL_NOT_ALLOWED` (or a TBD-C Adha code); still `confirmed` | the season cancellation setting |
| ADH-53 | preparing (slaughter started) | W1 `preparing` | C1 cancel | 0 | 409 `CANCEL_NOT_ALLOWED` | customer stage limit |
| ADH-54 | admin after preparing | W1 `ready` | admin `POST /v1/admin/orders/:id/cancel` with a note, full | refund 187 500 card (TBD-C(adh: partial refund after slaughter) ASSUMPTION: admin may give `amount` ≤ paid; above it 422 `REFUND_EXCEEDS_PAID`) | `cancelled`; **place not freed** | admin stage, capacity rule |
| ADH-55 | vendor cannot cancel a paid Adha order | W1 `confirmed` | V1 transition → `cancelled` | 0 | 409 `ORDER_TRANSITION_NOT_ALLOWED` (vendor cancels only `new`) | roles |

### Cases: roles, flag, 1.0 compat

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-60 | wrong roles on the admin season | — | customer and V1 call `GET/PUT /v1/admin/adha-season` | — | 403 `FORBIDDEN` | DoD roles |
| ADH-61 | deactivated users | deactivated admin; deactivated customer with an Adha cart | admin PUT; customer `POST /orders` | 0 | 403 `ACCOUNT_DISABLED` (both) | DoD roles |
| ADH-62 | another vendor's data | W1 (V1) | V2 GET/transition W1; V2 slaughter list export for V1 (TBD path) | — | 404 `NOT_FOUND` | DoD other vendor |
| ADH-63 | vendor's own view | W1, W2 on E1 | V1 orders list filtered E1; slaughter list export | — | both orders, `orderType: "adha"`, slot and cut shown; export CSV rows = orders not cancelled | #132 export |
| ADH-64 | flag `adha` off | season active, carts exist | admin and public season GETs; catalog; add P-ADH-1; days; `POST /orders` with an existing Adha cart | 0 | every Adha endpoint **404 `FEATURE_DISABLED`** `details.feature: "adha"`; P-ADH-1 absent from catalog lists, search and counts; add → `FEATURE_DISABLED`; placing an old Adha cart → `FEATURE_DISABLED` (TBD-C), no order | DoD flag off (L-7) |
| ADH-65 | flag back on | after ADH-64 | repeat ADH-03 | — | season days back; capacity counters unchanged | the flag hides, it doesn't delete |
| ADH-66 | 1.0 compat, flags off | prod-like settings (all flags off) | 1.0 calls: catalog, cart, `checkout/days`, `payment-methods`, `orders` | regular W-cart money unchanged | responses equal develop before #131 (no new fields that 1.0 parses as enums; `orderType` values already include `adha`) | DoD 1.0 compat |
| ADH-67 | 1.0 app, flag on | `adha` on, 1.0 client (no Adha UI) | 1.0 adds P-ADH-1 and picks COD | 0 | COD not listed, placing COD 422; TBD-C(adh: hide Adha products from 1.0?) | 1.0 can't book an Adha order with cash |
| ADH-68 | Sahm Al-Khair boundary | charity flag on, season active | `charity` share purchase during the season | the charity amounts as before | the charity contribution/sacrifice flow is unchanged: not a cart, no `ADHA_CART_ISOLATED`, does not count against Adha slots | season doesn't leak into charity sacrifices |

52 rows. AR/EN and RTL for the season banner, day/slot picker and the isolation message are covered by the #133/#132 client QA. They are not listed here.

### Money facts from the current code

- Prices include VAT. VAT = round half up of `total × 15 / 115`: `src/common/money/vat.constants.ts:2-7`, `src/common/money/money.ts:95-112` (integer `floor((2·x·15 + 115) / 230)`), applied in `modules/cart/domain/price-cart.ts:77-80` and `modules/orders/domain/price-order.ts:35-45`.
- Order total = subtotal − coupon − points + delivery fee (`price-order.ts:35`). The delivery fee only applies to delivery (`cart/application/cart-pricer.ts:66-67`).
- Vendor sale = itemsGross net of VAT, and commission = round half up of bp/10 000 (`finance/domain/sale-of.ts:12-15`, `net-of-vat.ts:5-8`). itemsGross = subtotal unless a store-funded coupon applies, so points don't reduce it (`finance/infrastructure/orders-order-sales.ts:39-41`).
- Loyalty defaults: 1 point = 1 halala, minimum 500, at most 50% (`loyalty/domain/default-loyalty-settings*.ts`). Redeemed points come back once on cancel (`loyalty/application/apply-order-points.use-case.ts:37`).

### Open questions for the contract

1. Slot shape: is a slot a day, or a period inside a day? Which fields does it have (id, start/end, method)? Which error answers a full slot (`DAY_FULL` or a new code)?
2. Carcasses per order: Σ quantity of the adha lines? Does a season day also count against `day_capacities` (40 orders / 10 carcasses)?
3. `lastBookingDate`: is it inclusive, in Riyadh time? How does it combine with the adha cut-off (20:00 + 3)? Do season days override the 14-day horizon?
4. Error codes for season closed or inactive, a disallowed cut, a method not allowed that day, and a deactivated season with an existing cart.
5. `replaceCart=true` with mixing, guest-cart merge, and which code comes first (`ADHA_CART_ISOLATED` or `CART_VENDOR_MISMATCH`).
6. Payments: is the wallet allowed, are points allowed, are coupons allowed on Adha? Does the API refuse `adha` in `cod.allowedOrderTypes` (400), or ignore it?
7. `adha.cancelUntilHoursBefore`: its default and range, what it is measured from (slot start or the day's 00:00 Riyadh), and whether a cancellation fee applies. Can an admin give a partial refund after slaughter?
8. Money: VAT on sacrifices (assumed 15% inclusive), the Adha delivery fee, and the commission rate.
9. With the flag on, should a 1.0 client see Adha products? Should Adha products stay out of catalog counts and search while the flag is off?
10. Public season GET: its response shape and cache time (the #132 AC needs it visible within 1 minute).

