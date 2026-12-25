# Special services test plan (SVC-QA-1, part of #136)

The journeys for v1.1 Part 3 are occasions (#119 #121–#124), cooking and kitchens (#125–#129) and Eid al-Adha (#130–#133). Each row gives the expected money **in halalas** (integers, VAT included) and the expected status. Each row will be one automated test, named by its id, or a UI check on staging where the row says so. The working rules and the Definition of Done are in `docs/delivery/v11-part3-playbook.md`.

## How to read this plan

- **Source of truth.** The merged contracts are `docs/contracts/v11-part3/occasions.md` (#831), `kitchens.md` (#830) and `adha.md` (#828). Their values, paths, statuses and error codes are used below; the worked examples match each contract's own examples. The points the contracts left open were decided by the manager on 2026-12-23 and are listed under "Decided by the manager" at the end of each section.
- **Manager's decisions, which the contracts confirm:**
  - **Occasions:** the quote is `{carcassUnitHalalas, servicesHalalas, deliveryHalalas}`, and the total includes VAT. The order is created at the first `pay` (`pending_payment`, `expiresAt` null). Card refunds go newest payment first. Nothing is kept on cancel. `balanceDueDaysBefore` is 1.
  - **Cooking:** a cooking cart holds only cooking lines (`COOKING_CART_ISOLATED` 409). The meat leg to the kitchen is not a `shipments` row, and the only shipment leaves from the kitchen. A job is auto-assigned when the order is confirmed and stays `unassigned` (with the admin alert) only when no kitchen fits.
  - **Adha:** capacity is counted per vendor and per slot, carts are isolated (`ADHA_CART_ISOLATED` 409), and Adha orders are never paid cash on delivery.
  - **All:** products carry `order_type` (`ready_meat`, `cooked`, `adha`), from #126.
- **Money rules from the current code** (`services/api/src`):
  - VAT inside a total is the total × 15/115, rounded half up: `common/money/vat.constants.ts`, `common/money/money.ts:95-111`.
  - Percent splits use `Money.splitByBasisPoints`, rounded half up, and the parts always add back to the whole (`common/money/money.ts:158-204`).
  - Every worked example below was re-checked with that integer formula.
- **Precondition for production (manager, 2026-12-23):** the `occasions`, `kitchens` and `adha` flags are turned on in production only after v1.1 is the forced minimum version. A 1.0 app would see Adha products with `adha` on, though it can't finish the purchase (`ADHA_SLOT_REQUIRED`). Staging runs with all three on.
- **No new `OrderStatus` values.** Occasion requests and cooking jobs have their own status fields. The order moves through the normal states.
- **Frozen time** works as in `docs/qa/scheduling-test-plan.md`. All times are in Riyadh time.

## Test data: the suite creates it, the seed is not enough

Every zone, vendor, product, cut, kitchen, dish and actor in the fixture tables below is **test data**. The suite (or the tester, on a QA or staging database) creates it through the admin routes before the cases run, with the values the tables give. The development seed (`services/api/prisma/seed`) is a demo set, and the final Part 3 QA (P3-F1, 2026-12-24) found that it differs from this plan:

| The plan uses | The seed has | What to create |
|---|---|---|
| a served customer zone (Z1, Riyadh in the examples) | only Makkah and Taif active; the Riyadh zone is **inactive** | an active zone holding the customer's address. Activate Riyadh, or use another zone, e.g. Makkah |
| V1 commission **1,000 bp** (ADH ledger rows W1, W2, ADH-47) | seeded vendors at **1,250 bp** | set V1 to 1,000 bp with `PUT /v1/admin/vendors/:id/commission`. With 1,250 bp, recompute: commission = round half up of net of VAT × 1,250 / 10,000 |
| a minced cut «مفروم» (ADH E2, ADH-11, P-ADH-1) | **no minced cut** in the cutting list | add «مفروم» through `POST /v1/admin/lists/:list` (the cutting list) and attach it to P-ADH-1 at +0 |
| the product prices of each fixture table (P1 120,000, P-ADH-1 165,000, «خروف نعيمي» 140,000, …) | **different prices** | create the fixture products at the given prices. Don't reuse seeded products, or every amount must be recalculated from their real prices |
| a pickup point with an address and coordinates | the platform vendor (Jazlah) has **no location**, so a pickup `pickupPoint` has a null address and null coordinates | set the platform vendor's location before the pickup rows, or expect nulls in `pickupPoint` |

Fixture values that this plan marks "seed", such as COD `allowedOrderTypes` and the delivery fee of 0 before the suite writes 2,500, are the real seed values.

## Occasions (OCC)

Occasion journeys from request to fulfilment: estimate, quote, deposit (عربون), balance (باقي), and cancellation at every stage. Proves #121 OCC-API-1, #122 OCC-API-2, #123 OCC-DSH-1, #124 OCC-MOB-1 and the occasion journey of #136 SVC-QA-1 (epic #119, SVC epic #134). Each row is one test in `services/api/test/journeys/occasions.e2e-spec.ts`, named by its id. Dashboard and mobile rows (OCC-8x) are UI checks on staging.

Values come from the merged contract `docs/contracts/v11-part3/occasions.md` (cited as §n) and, for cook lines, `docs/contracts/v11-part3/kitchens.md` (cited as kit §n). Points the contract left open were decided by the manager; see the list at the end.

### How the cases run

- **Frozen time.** Same `FixedClock` on `CLOCK` as `docs/qa/scheduling-test-plan.md`. D0 is **2027-03-10** (Wednesday), Riyadh time (UTC+3). The default clock is D0 09:00 and the event date is **D+5** (2027-03-15). Nothing sleeps. Jobs (`occasion-quote-expiry`, `occasion-reminders`, `occasion-balance-due`, the order payment timeout) are run by calling their use case at the frozen time (§10).
- **Money rules** (§4, and the current code):
  - Every price and amount is in halalas with VAT included: `common/money/vat.constants.ts:2-7`, `catalog/domain/price-line.ts:9-10`, `prisma/models/orders.prisma`.
  - VAT inside a total = round half up of `total × 15 / 115`, in integers `floor((2·h·15 + 115) / 230)`: `common/money/money.ts:95-111`. It is computed once, on the order total (§4, conventions). Refunded VAT in the finance report is computed per `order_refunds` row (`finance/infrastructure/orders-delivery-finance-reports.ts:34-60`).
  - `[deposit, balance] = Money.splitByBasisPoints(quoted, [depositPct × 100, rest])`: half up on the deposit, the balance is the rest, so deposit + balance = quoted always (§4.3, `common/money/money.ts:158-204`). `depositPct` is snapshotted when the request is quoted.
  - Points: occasion orders earn on delivery "on what was paid" (§4.3), and §4.4 Ex A says 3,025 points for 302,500. The code earns floor(items after discounts × `pointsPerRiyal` / 100) without delivery (`loyalty/domain/points-for-amount.ts:3-5`, `apply-order-points.use-case.ts:34-36`), which gives 3,000, and kit §4 examples follow the code. Manager's decision (2026-12-23): points are earned on items only, as the code does, so Ex A earns 3,000.
- **Quote (§4.2):** auto quote = estimate (`carcassUnitHalalas` null, `servicesHalalas` 0, `quotedBy` null). Admin quote `quotedHalalas = carcassUnitHalalas × total carcasses + Σ cook extras + servicesHalalas + deliveryHalalas`. Cook extras are not part of `servicesHalalas` and the admin does not change them. `quoteExpiresAt` = quote time + `quoteValidityHours`.
- **The order (§6.1, §13):** created at the **first `pay` call** (deposit or full) with status `pending_payment` and `expiresAt: null`; the carcasses are held in `occasion_day_bookings` in the same transaction. The deposit (or full) capture moves it to `confirmed`. Payments are ordinary `Payment` rows on the order, with `occasion_part` `deposit | balance | full`.
- **Baseline settings** (written before each case and restored after the suite):

  | Setting | Value |
  |---|---|
  | flags | `occasions` on, `kitchens` on (for cook lines), `loyalty` on, `wallet` on, `cancellation` on |
  | occasion cut-off | `ops.cutoffs.occasion` leadDays 2, time 16:00 (test override of the 3 / null default, as in TYP-05/06) |
  | `occasions.carcassesPerDay` | 20 (§9 default) |
  | `occasions.depositPct` | 30 (§9; Ex C sets 25) |
  | review rule | `reviewThresholdCarcasses` 5, `reviewThresholdHalalas` 1,000,000, or non-empty `notes` → `needs_quote`; first match reported as `reviewReason` `carcasses` / `amount` / `notes` (§3) |
  | `occasions.quoteValidityHours` | 48 (§9) |
  | `occasions.balanceDueDaysBefore` | 1 → `balanceDueAt` = D+4 00:00 Riyadh = `2027-03-13T21:00:00.000Z` (§4.3) |
  | `occasions.arrivalWindows` | 08:00–10:00, 12:00–14:00, 17:00–19:00 (§9) |
  | `occasions.productIds` | the three products below |
  | operations | `deliveryFeeHalalas` 2,500 (seed is 0, as in §4.4 Ex A) |
  | COD | on, no cap, `occasion` in `codAllowedOrderTypes` (seed, §4.4 Ex C); OCC-36 removes it |
  | loyalty | 1 point a riyal, 1 halala a point |
  | catalog | platform vendor V1 (Jazlah, the only occasion seller, §1) sells «خروف نعيمي» size وسط 140,000, cutting «تقطيع ثلاجة» +5,000, packaging `vacuum` +5,000; «حري» size كبير 135,000 with first cutting «تقطيع مناسبات» +3,000; «ماعز» 90,000 (size only) with cook option «مندي» from kitchen K1 at `extraPriceHalalas` 6,000 per animal (kit §5). V2 is a second store |
  | actors | customer A, customer B, V1 staff, V2 staff, admin (areas `orders` + `settings`), staff S (no `orders`, no `settings`), customer D (deactivated after setup) |
  | payment provider | `fake`, method `mada` |

### Worked money examples (halalas, = §4.4 Ex A–C)

| Ex | Request | carcassUnitHalalas | carcass count | servicesHalalas | deliveryHalalas | quotedHalalas | vatHalalas | deposit | balance | deposit VAT / balance VAT | points on delivery |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A (small, auto-quoted) | 2 × نعيمي وسط, cut, vacuum, delivery | null (line unit 150,000 = 140,000 + 5,000 + 5,000) | 2 | 0 | 2,500 | **302,500** | **39,457** | **90,750** (30%) | **211,750** | 11,837 / 27,620 (sum 39,457) | 3,000 |
| B (large, admin quote) | 8 × حري كبير → `needs_quote` (`carcasses`); estimate 1,106,500 (with the 2,500 delivery fee) | 118,000 | 8 | 49,567 | 5,000 | **998,567** | **130,248** | **299,570** (30%) | **698,997** | 39,074 / 91,174 (sum 130,248) | 9,440 |
| C (cook, delivery, COD balance) | 3 × ماعز + «مندي», delivery (a cook dish is delivery only), `depositPct` 25 | null (line unit 90,000; cook 6,000 × 3 = 18,000 on top, §4.1) | 3 | 0 | 2,500 | **290,500** | **37,891** | **72,625** (25%) | **217,875** (cash) | 9,473 / 28,418 (sum 37,891) | 2,880 |

Ex A: VAT 302,500 × 15 / 115 = 39,456.52 → 39,457. Ex B: 118,000 × 8 = 944,000; + 49,567 + 5,000 = 998,567; VAT 130,247.87 → 130,248; deposit 998,567 × 0.3 = 299,570.1 → 299,570, balance the rest 698,997. Ex C: 270,000 + 18,000 + 2,500 delivery = 290,500; VAT 37,891.30 → 37,891; deposit 290,500 × 0.25 = 72,625, balance 217,875. In every row deposit + balance = quoted exactly. The per-part VAT figures are what the finance report gives back for a card refund row of that size (OCC-86); the order's VAT is the total's.

### Cases: happy paths and the request/order status at each step

The status column reads `request: <OccasionRequest.status>` / `order: <Order.status>`. "no order" means no `Order` row exists yet. The order exists from the first `pay` call (§6.1) and uses existing `OrderStatus` values only.

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-01 | estimate | Ex A lines, event D+5 | `POST /v1/customer/occasions/estimate` | `totalHalalas` 302,500; line unit 150,000, line total 300,000; breakdown `line` 300,000 / `delivery` 2,500 / `vat` 39,457; `depositPct` 30, `depositHalalas` 90,750, `balanceHalalas` 211,750; `needsQuote` false | nothing stored (line `id` null) | #121 FR-OCC-02; §5.1 |
| OCC-02 | estimate = cart price | Ex A lines also put in a normal cart | estimate vs `GET /v1/customer/cart` | the estimate's line part (300,000) equals the cart subtotal; VAT uses the same rule | — | §4.1 "`PricingService.priceLine`" |
| OCC-03 | lead time | D0 16:01 | estimate and submit with event D+2 | 409 `DAY_NOT_AVAILABLE`, `details.reason` `PAST_CUTOFF`; D+3 accepted; `GET …/occasions/availability` `earliestDate` = D+3 | no request | §5.1 availability; #124 "earlier dates disabled" |
| OCC-04 | submit, small | Ex A | `POST /v1/customer/occasions` (`Idempotency-Key`) | 201; `quotedHalalas` 302,500 = `estimateHalalas`; `quote` `{carcassUnitHalalas: null, servicesHalalas: 0, deliveryHalalas: 2500}`; `quoteExpiresAt` D+2 09:00 (`2027-03-12T06:00:00.000Z`) | request: `quoted`, `reviewReason` null; no order | #121 AC 1 (auto-quote); §3 review rule |
| OCC-05 | accept | after OCC-04 | `POST /v1/customer/occasions/:id/accept-quote` | unchanged 302,500 | request: `accepted`; `allowedActions` has `pay_deposit`, `pay_full`, `cancel`; no order | #121 AC 1 |
| OCC-06 | deposit start | after OCC-05 | `POST /v1/customer/occasions/:id/pay {part: deposit, method: mada}` | one `Payment` 90,750 `initiated`, `orderId` set, `occasion_part` `deposit`; order `totalHalalas` 302,500, `vatHalalas` 39,457, `deliveryFeeHalalas` 2,500, `serviceFeeHalalas` 0, `orderType` `occasion`, `occasionRequestId` set; `paidHalalas` 0; 2 carcasses held on D+5 | request: `accepted` (deposit part `pending`); order: `pending_payment`, `expiresAt` null | §6.1; #121 "capacity reserved" |
| OCC-07 | deposit captured | webhook `captured` for OCC-06 | fake provider webhook | payment `captured` 90,750; 1 ledger `capture` 90,750; order `paidHalalas` 90,750 (not 302,500, §6.2) | request: `deposit_paid`, `balanceOpensAt` = capture time, `balanceDueAt` `2027-03-13T21:00:00.000Z`; order: `confirmed` | #121 AC 1; §6.1, §13 |
| OCC-08 | balance | after OCC-07 | `pay {part: balance, method: mada}` + webhook | 2nd payment 211,750 captured (`occasion_part` `balance`); 2 ledger captures adding to 302,500 = `quotedHalalas` = order total; `paidHalalas` 302,500 | request: `scheduled`; order: `confirmed` (no transition, §6.1) | #122 AC "deposit + balance = quoted total" |
| OCC-09 | full payment | Ex A accepted | `pay {part: full}` + webhook | 1 payment 302,500 (`occasion_part` `full`); 1 ledger capture; `payments[]` = `[full]` | request: `scheduled`; order: `pending_payment` → `confirmed` | #122 "or all at once"; §3 |
| OCC-10 | fulfilment | after OCC-08 | V1: confirmed → preparing → ready → picked_up → out_for_delivery → delivered | money unchanged; points once (`earn:<orderId>`): 3,000 (items only) | request: `fulfilled`; order: `delivered` | §3 `fulfilled` on order event |
| OCC-11 | pickup | Ex A with pickup (delivery 0 → total 300,000, VAT 39,130, deposit 90,000, balance 210,000) | as OCC-06…08, then ready → collected | 300,000 captured over 2 payments; points 3,000 | request: `fulfilled`; order: `collected` | pickup path |
| OCC-12 | large → quote | Ex B | submit | `estimateHalalas` 1,106,500 (8 × 138,000 + delivery 2,500, manager 2026-12-24); `quotedHalalas` null; `quote` null | request: `needs_quote`, `reviewReason` `carcasses`; no order | #121 AC 2; §3 review rule |
| OCC-13 | admin quote | after OCC-12 | `POST /v1/admin/occasions/:id/quote {carcassUnitHalalas: 118000, servicesHalalas: 49567, deliveryHalalas: 5000, note}` | `quotedHalalas` 998,567, `vatHalalas` 130,248, deposit 299,570, balance 698,997; lines `unitPriceHalalas` 118,000, `estimateUnitPriceHalalas` 138,000 | request: `quoted`; customer gets 1 `occasion_quoted`; audit `occasions.request.quoted` | #121 AC 2; #123 AC; §4.2 |
| OCC-14 | large accept + pay | after OCC-13 | accept, deposit, balance | 299,570 + 698,997 = 998,567 = order total (items 944,000 + delivery 5,000 + service fee 49,567, §6.6) | request: `scheduled`; order: `confirmed` | #121 AC 2; #122 AC |
| OCC-15 | quote expiry | OCC-04 at D0 09:00 | clock D+2 09:01: accept → then run `occasion-quote-expiry` → accept again | 0 | 1st accept: 409 `OCCASION_QUOTE_EXPIRED`; after the job: request `expired`, 1 `occasion_expired`; accept again: 409 `OCCASION_QUOTE_EXPIRED`; `request-change` → `needs_quote` | #121 AC 3; §3, §5.1 |
| OCC-16 | quote expiry boundary | as OCC-15 | accept at D+2 08:59:59.999, and (fresh request) at exactly D+2 09:00:00.000 | 0 | first: `accepted`; at `quoteExpiresAt`: 409 `OCCASION_QUOTE_EXPIRED` ("`now ≥ quoteExpiresAt`", §5.1) | #121 AC 3 edge |
| OCC-17a | cook line: money and pickup (now) | Ex C (`depositPct` 25, #126 merged) | submit (delivery) → accept → deposit → `POST …/:id/balance-cod`; also submit Ex C with pickup | 72,625 card + 217,875 cash = 290,500; VAT 37,891; order item unit 96,000 × 3 (§6.6), `codHalalas` 217,875; pickup: 0 | order line carries `cookDishId`; request `scheduled`. Pickup with a cook dish → 422 `FULFILMENT_NOT_SUPPORTED` (manager, 2026-12-23) | §4.1, §6.6; kit §4.2 |
| OCC-17b | cook line: kitchen side | OCC-17a (deposit captured, balance by COD) | admin start-preparing and meat-sent; K1 user received, cooking, ready; admin assigns the courier; shipment `picked_up` → `in_transit` → `delivered` | unchanged; the shipment carries 217,875 cash | 1 cooking job `assigned` K1 when the order turns `confirmed` (kit D-5), quantity 3, its `occasionTypeName` `{ar, en}` the request's occasion type on the admin and kitchen views; 1 customer shipment from K1 (`pickupPoint.kind` kitchen); job `picked_up`; order `delivered`; request `scheduled` → `fulfilled` | kit §3, §6 |
| OCC-18 | capacity | 19 carcasses already held on D+5 (`carcassesPerDay` 20) | first `pay {deposit}` for Ex A (2 carcasses) | nothing charged: no payment, no order | 409 `DAY_FULL`; request stays `accepted` | §5.1 pay errors; DoD "can't be oversold" |
| OCC-19 | capacity race | 18 held; A and B each make a first `pay` for 2 carcasses in parallel | two parallel `pay` calls | exactly one order and one payment; the loser is charged nothing (no refund needed) | winner: order `pending_payment`, request `accepted`; loser: 409 `DAY_FULL`, request `accepted` | §13; DoD "two parallel e2e requests" |

### Cases: cancellation at every stage

There is no forfeit: before `preparing` everything paid is refunded (§3, §12). The customer cancels with `POST /v1/customer/occasions/:id/cancel {reason?, refundTo?}` (works with only the `occasions` flag) or the existing `POST /v1/customer/orders/:id/cancel`. The admin uses `POST /v1/admin/occasions/:id/reject` before any capture, and `POST /v1/admin/orders/:id/cancel {refundTo, refundHalalas?}` after. All refunds go through `RefundOrderByChoiceUseCase`: a card refund is split over the captured payments **newest first**, one `order_refunds` row per payment touched, each with its own ledger `refund` entry (§6.4).

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-20 | before quote (customer) | OCC-12 (`needs_quote`) | `POST …/occasions/:id/cancel` | 0 paid, 0 refunded | request: `cancelled`, `cancelledBy` customer; no order | §3 "nothing to refund" |
| OCC-21 | after quote, not accepted | OCC-04 | customer cancel | 0 / 0; `refundOnCancelHalalas` 0 before | request: `cancelled`; accept afterwards → 409 `OCCASION_ACTION_NOT_ALLOWED` | §3 |
| OCC-22 | deposit initiated, not captured | OCC-06 | customer cancel; then a late webhook `captured` | cancel refunds 0; the late capture 90,750 is refunded whole (`Refund` reason `late_capture` + ledger refund 90,750) | request: `cancelled`; order: `pending_payment` → `cancelled`; 2 carcasses released | §4.4 Ex A; §6.1 late captures |
| OCC-23 | after deposit (customer) | OCC-07, order `confirmed` | `GET /v1/customer/orders/:id/cancellation-quote`, then cancel `{refundTo: card}` | `refundOnCancelHalalas` 90,750; 1 `order_refunds` row 90,750 on the deposit payment; ledger capture 90,750, refund 90,750; net 0 | request: `cancelled`; order: `cancelled`; 2 carcasses released (job `occasion-release`, once) | §4.4 Ex A; §6.4 |
| OCC-25 | after balance (customer) | OCC-08 | cancellation-quote, then cancel `{refundTo: card}` | refundable 302,500; 2 rows: 211,750 → balance payment, then 90,750 → deposit payment; 2 ledger refunds adding to 302,500; net 0 | request: `cancelled`; order: `cancelled`; capacity released | **#122 AC** "a refund covers both payments"; §6.4 |
| OCC-26 | after balance, to wallet | OCC-08 | cancel `{refundTo: wallet}` | wallet +302,500 in one `order_refund` movement; 0 card refunds; ledger still 2 captures | as OCC-25 | §4.4 Ex A |
| OCC-27 | after full payment | OCC-09 | customer cancel | 1 card refund row 302,500 on the full payment | request/order `cancelled` | full-pay path |
| OCC-28 | after preparing (customer) | OCC-08, V1 moved to `preparing` | customer cancel (occasions and orders routes) | 0 refunded; `refundOnCancelHalalas` null | 409 `CANCEL_NOT_ALLOWED`; request `scheduled`, order `preparing` | §5.1; `order-state-machine.ts:79-92` |
| OCC-29 | after preparing (admin, full) | as OCC-28 | admin order cancel `{refundTo: card}`, no `refundHalalas` | 302,500: 211,750 balance + 90,750 deposit; carcasses **not** released | request: `cancelled` (`cancelledBy` admin); order: `cancelled` | §3 order event; §6.4 capacity |
| OCC-30 | after dispatch (admin, partial) | Ex B after OCC-14, order `out_for_delivery` | admin cancel `{refundTo: card, refundHalalas: 500000}` | 500,000 on the balance payment (698,997 captured), 0 on the deposit; `refundableHalalas` left 498,567; balance part `refundedHalalas` 500,000 | request: `cancelled`; order: `cancelled`; carcasses not released | §4.4 Ex B; newest payment first |
| OCC-31 | admin over-refund | Ex B as OCC-30, before its cancel | admin cancel `{refundTo: card, refundHalalas: 998568}` | 0 | 422 `REFUND_EXCEEDS_PAID`; nothing moves | §4.4 Ex B |
| OCC-32 | admin cancel before deposit | OCC-13 (`quoted`); then OCC-06 (deposit `initiated`); then OCC-07 (another request, deposit captured) | `POST /v1/admin/occasions/:id/reject {reason}` | 0 kept: with the deposit `initiated`, a late capture of 90,750 is refunded in full to the same card (`late_capture`, one ledger refund) | from `quoted`: request `cancelled`, `cancelledBy` admin, `cancelReason`; 1 `occasion_rejected`. With the deposit `initiated` (#858): reject succeeds, request `cancelled`, the order `cancelled` first. After the capture (`deposit_paid`) → 409 `OCCASION_ACTION_NOT_ALLOWED` `details {status: deposit_paid, action: reject}` | §5.2 reject |
| OCC-33 | after delivery | OCC-10 | occasions cancel; customer order cancel; admin order cancel | 0 | 409 each: occasions cancel `OCCASION_ACTION_NOT_ALLOWED`, `POST /v1/customer/orders/:id/cancel` `CANCEL_NOT_ALLOWED`, `POST /v1/admin/orders/:id/cancel` `ORDER_TRANSITION_NOT_ALLOWED` (no `delivered → cancelled` row) | state machine |
| OCC-34 | refund after a return → points | OCC-08 (paid in full), `out_for_delivery` → `delivery_failed` → `returned` (admin), then `POST /v1/admin/orders/:id/refund {refundTo: card}` (whole) | — | 302,500 to the card: 211,750 on the balance, then 90,750 on the deposit; no points earned (never delivered), so none taken back | order stays `returned`; request `cancelled` (`cancelledBy` admin), the 2 carcasses stay counted (faf3f710) | loyalty: points only on delivery; §3 return line |

### Cases: balance options, unpaid balance, timeout

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-35 | balance by COD, allowed | baseline COD; OCC-07 | `POST /v1/customer/occasions/:id/balance-cod`; V1 prepares (allowed: covered by the cash part, §6.3); deliver; courier collects | order `codHalalas` = `cashToCollectHalalas` 211,750; cash 211,750 collected; deposit 90,750 card; `paidHalalas` 302,500 after delivery | request `scheduled` (`balanceMethod` `cod`) → `fulfilled`; order `delivered` | #122 "COD for the balance only"; §6.2 |
| OCC-36 | balance by COD, not allowed | `occasion` removed from `codAllowedOrderTypes` (and, separately, `codMaxOrderHalalas` 200,000 < 211,750) | `balance-cod` | 0 | 422 `PAYMENT_METHOD_NOT_AVAILABLE`; request `deposit_paid`; `paymentMethods` without `cod` | §4.3, §5.1 |
| OCC-37 | COD deposit refused | baseline | `pay {part: deposit, method: cod}` | 0 | 400 `VALIDATION_FAILED` on `method` (only `mada`/`card`); only the balance may be cash | §5.1 pay body |
| OCC-38 | balance unpaid at due date | OCC-07; clock D+4 00:01 | run `occasion-balance-due`; V1 and admin start preparing | 0 | `balanceOverdue` true in the admin list and counts; 1 `occasion_balance_overdue` (push + SMS); `balance_overdue` timeline row; start-preparing → 409 `OCCASION_BALANCE_UNPAID`; order stays `confirmed`, nothing auto-cancels | §6.3 |
| OCC-39 | balance-due boundaries | OCC-07 | job at D+2 23:59, D+3 00:00, D+3 23:59, D+4 00:00 | — | D+2 23:59: nothing; D+3 00:00 (`balanceDueAt` − 24 h): 1 `occasion_balance_due` (push + SMS); D+3 23:59: no overdue; D+4 00:00: overdue as OCC-38; a rerun sends nothing twice | §6.3, §10 `runOnce` |
| OCC-40 | payment timeout never cancels | OCC-07; balance payment `initiated` and abandoned | clock +16 min (window 15 min, `orders/domain/payment-window.constants.ts:2`); run the order-expiry job | deposit 90,750 still captured; no refund | order stays `confirmed`, `expiresAt` null; request `deposit_paid` | §6.1 "never cancels an occasion order" |
| OCC-41 | abandoned deposit session | OCC-06 abandoned | +16 min: order-expiry job; +5 min: `pay {deposit}` again, then at once `pay {deposit, mada}` and `pay {deposit, card}`; then clock D+2 09:00 + 15 min after the last attempt: `occasion-quote-expiry` | 0 captured; the retry reuses the same order (new payment); within 10 min the same part and method → 200 with the same `initiated` payment (no new row, no new provider session), another method → 409 `PAYMENT_IN_PROGRESS` (`details.paymentId` = the open attempt) | after the order job: order `pending_payment`, carcasses held, request `accepted`; at quote expiry (no attempt younger than 15 min): request `expired`, order `cancelled`, 2 carcasses released, 1 `occasion_expired` | §3 expiry row; §6.1 |
| OCC-42 | reminders | OCC-08 (event D+5) | `occasion-reminders` at D+2 09:00 and D+4 09:00 | — | D+2: 1 `occasion_reminder_d3` (push only); D+4: 1 `occasion_reminder_d1` (push + SMS `log`), AR/EN text of §10; none for a `cancelled` request | §10 |

### Cases: idempotency and concurrency

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-50 | double pay, same key | OCC-05 | `pay {deposit}` twice with the same `Idempotency-Key` | 1 payment 90,750, 1 order; the same response twice. Also checked: the two responses are equal, exactly one payment row for the order, the same provider session id (`providerRef`) | request `accepted` | DoD idempotent |
| OCC-51 | same key, other body | OCC-05 | `pay {deposit}` then `pay {full}` with the same key | 1 payment | 2nd: 422 `IDEMPOTENCY_KEY_REUSED` | DoD |
| OCC-52 | double pay, two keys | OCC-06 (initiated) and OCC-07 (captured) | `pay {deposit}` again with a new key, with the same method and with another | 0 new | while initiated (< 10 min): the same method → 200 with the same payment, another method → 409 `PAYMENT_IN_PROGRESS` (`details.paymentId`); after capture: 409 `OCCASION_ACTION_NOT_ALLOWED` (`details.action` `pay_deposit`); 1 deposit payment only | §5.1 pay errors |
| OCC-53 | webhook replay | OCC-07 | replay the same capture webhook (same `eventId`) | still 1 ledger capture 90,750; 1 order | unchanged | `payment_events_provider_event_id_key` |
| OCC-54 | balance overpay | OCC-08 | `pay {balance}` again | 0 | 409 `OCCASION_ACTION_NOT_ALLOWED` (`pay_balance`); ledger captures still 302,500 | deposit + balance = total |
| OCC-55 | double cancel | OCC-25 | the same order cancel twice (same key), then, after the order-events job finishes, occasions cancel again | refunds stay 302,500 total | 1st result replayed; the occasions cancel → 409 `OCCASION_ACTION_NOT_ALLOWED`; the occasions cancel follows the order cancel rule: `Idempotency-Key` required (UUID); the same key and body replay the first result, another body → 422 `IDEMPOTENCY_KEY_REUSED`, missing → 400 `VALIDATION_FAILED` | DoD |
| OCC-56 | cancel vs balance webhook race | OCC-07 with the balance `initiated` | customer cancel and the balance capture in parallel | at the end: captured − refunded = 0 (capture first: one refund of both; cancel first: deposit refunded, the balance refunded whole as `late_capture`) | order `cancelled`; request `cancelled` | lock order then payment; §6.1 |
| OCC-57 | admin money timeline | after OCC-25 | `GET /v1/admin/orders/:id` timeline + `GET /v1/admin/occasions/:id` | order timeline: 2 `payment_captured` (90,750 `occasionPart` deposit, 211,750 balance) and 2 `refund_created`, each **once**; sums equal the ledger and `order_refunds`; the request timeline has status events only, no amounts | — | §6.5 M-1 |
| OCC-58 | finance reports, returned order | OCC-34's returned order, refunded in full on D+6; another order cancelled before delivery (OCC-25) | VAT report D0 … D+6 | the returned order is in neither column: output VAT 0, refunded 0, refunded VAT 0, net 0 (finance counts only delivered or collected orders); payment ledger: captures 302,500, refunds 302,500, net 0. The cancelled order is in neither column either | — | `finance/application/get-vat-report.use-case.ts` |

### Cases: roles, flag, 1.0 compat

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-60 | other customer | A's request after OCC-07 | B: GET detail, accept, pay, cancel (request and order) | 0 | 404 `NOT_FOUND` on each | §2 |
| OCC-61 | customer and staff without area | — | A: `GET /v1/admin/occasions`, `POST …/quote`; S: queue/quote (`orders`), `GET/PUT …/settings` (`settings`) | — | A: 403; S: 403 `PERMISSION_DENIED` | §2 |
| OCC-62 | vendor | V1 (platform vendor) is the order's store | V1: admin occasion routes → 403; V1 sees the order (`orderType occasion`) and moves it through normal states | — | 403 / 200 | DoD roles; §1 |
| OCC-63 | other vendor | V2 | V2: GET/transition V1's occasion order | — | 404 | DoD roles |
| OCC-64 | deactivated | D has a `quoted` request; D deactivated | D: any occasion route | 0 | 403 `ACCOUNT_DISABLED` (manager, 2026-12-24) | DoD roles |
| OCC-65 | flag off, customer | `occasions` off | types, products, availability, estimate, submit, list, detail, accept, request-change, pay, balance-cod, cancel | 0 | 404 `FEATURE_DISABLED`, `details.feature` `occasions`, on every route | §2 |
| OCC-66 | flag off, admin + settings | `occasions` off | admin queue/counts/detail/quote/reject; `GET`/`PUT /v1/admin/occasions/settings`; `GET /v1/public/settings/client` | — | admin routes 404 `FEATURE_DISABLED`; settings 200; `features.occasions` false; the `productIds` products stay visible in the catalog | §2 |
| OCC-67 | flag off, live order | OCC-08 done, then flag off | customer `GET /v1/customer/orders/:id`; customer/admin order cancel; run the three occasion jobs | refund 302,500 through the orders routes as OCC-25 | order readable; jobs still run (reminders, balance due) | §2 "jobs run whatever the flag" |
| OCC-68 | 1.0 compat, order parse | OCC-08 | `GET /v1/customer/orders` and detail through the 1.0 response schema (Part 1 contract test) | totals as Ex A | `status` an existing `OrderStatus`; `orderType` `occasion` already in 1.0; new fields additive only (`occasionRequestId`, `serviceFeeHalalas`, `paidHalalas`, `cashToCollectHalalas`, `adha` and `cookingJob` (null on an ordinary order), payment `occasionPart`) | §7, §11 |
| OCC-69 | 1.0 compat, flags off | all three flags off | every endpoint 1.0 calls (`part-1-contract.e2e-spec.ts`) | — | identical to develop before Part 3 apart from §11's additive fields (`features` keys false, order fields 0/null, `occasionPart` null) | §11 |
| OCC-70 | action = GET | after each POST in OCC-04…OCC-32 | compare the POST body with the next GET (customer and admin) | equal | equal | conventions ("every action answers the next GET"); DoD K-1/K-2 |

### UI checks (staging)

| Id | Stage | Setup | Action | Expected money (halalas → shown as SAR) | Expected status | Proves |
|---|---|---|---|---|---|---|
| OCC-80 | dashboard queue | OCC-12, OCC-04 | `/admin/occasions` | Ex B shows the estimate 11,065.00; `needs_quote` first | AR/EN labels of §3 (بانتظار التسعير / Awaiting quote …) | #123 |
| OCC-81 | dashboard quote | OCC-12 | quote editor with the 3 fields → send | total 9,985.67 SAR, VAT 1,302.48, deposit 2,995.70, balance 6,989.97 (all from the API, not computed in the browser) | `quoted`; notification sent | #123 AC; "clients compute nothing" |
| OCC-82 | dashboard payment status | OCC-07, OCC-08, OCC-25 | detail | deposit/balance `paid`/`refunded`; link to the order | — | #123 |
| OCC-83 | mobile wizard | D0 16:01 | date picker | D+2 disabled, D+3 enabled (`earliestDate`) | — | #124 AC 1 |
| OCC-84 | mobile full flow | staging | wizard → submit Ex B → admin quote → accept → deposit → balance → tracking | 2,995.70 + 6,989.97 = 9,985.67 SAR | statuses as OCC-12…14 | #124 AC 2 |
| OCC-85 | clients, flag off | `occasions` off | home, Services tab, CMS link `occasions`, dashboard nav | — | no entry point, count or badge | §2; DoD L-7 |
| OCC-86 | complaint after delivery → refund | OCC-10 delivered on D+5 (3,000 points); flag `complaints` on; the customer `POST /v1/customer/orders/:id/complaints {type: product_quality, description}` | D+6: `POST /v1/admin/complaints/:id/resolve {refundHalalas: 302500, destination: card, replyToCustomer}` | 302,500 to the card: 211,750 on the balance, then 90,750 on the deposit; the 3,000 points taken back once (`reversal:refund:<refundId>`); VAT report: output VAT 39,457 on D+5, given back on D+6 per row 27,620 (211,750) + 11,837 (90,750) = 39,457; net 0 | order stays `delivered`; complaint resolved | the Part 2 complaints path (no new route); loyalty reversal; `get-vat-report.use-case.ts` |

### Risks the current code already shows (each needs a test above to fail first)

1. `refunds/application/read-refundable.use-case.ts:33` reads only `payments.latest(order.id)`, and `refunds/domain/refundable-of.ts:14,19` takes **one** payment. Unchanged, OCC-25 would refund only the balance (211,750) and lose the 90,750 deposit. Contract fix: `capturedOfOrder`, split newest first (§6.4).
2. `orders/domain/order-paid-parts.ts:28-39` treats the whole non-wallet rest as card-paid once the order leaves `pending_payment`. After only the deposit (OCC-07) it would report 302,500 paid instead of 90,750 (OCC-57). Contract fix: card part = Σ captured payments, plus `codHalalas` (§6.2).
3. `prisma/models/payments.prisma` `Payment` has no part field. Contract fix: payments target the order, with `occasion_part` (§6.1, migration `20261223000400`); the one-target check is unchanged.
4. `orders/domain/initial-status-for.ts:9-11` and `create-order.use-case.ts:59-62` give an online order `expiresAt` +15 min, so the expiry job would cancel it (OCC-40/41). Contract fix: `paymentWindow: 'none'` → `expiresAt: null` (§6.1).
5. `orders/domain/price-order.ts:20-35` has no service fee, so Ex B's 49,567 cannot land on the order. Contract fix: `serviceFee`, lines at the quoted unit price, `orders_total_check` re-created (§6.1, §6.6, §8). OCC-14 checks total = 998,567.
6. `EnsurePaymentSessionUseCase` refuses orders with `expiresAt: null` or past `pending_payment` (every balance payment); the contract opens the session in occasions (§6.1). OCC-08 fails if the balance goes through it.
7. `settings/feature-flags.constants.ts:7-19` has no `occasions`/`kitchens`/`adha` yet (the day-1 flags PR).

### Decided by the manager (2026-12-23)

1. **Points base** (OCC-10, OCC-86, Ex table): items only, as the code does. Ex A earns 3,000 and Ex B 9,440.
2. **Accept on an `expired` request** (OCC-15): 409 `OCCASION_QUOTE_EXPIRED`.
3. **`Idempotency-Key` on `POST …/occasions/:id/cancel`** (OCC-55): the same rule as the order cancel. It is required (UUID); the same key and body replay the first result; another body gets 422 `IDEMPOTENCY_KEY_REUSED`.
4. **Cook dish on an occasion** (OCC-17, Ex C): delivery only; pickup gets 422 `FULFILMENT_NOT_SUPPORTED`. Ex C is now a delivery (290,500). API-1 updates the contract to match.
5. **2026-12-24.**
   - OCC-34, OCC-58 (option B): the setup is `out_for_delivery` → `delivery_failed` → `returned` (admin), then `POST /v1/admin/orders/:id/refund {refundTo: card}` in full. A returned order earned no points and is in no VAT column.
   - OCC-86 (new): a refund after delivery goes through the Part 2 complaints path (a complaint, then the admin resolves it with a refund), with no new route; it carries the 3,000 points reversal and the VAT given back.
   - OCC-17: split; OCC-17a (money, pickup refusal) is tested now, OCC-17b (cooking job, kitchen shipment) is tested since #127 (#851).
   - OCC-41/52 (contract §6.1, 1a5f38de): a retry inside the 10-minute window with the same part and method reuses the open attempt (200, same payment, no new row); another method or part → 409 `PAYMENT_IN_PROGRESS` with `details.paymentId`.
   - OCC-32 (#858): reject is accepted on an `accepted` request whose deposit is still `initiated`: it cancels the order first, and a capture that arrives later is refunded in full to the same card (late capture). Once the deposit is captured it is refused (409 `OCCASION_ACTION_NOT_ALLOWED`).
   - OCC-50: a replay with the same key returns the stored response (API-1 fixes `pay`); one payment row, one provider session.
   - OCC-55: the occasions cancel is checked after the order-events job finishes.
   - OCC-33: three codes, one per route (`OCCASION_ACTION_NOT_ALLOWED`, `CANCEL_NOT_ALLOWED`, `ORDER_TRANSITION_NOT_ALLOWED`), all 409.
   - OCC-12, OCC-80: the Ex B estimate includes the delivery fee: 1,106,500 (API-1 fixes the contract).
   - OCC-64: a deactivated customer gets 403 `ACCOUNT_DISABLED`.

## Cooking and kitchens (KIT)

Cooking through contracted kitchens: the cook option priced on the order line (#126), automatic assignment and kitchen capacity (#127), the cooking job's own status machine with "ready means a shipment from the kitchen" (#127), the kitchen board and admin screens (#128), the mobile flow (#129), and the end-to-end journey (#136, `services/api/test/journeys/`). Binding decisions: playbook §3 and contract `docs/contracts/v11-part3/kitchens.md` (cited as §n / D-n). All paths are under `/v1`.

### How the cases run

- **Frozen time**, as in SCH-QA-1: the shared `CLOCK` is a `FixedClock` per case. D0 = **2027-03-10** (Wednesday), Riyadh (UTC+3). Default clock D0 09:00.
- **Money arithmetic, today's code (it does not change in Part 3, except for the cook extra):**
  - Prices include VAT. VAT = round half up of `total × 15 / 115` (`common/money/vat.constants.ts:7`, `common/money/money.ts:95-112`, applied in `cart/domain/price-cart.ts:77-80` and `orders/domain/price-order.ts:42-45`). In integers: `floor((2·h·15 + 115) / 230)`.
  - 15/115 reduces to 3/23. The denominator is odd, so an exact half never happens and "half up" never decides a case. The VAT is the nearest halala.
  - Unit = size + cutting extra + packaging extra + cook extra (§4). Line = unit × quantity: **the cook extra is per unit** and is multiplied by the quantity; breakdown `{kind:'cook', optionId: dishId, amount}` (§4). Subtotal = Σ unit × qty. Total = subtotal − coupon − points + delivery fee (`price-order.ts:35`). VAT is reported, never added.
  - COD to collect on a shipment = order total − wallet part held (`delivery/application/ensure-order-shipment.use-case.ts:61-64`).
  - Customer cancellation fee = 0 (`refunds/application/quote-order-cancellation.use-case.ts:34`). A refund is everything still refundable, or an admin's `refundHalalas` (`refunds/api/dto/admin-cancel-order.dto.ts:50`, `refunds/application/cancel-order.use-case.ts:19-26`, `refunds/domain/refundable-of.ts`). With `refundTo: card`, the card takes as much as it can and the rest goes to the wallet (`refunds/domain/split-refund.ts`).
- **Baseline settings** (written to the operations settings row before each case, restored at the end):

  | Setting | Value |
  |---|---|
  | flags | `kitchens` on (all other flags as staging) |
  | cut-off cooked | 14:00 + 0 days (the default is 18:00 + 1, `prisma/migrations/20261126100000_operations_settings/migration.sql:69`, §7, so the suite writes it) |
  | delivery fee | 2,500 (the default is 0, `:72`, so the suite writes it to make VAT visible). M-D/M-E write 1,500, as in contract §4.1. |
  | default capacity | 40 orders a day for vendor J (Jazlah), `day_capacities`, unchanged (§5.5) |
  | `cookingAssignLeadMinutes` | 420 (default, §2.2) |
  | COD | on, no cap; `cooked` is in the allowed order types (`:71`) |
  | coupon, points | none, unless a case says so |

- **Fixtures.** Vendor **J** = Jazlah (platform). Vendor **V** = another vendor. Zone **Z1** holds the customer's address A1. Zone **Z2** does not. Zone **Z3** is served by no kitchen.

  Capacity unit (§2.1, §2.2): **dishes**, i.e. the sum of the job's item quantities per Riyadh day. One job per order (D-1).

  | Kitchen | Zones | Daily capacity (dishes) | Distance to A1 | Status | Cooks |
  |---|---|---|---|---|---|
  | K1 | Z1 | 2 | 3 km | `active` | Dm, Dp, Dk |
  | K2 | Z1 | 2 | 8 km | `active` | Dm, Dp, Dk |
  | K3 | Z2 | 5 | 2 km | `active` | Dm, Dp, Dk |
  | K4 | Z1 | 5 | 1 km | **`paused`** | Dm, Dp, Dk |

  | Dish | Serves | `costHalalas` (reports only) |
  |---|---|---|
  | Dm mandi | 4 | 15,000 |
  | Dp mandi, 5 people | 5 | 12,000 |
  | Dk كبسة | 6 | 9,000 |

  | Product | Owner | `orderType` | Price | Cook options (`PUT /admin/products/:id/cooking`) |
  |---|---|---|---|---|
  | P1 Naimi carcass, size S | J | `ready_meat` | 120,000 | Dm `extraPriceHalalas` **25,000** |
  | P2 "mandi, 5 people" | J | `cooked`, `dishId=Dp` (D-7) | 34,900 | none (a `cooked` product takes none, §5.4) |
  | P3 carcass | V | `ready_meat` | 90,000 | none: `COOKING_PLATFORM_ONLY` (422) |
  | P4 «مندي لحم — صحن» (contract ex. A) | J | `cooked`, `dishId=Dm` | 18,000 | none |
  | P5 Jazlah product (contract ex. B) | J | `ready_meat` | 12,500 | Dk 6,000 |

- **Worked money examples** (each one is checked in the cart, order, payment, ledger, refund and admin timeline; DoD M-1). VAT = `floor((30·total + 115) / 230)`, checked in python.

  | Ex | Cart | Unit | Subtotal | Fee | Total | VAT | Paid |
  |---|---|---|---|---|---|---|---|
  | M-A | P1 + Dm × 1, COD | 120,000 + 25,000 = 145,000 | 145,000 | 2,500 | 147,500 | 2,212,500/115 = 19,239.13 → **19,239** | COD 147,500 at delivery |
  | M-B | P2 × 2, mada | 34,900 | 69,800 | 2,500 | 72,300 | 1,084,500/115 = 9,430.43 → **9,430** | card captured 72,300 |
  | M-C | P1 + Dm × 2, wallet 50,000 + card | 145,000 | 290,000 | 2,500 | 292,500 | 4,387,500/115 = 38,152.17 → **38,152** | wallet 50,000 + card 242,500 |
  | M-D | P4 × 2, card (§4.1 A) | 18,000 | 36,000 | 1,500 | 37,500 | 562,500/115 = 4,891.30 → **4,891** | card 37,500 |
  | M-E | P5 + Dk × 4, 2,000 points + wallet 10,000 + card (§4.1 B; `loyalty` on) | 12,500 + 6,000 = 18,500 | 74,000 (cook 24,000); points −2,000 (cap 37,000) | 1,500 | 73,500 | 1,102,500/115 = 9,586.96 → **9,587** | wallet 10,000 + card 63,500 |

- **Status mapping** (§3, D-4, D-5). No new `OrderStatus` value.
  - The job is created when the order becomes `confirmed`, in the same transaction, and auto-assigned at once: `assigned`, or `unassigned` + admin alert if no kitchen fits. Never before confirmation.
  - Jazlah's usual `POST /vendor|admin/orders/:id/start-preparing` (order → `preparing`) moves the job `assigned` → `meat_preparing`.
  - The order stays `preparing` through `meat_sent`, `received`, `cooking`.
  - The kitchen's `ready` moves the order to `ready` (actor `kitchen`) and creates the customer shipment from the kitchen. Vendor/admin `mark-ready` on a cooking order: `ORDER_READY_BY_KITCHEN` (409).
  - After that the customer shipment drives the order as today (`delivery/domain/order-status-for-shipment.ts`); the job becomes `picked_up` with it and stays there.
  - The meat leg J → kitchen is **not** a `shipments` row (D-3): it lives on the job (`meatCourier`). The only shipment is the customer's, from the kitchen.

### Cooking job status machine (every transition, §3)

Each row is a test. The same move from any other status is a negative test answering `COOKING_JOB_TRANSITION_NOT_ALLOWED` (409, `details: {status, action}`); by another audience it answers 403, and by another kitchen's user 404 `NOT_FOUND` (D7).

| From | Action | To | Who may do it | Side effect |
|---|---|---|---|---|
| — | order → `confirmed` | `assigned` (auto) or `unassigned` | system | same transaction; `assignedBy=auto`, the kitchen's day load booked by the job's `quantity`; if no candidate: `kitchenId` null + alert (§7) |
| `unassigned` | `POST /admin/cooking-jobs/:id/assign {kitchenId}` | `assigned`, or `meat_preparing` if the order is already `preparing` | admin (`kitchens` area) | `assignedBy=admin`; load booked; errors `KITCHEN_PAUSED` 409, `KITCHEN_ZONE_NOT_SERVED` 422, `KITCHEN_DISH_NOT_COOKED` 422, `KITCHEN_FULL` 409 |
| `assigned`, `meat_preparing` | same `assign` (reassign) | same status, other kitchen | admin | load moves; `kitchen.job.updated` to the old kitchen, `kitchen.job.assigned` to the new. From `meat_sent` on: 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED` |
| `assigned` | order → `preparing` (Jazlah `start-preparing`) | `meat_preparing` | system | `meatPreparingAt` |
| `meat_preparing` | `POST /admin/cooking-jobs/:id/meat-sent {courierName, courierPhone}` | `meat_sent` | admin | Jazlah's driver recorded on the job; no shipment row (D-3) |
| `meat_sent` | `POST /kitchen/jobs/:id/received` | `received` | the assigned kitchen's user | `meatReceivedAt` |
| `received` | `POST /kitchen/jobs/:id/cooking` | `cooking` | the assigned kitchen's user | `cookingAt` |
| `meat_sent` | `POST /kitchen/jobs/:id/start` | `cooking` | the assigned kitchen's user | `meatReceivedAt` = `cookingAt` |
| `cooking` | `POST /kitchen/jobs/:id/ready` | `ready` | the assigned kitchen's user | order → `ready`; customer shipment created, pickup = the kitchen (§6) |
| `ready` | `POST /kitchen/jobs/:id/request-courier` | `ready` | the assigned kitchen's user | ops request + `admin:orders` alert; re-dispatch if `dispatchedAt` null; no second shipment |
| `ready` | shipment → `picked_up` | `picked_up` | system | `pickedUpAt`; order → `picked_up` |
| `picked_up` | order → `out_for_delivery` / `delivered` / `delivery_failed` / `returned` / cancel | `picked_up` | system | `deliveredAt` on delivered; nothing else changes |
| any but `picked_up` | order → `cancelled` | `cancelled` | system | day load freed at every stage; `kitchen.job.updated` |
| `unassigned` … `meat_preparing` | `POST /admin/cooking-jobs/:id/reschedule {date}` (§5.7) | same | admin | `dueAt`/`dueDate` and load move; its kitchen has room on the new day → it stays; its kitchen full → another kitchen serving the zone and cooking the dishes with room takes it (D2, D3); none → 409 `DAY_FULL`, status and loads unchanged. A reschedule never makes a job `unassigned` (D10) |
| `meat_sent` … `cooking` | `POST /admin/cooking-jobs/:id/reschedule {date}` | same | admin | `dueAt` moves; the kitchen keeps the job, load booked even over capacity |

### Cases: journey (#136, `services/api/test/journeys/cooking.e2e-spec.ts`)

Example M-A, customer at A1, delivery on D0, placed at D0 10:00.

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status (job / order / shipment) | Proves |
|---|---|---|---|---|---|---|
| KIT-J01 | product | baseline | `GET /v1/public/products/P1` | `cookOptions: [{dishId: Dm, extraPriceHalalas: 25,000, servesPeople: 4}]`; `cookAvailability.earliestDate` D0, `sameDayCutoff` "14:00"; `cookReadyDate` D0 | — | #126 cook option, #129, §5.5 |
| KIT-J02 | cart | — | `POST /v1/customer/cart/items` P1, size S, `cookDishId=Dm`, qty 1 | line unit 145,000, breakdown size 120,000 + cook 25,000; subtotal 145,000, fee 2,500, total 147,500, VAT 19,239 | cart and line `orderType: cooked`, line `cook: {id: Dm, name}`; `canCheckout` true | #126 priceLine + `cookDishId`, §4.2 |
| KIT-J03 | days | D0 10:00 | `GET /checkout/days?method=delivery` | — | D0 available (cooked 14:00 + 0; K1 has room for 1) | §5.5 checkout days |
| KIT-J04 | place | COD | `POST /v1/customer/orders`, then admin `POST /v1/admin/orders/:id/accept` (D5: `cod_confirmation` stays `review`) | order subtotal 145,000, deliveryFee 2,500, total 147,500, VAT 19,239; item snapshot `cook` + 25,000 | before the accept: order `new`, no job, list row `hasCookingJob` true; job created at `confirmed` in the same transaction: `assigned` K1, `assignedBy=auto`, `quantity` 1; K1 load D0 = 1 / order `confirmed`, `orderType: cooked` / no shipment; customer `cookingJob.stage` `preparing`, `at` null, `kitchenName` K1 | #127 AC1, D-5 |
| KIT-J05 | kitchen board | K1 user | `GET /v1/kitchen/jobs?from=D0&to=D0` | no price, no dish cost, no COD amount anywhere in the answer | job listed: `boardColumn: new`, item Dm × 1, `servings` 4, `dueAt` = D0 at the delivery `windowStart` (Riyadh, §2.2); no customer name, phone or address; `counts.new` 1 | #128 FR-KDB-01, §5.8 |
| KIT-J06 | meat | vendor J (or admin) | `POST /v1/vendor/orders/:id/start-preparing` | unchanged | `meat_preparing` / `preparing` / none; `meatPreparingAt` set; customer stage `preparing` with `at` | §3 |
| KIT-J07 | meat sent | admin | `POST /v1/admin/cooking-jobs/:id/meat-sent {courierName, courierPhone}` | unchanged | `meat_sent` / `preparing` / **no `shipments` row at all**; `meatCourier` on admin and kitchen answers; customer stage `at_kitchen`; `kitchen.job.updated` in `kitchen:K1` | D-3 |
| KIT-J08 | kitchen | K1 user | `received`, then `cooking` | unchanged | `received`, `cooking` / `preparing` / none; customer stage `at_kitchen` → `cooking` | FR-KDB-02 |
| KIT-J09 | ready | K1 user | `POST /v1/kitchen/jobs/:id/ready` | customer shipment `codAmountHalalas` 147,500 | `ready` / `ready` (actor `kitchen`) / **exactly one** shipment `created`, `pickupPoint {kind: kitchen, id: K1, name: K1 name ar, phone, latitude, longitude, address}`, drop-off A1, vendor J (COD as today, §6) | #127 AC2, D-4 |
| KIT-J10 | listener skip | same order | inspect shipments after J09 | — | no shipment with `pickupPoint.kind=vendor`; `EnsureOrderShipment` found the job and used the kitchen | §6 |
| KIT-J11 | courier | K1 user | `POST /v1/kitchen/jobs/:id/request-courier` | unchanged | job `ready`; ops request recorded, `admin:orders` alerted; no second shipment | §3, #128 |
| KIT-J12 | delivery | admin | `POST /v1/admin/shipments/:id/assign`, then shipment `picked_up` → `in_transit` → `delivered` | cash collection 147,500; VAT handed over 19,239 | `picked_up` (`pickedUpAt`, then `deliveredAt`) / `picked_up` → `out_for_delivery` → `delivered` / `delivered`; KitchenJob `courier` set; `boardColumn: handed_over` | order follows shipment |
| KIT-J13 | reports | admin | read the job's items | `cooking_job_items.dish_cost_halalas` 15,000 (Dm 15,000 × 1), reports only; no kitchen payable and no kitchen ledger line; vendor J's ledger is the same as for a non-cooked order of 147,500. No report shows it in Part 3: it is recorded for finance later (out of scope, manager 2026-12-23) | — | §0, §2.2 |
| KIT-J14 | timeline | admin | order money timeline | each line once: total 147,500, COD 147,500; kinds `cooking_assigned`, `cooking_meat_sent`, `cooking_received`, `cooking_started`, `cooking_ready` with no money lines | — | DoD M-1, §5.6 |

### Cases: pricing (`cookDishId` on the order line)

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-P01 | unit | — | `priceLine` P1 + Dm, qty 2 | unit 145,000, line 290,000 (cook 50,000) | no errors | §4 per-unit extra |
| KIT-P02 | unit | — | `priceLine` P1 with Dk (not P1's option) | 0 | `OPTION_NOT_IN_PRODUCT` (cart 422), once, line zeroed | §4 |
| KIT-P03 | unit | — | admin `PUT /v1/admin/products/P3/cooking`; then P3 + `cookDishId=Dm` | 0 | 422 `COOKING_PLATFORM_ONLY`; the line gets `OPTION_NOT_IN_PRODUCT` | Jazlah products only, §5.4 |
| KIT-P04 | unit | — | P1 without `cookDishId` | unit 120,000 | no errors; existing pricing cases unchanged; `configuration_key` byte-identical | frozen interface, §2.1 |
| KIT-P05 | cart | J02 done; admin `PUT /v1/admin/products/P1/cooking` Dm 30,000 | `GET /v1/customer/cart` | accepted 145,000; new 150,000 | issue `PRICE_CHANGED`, `canCheckout` false | price re-check |
| KIT-P06 | order | M-A placed; extra changed to 30,000 | `GET` order | still 145,000 / 147,500 / 19,239 | — | snapshot |
| KIT-P07 | M-C | wallet 50,000 + card | place, pay | total 292,500, VAT 38,152, wallet held 50,000, card captured 242,500 | job `assigned` K1, `quantity` 2 / `confirmed` | wallet interaction |
| KIT-P08 | parity (not e2e: the shared fixture runs in each app's unit tests) | shared fixture | `docs/frontend/fixtures/pricing-cases.json` with cook cases (extra × qty; cook + cutting + packaging; unknown dish; cook + unavailable size → `SIZE_UNAVAILABLE` first), run by API, dashboard, mobile | same halalas everywhere | — | #129 AC parity, §4 |
| KIT-P09 | order type | P1 + Dm in cart | add plain P1 | cart unchanged: 145,000 | 409 `COOKING_CART_ISOLATED`; the order type of the cook line is `cooked` | D-2, §4.2 |
| KIT-P10 | isolation: cooked into regular | cart = plain P1 (`ready_meat`) | add P2 | cart unchanged: 120,000 | 409 `COOKING_CART_ISOLATED`, `details {cartOrderType: ready_meat, productOrderType: cooked}`, AR/EN message of §5.5 | D-2 |
| KIT-P11 | isolation: regular into cooked | cart = P2 × 1 | add plain P1 | cart unchanged: 34,900 | 409 `COOKING_CART_ISOLATED`, `details {cartOrderType: cooked, productOrderType: ready_meat}` | D-2 |
| KIT-P12 | replace | P10 | resend with `replaceCart: true` | cart = P2 34,900 only | 200; old line gone, fulfilment cleared, one transaction, same store; guest merge with a different type → `replacedPreviousCart: true` | §5.5 #126 `replaceCart` |
| KIT-P13 | pickup | cooking cart | set fulfilment pickup | — | 422 `FULFILMENT_NOT_SUPPORTED` | cooking is delivery only |
| KIT-P14 | two cook lines | own scene: K1 capacity 5 (D4); P2 × 2 + P1 + Dm × 1 (both cooking, store J) | place, card | subtotal 214,800, fee 2,500, total 217,300, VAT 28,343 (3,259,500/115 = 28,343.48) | one job (D-1), 2 items, `quantity` 3 | D-1 |
| KIT-P15 | M-D | P4 × 2, fee 1,500 | place, card | total 37,500, VAT 4,891, card 37,500 | job `quantity` 2, `servings` 8 | §4.1 A |
| KIT-P16 | M-E | own scene: K1 capacity 5 (D4); P5 + Dk × 4, 2,000 points, wallet 10,000, fee 1,500 | place | items 74,000 (cook 24,000), points −2,000, total 73,500, VAT 9,587, wallet 10,000, card 63,500 | job `quantity` 4, `servings` 24 | §4.1 B |
| KIT-P17 | cooked product | P2 × 1, COD, accepted | read the order and its job | 34,900 + 2,500 | order item `cook` null; job item dish = Dp (the product's `dishId`), `quantity` 1; K1 load 1 | API-2: no source field, the dish tells the paths apart |
| KIT-P18 | cook option | M-A, accepted | read the order and its job | as M-A | job item dish = the order item's `cook.id` (Dm) | API-2 |
| KIT-P19 | both in one cart | P2 × 1 + P1 + Dm × 1, COD, accepted | read the order and its job | 34,900 + 145,000 + 2,500 | P2 item `cook` null, P1 item `cook` Dm; one job with dishes Dp and Dm, `quantity` 2 (1 + 1); K1 load 2 | D-2, D-1 |

### Cases: automatic assignment and full capacity

M-B is P2 × 2, so its job is 2 dishes.

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-A01 | nearest | baseline | place M-B at A1 for D+1 | 72,300 | job `assigned` **K1** (in zone, room 2; K4 nearer but `paused`; K3 nearer but out of zone); K1 load D+1 = 2 | §3.1 |
| KIT-A02 | next kitchen | K1 load 2/2 on D+1 | place M-B | 72,300 | job `assigned` **K2** | §3.1 "full → next" |
| KIT-A03 | every kitchen full, address set (D1) | K1 2/2, K2 2/2 on D+1; the cart's delivery address A1 | `GET /checkout/days`, then place for D+1 | nothing captured | D+1 full in the days list; place → 409 `DAY_FULL`; no order, no job | §5.5 days open only if a candidate fits |
| KIT-A20 | every kitchen full, no address yet (D1) | as A03, no delivery address in the cart | `GET /checkout/days`; then set A1 on D+1 and place | nothing captured | D+1 open (the zone is not weighed without an address; K3 has room); place → 409 `DAY_FULL`; no order | §5.5, D1 |
| KIT-A04 | other day | as A03 | place for D+2 | 72,300 | job `assigned` K1 (capacity is per day) | per-day capacity |
| KIT-A05 | quantity counts | K1 1/2, K2 2/2 on D+1; carts with address A1 (D1) | days for an M-B cart; days for an M-A cart | — | M-B (2 dishes): D+1 full; M-A (1 dish): D+1 open, placed → `assigned` K1, load 2/2 | capacity in dishes |
| KIT-A06 | manual rescue | A08's `unassigned` job | admin assign K3; assign K4 | unchanged | 422 `KITCHEN_ZONE_NOT_SERVED`; 409 `KITCHEN_PAUSED`; job stays `unassigned` | §5.7 |
| KIT-A07 | manual into full | K1 full | admin assign K1 | — | 409 `KITCHEN_FULL`, `details {date, remaining: 0}`; job stays `unassigned` | admin cannot oversell |
| KIT-A08 | parallel | K1 full, K2 room 2, D+1 | two customers place M-B at the same instant (`Promise.all`) | both 72,300 captured (days do not reserve load) | one job `assigned` K2, the other `unassigned`; K2 booked 2, never 4; `attention.cookingJobsWithoutKitchen` 1; `summary.noKitchen.count` 1 | DoD "two parallel requests cannot oversell", §5.5 |
| KIT-A09 | parallel admin | K2 room 2; two unassigned M-B jobs | admin assign both to K2 at once | — | one 200, one 409 `KITCHEN_FULL` with `remaining` 0; K2 booked 2 | §5.7 concurrency |
| KIT-A10 | freed | A02, then the K1 job's order cancelled while `assigned` | place another M-B | 72,300 | goes to K1 (the load came back) | release |
| KIT-A11 | address no kitchen | the cart's delivery address in Z3 (D1) | days for a cooking cart; place M-B | nothing captured | every day full; 409 `DAY_FULL` | no candidate |
| KIT-A12 | cut-off | D0 13:59 / 14:01 | days through HTTP for a cooked cart | — | first available D0 / D+1 | TYP-03/04 via HTTP; `orderTypesOf` reads lines (§4.2) |
| KIT-A13 | candidates | A08's `unassigned` job | `GET /v1/admin/cooking-jobs/:id/candidates` | — | K1 `remaining` 0 `available` false; K3 `servesZone` false; K4 `status: paused`; K2 not available after A08; sorted available first, then distance | §5.7 |
| KIT-A14 | reschedule to a day K1 is full | job `assigned` K1 for D+1 (quantity 2); K1 full on D+3, K2 has room (D2) | admin `POST /v1/admin/cooking-jobs/:id/reschedule {date: D+3}` | unchanged | 200 = next GET; job `assigned` K2; K1 load D+1 freed, K2 D+3 +2; order delivery day D+3; audit `kitchens.job.rescheduled` and `kitchens.job.reassigned` (`kitchenId` K2, `fromKitchenId` K1, `assignedBy` auto), same transaction | §3, §5.7, D2 |
| KIT-A21 | reschedule, every kitchen full | job `assigned` K1 for D+1; K1 and K2 full on D+3 (D2) | admin reschedule `{date: D+3}` | unchanged | 409 `DAY_FULL`; job, loads and order unchanged | D2 |
| KIT-A22 | reschedule `meat_preparing` to a full day | job `meat_preparing` K1 on D0 (quantity 2); K1 and K2 full on D+1; then K1 full on D+2, K2 has room (D10) | admin reschedule `{date: D+1}`, then `{date: D+2}` | unchanged | D+1: 409 `DAY_FULL`, job and loads unchanged; D+2: 200, job `meat_preparing` on K2, K1 load D0 freed, K2 D+2 +2, audit `kitchens.job.rescheduled` + `kitchens.job.reassigned` (no audit row after the refused D+1); never `unassigned` | D10 |
| KIT-A15 | reschedule, ordinary move | job `assigned` K1 for D+1 (quantity 2); K1 has room on D+2 | admin reschedule `{date: D+2}` | unchanged | 200 = next GET; same kitchen and status; `dueDate` D+2, `dueAt` = D+2 window start (Riyadh); K1 load D+1 −2, D+2 +2; the order's delivery day and the store's day capacity move to D+2 in the same transaction; audit `kitchens.job.rescheduled` (entity `cooking_job`) and one admin timeline line | §5.7 |
| KIT-A16 | reschedule after the meat left | job `meat_sent`, then `received`, then `cooking`; K1 full on D+2 | admin reschedule `{date: D+2}` at each status | unchanged | 200; status unchanged; K1 keeps the job and its load is booked on D+2 even over capacity (the meat is there); no `unassigned`, no alert | §3, §5.7 |
| KIT-A17 | two parallel reschedules | jobs X and Y (quantity 1 each) `assigned` K1 on D+1; K1 has room for 1 on D+2; K2 has room on D+2 (D3) | two parallel admin reschedules to D+2 | unchanged | both 200; exactly one stays `assigned` K1 on D+2, the other goes to K2 (D2); K1 load on D+2 never above capacity | §5.7 e2e |
| KIT-A18 | reschedule refused | jobs `ready`, `picked_up`, `cancelled`; D0 past the `cooked` cut-off; a closed day; the store's day full; `{date: "24-05-2027"}`; flag off; unknown id; K1 user; vendor V | admin reschedule | unchanged | 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED` (each of the 3 statuses); 409 `DAY_NOT_AVAILABLE` (cut-off, closed day, as at checkout); 409 `DAY_FULL`; 400 `VALIDATION_FAILED`; 404 `FEATURE_DISABLED`; 404 `NOT_FOUND`; 403 for the kitchen and vendor audiences | §5.7 errors |
| KIT-A23 | reschedule to the same day | job `assigned` K1 on D+1 | admin reschedule `{date: D+1}` | unchanged | 409 `DAY_NOT_AVAILABLE`; job unchanged | D8 |
| KIT-A24 | reschedule-days = the reschedule | job `assigned` K1 on D+1 (quantity 2); K1 full on D+2, K2 has room; K1 and K2 full on D+3; a second job `ready` | admin `GET /v1/admin/cooking-jobs/:id/reschedule-days`, then reschedule to D+3 and D+2; the same GET as K1 user and vendor J, flag off, unknown id, and for the `ready` job | unchanged | D+2 `isAvailable` true (K2 takes it), D+3 `FULL`; the POST agrees: D+3 → 409 `DAY_FULL` with the job unchanged, D+2 → 200 on K2; kitchen and vendor 403; flag off 404 `FEATURE_DISABLED`; unknown 404 `NOT_FOUND`; `ready` 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED` (`action` `reschedule`) | §5.7 reschedule-days |
| KIT-A19 | order reschedule unchanged | cooked order `ready` (job `ready`); another cooked order `confirmed` | `POST /v1/admin/orders/:id/reschedule {date}` on each | unchanged | `ready`: 200, the job stays `ready` with its `dueDate` unchanged (D9), and the customer shipment is re-created from the kitchen as today; `confirmed`: refused as today (the route takes only `ready` and `delivery_failed`); use the cooking-job route instead | §5.7 |

### Cases: cooking job transitions and who may do them

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-S01 | skip a step | job `meat_sent` at K1 | K1 `cooking` (without `received`) | — | 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED`, `details {status: meat_sent, action: cooking}`; unchanged | machine |
| KIT-S02 | backwards | `cooking` | K1 `received` | — | 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED`; unchanged | machine |
| KIT-S03 | too early | `assigned` | K1 `received` | — | 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED` (meat not sent) | machine |
| KIT-S04 | repeat | `ready` | K1 `ready` twice (and in parallel) | one shipment only | second: 200 with the job unchanged (idempotent replay, §3); exactly one shipment | idempotent, DoD |
| KIT-S05 | kitchen does Jazlah's step | `meat_preparing` | K1 user `POST /v1/admin/cooking-jobs/:id/meat-sent` | — | 403 (kitchen audience on an admin route, `common/guards/authentication.guard.ts:29-33`) | who may |
| KIT-S06 | vendor marks ready | cooking order, `preparing` | vendor J `POST /v1/vendor/orders/:id/mark-ready`; admin the same | — | 409 `ORDER_READY_BY_KITCHEN`; no shipment | D-4 |
| KIT-S07 | action = GET | each 200 above | compare the POST body with `GET /v1/kitchen/jobs/:id`, `GET /v1/admin/cooking-jobs/:id` and the customer order `cookingJob` | — | identical for each audience; for the customer audience `cookingJob.job` is always `null` | DoD K-1/K-2 |
| KIT-S08 | realtime | K1 board open | auto-assign to K1 | — | `kitchen.job.assigned {jobId}` in room `kitchen:{K1}` only (`infra/realtime/realtime-rooms.ts:22`); K2 gets none | §7, #128 sound |
| KIT-S09 | shortcut | `meat_sent` | K1 `POST /v1/kitchen/jobs/:id/start` | — | `cooking`; `meatReceivedAt` = `cookingAt` | §3 |
| KIT-S10 | lateness | `dueAt` = T | K1 `ready` at T − 10 min; another at T + 25 min 30 s | — | `lateMinutes` 0; 25 (`max(0, floor((readyAt − dueAt)/60 s))`); `null` before ready and on cancelled | D-6 |
| KIT-S11 | reassign | `assigned` K1; then `meat_sent` | admin assign K2 | — | first: same status at K2, loads move, `kitchen.job.updated` to K1 + `kitchen.job.assigned` to K2; second: 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED` | §3 |
| KIT-S12 | late assign | `unassigned`, order moved to `preparing` | admin assign K1 | — | `meat_preparing` at K1 | §3 |
| KIT-S13 | meat-sent too early | `assigned` | admin `meat-sent` | — | 409 `COOKING_JOB_TRANSITION_NOT_ALLOWED` | machine |

### Cases: cancellation at each cooking stage, with refund

The customer may cancel only before `preparing`; an admin may cancel until delivery (`orders/domain/order-state-machine.ts:72-92`, `orders/domain/can-cancel-with-refund.ts`). The kitchen's day load is freed at every cancel before `picked_up` (§3, §4.1).

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-C01 | `unassigned` | A08's unassigned M-B | customer `GET /v1/customer/orders/:id/cancellation-quote`, then `POST /v1/customer/orders/:id/cancel {reason, refundTo: card}` | quote items 69,800, fee 0, refund 72,300, originalAllowed true; card refund 72,300 `pending` → `succeeded` | job `cancelled` / `cancelled` / none; `cookingJobsWithoutKitchen` back to 0 | cancel + refund |
| KIT-C02 | `assigned` | M-C at K1 | customer cancel `{reason, refundTo: card}` | card 242,500 + wallet 50,000 = 292,500 | `cancelled` / `cancelled` / none; K1 load −2; `kitchen.job.updated`, the job leaves the board | split refund |
| KIT-C03 | `assigned` | M-A COD, admin accept (D5) | customer cancel `{reason, refundTo: wallet}` | refund 0 (nothing paid) | `cancelled` / `cancelled`; load −1 | COD |
| KIT-C04 | `meat_preparing` | M-B | customer cancel `{reason, refundTo: card}` | — | 409 `CANCEL_NOT_ALLOWED`; unchanged | customer limit |
| KIT-C05 | `meat_preparing` | M-B | admin `POST /v1/admin/orders/:id/cancel {reason, refundTo: card}` | card 72,300 | `cancelled` / `cancelled` / none; load freed | admin cancel |
| KIT-C06 | `meat_sent` | M-B | admin cancel `{reason, refundTo: wallet}` | wallet 72,300 | `cancelled` / `cancelled` / none (no meat shipment exists, D-3); load freed | meat leg |
| KIT-C07 | `cooking` | M-B | admin cancel `{reason, refundTo: card, refundHalalas: 34,900}` | card 34,900; refundable left 37,400 | `cancelled` / `cancelled`; load freed; `dish_cost_halalas` 24,000 (Dp 12,000 × 2) stays for reports | partial refund |
| KIT-C08 | `cooking` | M-B | admin cancel `{reason, refundTo: card, refundHalalas: 72,301}` | — | 422 `REFUND_EXCEEDS_PAID`; nothing changes | over-refund guard |
| KIT-C09 | `ready` | M-A COD, admin accept (D5), customer shipment `created` | admin cancel `{reason, refundTo: wallet}` | refund 0; COD 147,500 never collected | `cancelled` / `cancelled` / shipment `cancelled`, provider cancel after commit (`ensure-order-shipment.use-case.ts:43-52`) | shipment cancel, §4.1 C |
| KIT-C10 | `picked_up` | M-B, shipment `picked_up` | admin cancel `{reason, refundTo: card}` | card 72,300 | `picked_up` (stays) / `cancelled` / `cancelled` | late cancel |
| KIT-C11 | replay | C01 | the same cancel again with the same idempotency key | one refund 72,300, not 144,600 | unchanged | idempotent |
| KIT-C12 | timeline | C02, C07, C13 | admin money timeline | each payment and each refund once; sums agree with the payment ledger | — | DoD M-1 |
| KIT-C13 | `cooking`, M-E | own scene: K1 capacity 5 (D4); M-E at K1 (fee 1,500) | admin cancel `{reason, refundTo: card}`; again on a copy with `refundHalalas: 50,000` | card 63,500 + wallet 10,000, 2,000 points back; second: card 50,000, wallet 0 | `cancelled` / `cancelled`; load −4 | §4.1 B |
| KIT-C14 | `delivered` | M-B delivered | admin cancel `{reason, refundTo: card}` | — | 409 `ORDER_TRANSITION_NOT_ALLOWED` (no cancel after delivery); job stays `picked_up` | §4.1 table |

### Cases: roles

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-R01 | login | admin `POST /v1/admin/kitchens/K1/users {name, phone}` | staff OTP, `audience: kitchen` | — | 200; `user_access.kitchen_id = K1`, `organisation_id` null (D-9); principal `organisationId = K1`; `GET /v1/kitchen/me` → `kitchen {id: K1, name, status}`; dashboard lands on `/kitchen` | #126 AC2, D-9 |
| KIT-R02 | own jobs | K1 and K2 jobs on D0 | K1 `GET /v1/kitchen/jobs?from=D0&to=D0` | — | only K1's jobs | #128 AC |
| KIT-R03 | other kitchen | K2's job; an unassigned job | K1 `GET`/`POST /v1/kitchen/jobs/:id/…` | — | 404 `NOT_FOUND`; unchanged | §5.8 |
| KIT-R04 | vendor | vendor J token | `GET /v1/kitchen/jobs` | — | 403 `FORBIDDEN` (wrong audience) | roles |
| KIT-R05 | customer | customer token | `/v1/kitchen/*`, `/v1/admin/kitchens` | — | 403 | roles |
| KIT-R06 | kitchen on admin | K1 token | `POST /v1/admin/cooking-jobs/:id/assign` | — | 403 | roles |
| KIT-R07 | admin permission | admin without `AdminArea` `kitchens` | kitchens, dishes, cooking jobs, `/admin/products/:id/cooking` | — | 403 `PERMISSION_DENIED`, `details.permission` (`common/guards/admin-permission.guard.ts:78`) | §1 |
| KIT-R08 | deactivated user | `PATCH /v1/admin/kitchens/K1/users/:userId {isActive: false}` | new OTP; then a call with the old token | — | sessions ended; the next `/v1/kitchen/*` call with the old, unexpired access token → 403 `ACCOUNT_DISABLED` (the guard checks kitchen access on every request, as for the customer); refresh → 401 `REFRESH_TOKEN_INVALID`; OTP sign-in refused → 422 `OTP_INVALID` (no active kitchen access, `verify-otp.use-case.ts` `resolveUser`) | §5.3, §5.8 |
| KIT-R09 | kitchen paused | K1 `status: paused` with an assigned job | new order; K1 user acts on its job; admin assign another job to K1 | — | K1 skipped (like K4); its users keep working on the jobs it has; the job stays at K1; assign → 409 `KITCHEN_PAUSED` | §5.2, §5.8 |
| KIT-R10 | second kitchen | K1 user's phone invited to K2 | `POST /v1/admin/kitchens/K2/users`; same phone to K1 again | — | 409 `KITCHEN_ACCESS_ALREADY_HELD`; 409 `STAFF_ALREADY_EXISTS` | §5.3 |

### Cases: flag `kitchens` off and 1.0 compatibility

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| KIT-F01 | API off | `kitchens` off | every `/v1/kitchen/*` (except `me`, `auth/logout-all`), `/v1/admin/kitchens*`, `/v1/admin/dishes*`, `/v1/admin/cooking-jobs*`, `/v1/admin/products/:id/cooking`, `/v1/public/dishes` | — | 404 `FEATURE_DISABLED`, `details.feature = "kitchens"` (`common/errors/error-statuses.constants.ts:86`) | §1 |
| KIT-F02 | catalog | off | public lists, search, category, store, P2 detail; `orderType=cooked` and `dishId` filters | — | every `cooked` product hidden (P2 404 `NOT_FOUND`); filters find nothing; counts exclude them | §1 |
| KIT-F03 | cook option | off | `GET` P1; add P1 with `cookDishId` | P1 prices 120,000 | `cookOptions: []`, `servesPeople`/`cookReadyDate`/`readyInMinutes`/`cookAvailability` null; add → 404 `FEATURE_DISABLED` | §1 |
| KIT-F04 | cart in flight | cart J02, then flag off | `GET` cart, place | — | line `isAvailable: false`, `ITEM_UNAVAILABLE`, `canCheckout` false; no order | §1 |
| KIT-F05 | order in flight | job `cooking`, then flag off | K1 board, customer order GET, admin cancel | refund as C07 | jobs frozen; kitchen routes 404 `FEATURE_DISABLED`; order `cookingJob: null`, items keep `cook`; `attention.cookingJobsWithoutKitchen` 0; admin cancel still works | §1 |
| KIT-F06 | 1.0 enums (not e2e) | flag on, all journeys | OpenAPI diff vs v1.0.0: `OrderStatus`, `OrderType`, `ShipmentStatus` | — | no new values (`prisma/models/orders.prisma:6-33`; `cooked` already in 1.0's `OrderType`); new enums only in new fields; new fields optional and additive | §9 |
| KIT-F07 | 1.0 app parse (not e2e) | 1.0 generated client | parse every order of the journeys (list, detail, tracking) | totals as above | parses; normal states; pickup `kind=kitchen` already in the snapshot schema (`delivery/infrastructure/shipment-snapshots.schema.ts:4`) | 1.0 compat |
| KIT-F08 | 1.0 flag off (not e2e) | prod-like, flags off | the 1.0 app's endpoints | same prices and totals | equal to the v1.0 snapshot except the additive fields of §9: products `orderType: ready_meat`, `dish: null`, `dishId: null`, `cookOptions: []`, nulls; cart `orderType: ready_meat`, lines `cook: null`; orders `cookingJob: null`, items `cook: null`; `features.kitchens: false` | §9 |
| KIT-F09 | sign out with flag off | off, K1 user signed in | `GET /v1/kitchen/me`; `POST /v1/kitchen/auth/logout-all` | — | 200 `kitchen: null`; 204, sessions ended (as logout-all answers for every audience) | D-10 |

### Decided by the manager (2026-12-23)

1. **Dish cost** (KIT-J13): there is no report in Part 3. `cooking_job_items.dish_cost_halalas` is only recorded, for finance later (out of scope).
2. **2026-12-24** (D1–D10, cited in the rows): checkout days weigh the delivery zone only once the cart has an address, and place-order checks `DAY_FULL` either way (D1); a reschedule of an `assigned` job moves it to another kitchen with room, or answers `DAY_FULL` when none has (D2, D3); K1 capacity 5 is its own scene for P14, P16, C13 (D4); J04, C03, C09 accept the COD order explicitly (D5); cancel bodies carry `reason` and `refundTo` (D6); the machine's audience and kitchen errors (D7); the same day is `DAY_NOT_AVAILABLE` (D8); the order reschedule keeps the job's `dueDate` (D9); the same rule from `unassigned` to `meat_preparing`: its kitchen if it has room, else another kitchen with room, else 409 `DAY_FULL` with nothing changed, so a reschedule never makes a job `unassigned`; the admin alert stays for an auto-assign that finds no kitchen; from `meat_sent` on, A16 and contract §3 hold (D10). P08 and F06–F08 are not e2e.
   - KIT-R08 (manager, 2026-12-24, contract §5.8): the old access token is refused at once, 403 `ACCOUNT_DISABLED`; refresh 401 `REFRESH_TOKEN_INVALID`; OTP 422 `OTP_INVALID`.
   - KIT-C14: 409 `ORDER_TRANSITION_NOT_ALLOWED`. KIT-S07: the customer's `cookingJob.job` is always `null`.

## Eid al-Adha (ADH)

Covers #130 (epic), #131 ADH-API-1, #132 ADH-DSH-1, #133 ADH-MOB-1 and the Adha journey of #136 SVC-QA-1 ("Adha booking at capacity"). Binding rules: playbook §3: Adha carts never mix (`ADHA_CART_ISOLATED`, 409), never COD, no new `OrderStatus`. Also flag `adha` and migration `20261223000500_adha_season`. Source: `docs/contracts/v11-part3/adha.md` (merged; "§" below means its sections). Points the contract left open were decided by the manager (see the list at the end).

**Manager decision (fact, contract §2.1, §4.3):** Adha capacity is per **slot and per vendor**, in carcasses (`adha_slot_bookings`, unique `(slot_id, vendor_id)`). A booking takes places in one `(vendor, slot)`. Vendors never share places, and slots never share places.

### How the cases run

- **Frozen time**, the same as `docs/qa/scheduling-test-plan.md`: a `FixedClock` replaces `CLOCK` (`src/common/time/clock.port.ts`), and nothing sleeps. Times are Riyadh wall-clock (UTC+3) unless a `Z` instant is given.
- **Season calendar (fixture, §2.2 body).** `eidDate` = E1 = **2027-05-16**, E2 = 05-17, E3 = 05-18, E4 = 05-19 (days must lie in `eidDate … eidDate+3`). `bookingOpensAt` = **2027-05-02T21:00:00Z** (05-03 00:00 Riyadh), `earlyBookingEndsAt` = **2027-05-06T20:59:59Z**, `lastBookingDate` = **2027-05-13** (inclusive, Riyadh day: §2.3 "Riyadh today ≤ lastBookingDate"), `cancelUntilHoursBefore` = **48** (the default). Default clock: **2027-05-10 09:00**, phase `direct`. The 14-day horizon is ignored for Adha carts (§4.3).
- **Slots (§2.1, §2.2).** A slot is a `start`–`end` period (`HH:mm` Riyadh) of one season day with its own `capacity` in carcasses per vendor; it is identified by `(date, start)` and has an `id`. Fixture slots: E1-AM 07:00–11:00, E1-PM 13:00–17:00, E2-AM 08:00–14:00, E3-AM and E4-AM 08:00–14:00.
- **Through HTTP**, in the same app on a fresh DB, in the serial settings phase (the operations settings row and the season singleton are global). Journeys go in `services/api/test/journeys/adha.e2e-spec.ts`. Unit cases extend `compute-checkout-days.spec.ts`, the capacity specs and the new `AdhaCapacityService` spec.
- **Money** is integer halalas. All prices include VAT, and VAT = round half up of `total × 15 / 115` = `floor((2·h·15 + 115) / 230)` (§6, "Money facts" below).

**Baseline** (written before every case and restored after the suite):

| Setting | Value |
|---|---|
| flags | `adha` on, `wallet` on, `loyalty` on, `cancellation` on |
| cut-offs | as in the scheduling plan; **`cutoffs.adha` 20:00 + 3 days**, applied to season days (§8) |
| booking horizon | 14 days (not applied to Adha carts) |
| default capacity | 40 orders, 10 carcasses a day (`day_capacities`, regular days only; Adha never touches it, §4.4) |
| COD | on, no cap, `allowedOrderTypes` = seed (`ready_meat, carcass, cooked, occasion, mixed`: no `adha`; `adha` is refused, §4.5) |
| delivery fee | **2 500** (the seed has 0; 2 500 is the contract's example value, §6) |
| loyalty | defaults: 1 point = 1 halala, minimum 500 points, at most 50% of items |
| vendors | V1 (commission 1 000 bp, a fixture value the suite writes: the seed has 1 250 bp, see "Test data"; Adha uses the vendor's normal rate, §6 "today's rules"), V2 (another vendor, same settings) |
| season | active; days E1–E4; every slot cap **2** for each vendor; E1 `methods: both`, `cookingAllowed: false`, `allowedCutIds` = {quarters «أرباع», fridge cut «تفصيل ثلاجة»} (no minced); E2 `methods: delivery`, `cookingAllowed: true`, cuts {quarters, minced «مفروم»}; E3, E4 `both`, cuts {quarters} |
| products | P-ADH-J the same as P-ADH-1 by JAZLA (ADH-16 only); P-ADH-1 "Naeemi sheep" (size كبير, meat type Naeemi) by V1, `orderType=adha`, **165 000** (VAT inclusive), cuts quarters +0, fridge cut +1 500, minced +0; P-ADH-2 the same by V2; P-REG regular ready meat by V1, 10 000 |
| actors | customer C1 (wallet 400 000, points 20 000), customer C2, vendor V1 staff, V2 staff, admin A (all permissions), admin S (`settings` only), admin O (`orders` only), a staff member deactivated through `PATCH /v1/admin/staff/:userId`, and a blocked customer (ADH-61) |
| payment | fake provider active (`mada`, `card`) |

### Money worked examples (current code arithmetic)

| Ex | Cart | subtotal | points | delivery | total | VAT (in total) | paid as | vendor sale at delivered/collected |
|---|---|---|---|---|---|---|---|---|
| W1 | 1 × P-ADH-1 quarters, delivery (= §6 A) | 165 000 | 0 | 2 500 | **167 500** | **21 848** | card 167 500 | sales 143 478, commission −14 348, net **129 130** |
| W2 | 2 × P-ADH-1 fridge cut, pickup (§6 B's cart) | 333 000 | 0 | 0 | **333 000** | **43 435** | wallet 333 000 | sales 289 565, commission −28 957, net **260 608** |
| W3 | 1 × P-ADH-1 quarters, delivery, 10 000 points, wallet part 50 000 | 165 000 | 10 000 | 2 500 | **157 500** | **20 543** | wallet 50 000 + card 107 500 | itemsGross = subtotal (Jazlah bears points), so the same as W1: **129 130** |

Arithmetic: VAT 167 500×15/115 = 21 847.83 → 21 848. 333 000 → 43 434.78 → 43 435. 157 500 → 20 543.48 → 20 543. Net of VAT for 165 000 is 165 000 − 21 522 = 143 478; commission 14 347.8 → 14 348. For 333 000: 333 000 − 43 435 = 289 565; commission 28 956.5 → 28 957 (half up).
Settled by the contract: VAT 15% inclusive like every product (§6); the normal `delivery_fee_halalas` (§6); no Adha commission rate (today's rules); carcasses = Σ quantity of the Adha lines, `orders.carcasses` (§4.3, §4.4), so W2 takes 2 places.

### Cases: season state (FR-ADH-01, #131 output 1–2)

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-01 | before the season opens | no season row, then season saved, `isActive=false`, clock 2027-05-01 | admin `GET /v1/admin/adha-season` (before and after the PUT); `GET /v1/public/adha-season`; catalog list; `POST /v1/customer/cart/items` P-ADH-1; `POST /v1/admin/adha-season/activate` before any PUT | none; cart total 0 | admin GET 404 `NOT_FOUND` before the first PUT, then 200 `isActive:false`, `phase:"closed"`; public 404 `NOT_FOUND`; P-ADH-1 not in the catalog (detail 404); add → 409 `PRODUCT_UNAVAILABLE` (hidden product, today's code); activate before any PUT → 404 `NOT_FOUND`; cart unchanged | #131 "purchasable only while active", §2.1, §3.1 |
| ADH-02 | admin opens the season | ADH-01 state | admin `PUT /v1/admin/adha-season`, then `POST /v1/admin/adha-season/activate` (no body), then again; then public GET | none | 200 each; each answer equals the next GET (DoD action = GET); one audit row `adha.season.updated` (before/after) and one `adha.season.activated` with actor A; the repeated activate writes no new audit row; public shows E1–E4 with labels «يوم العيد» … «ثالث أيام التشريق», `hijriDay` 10–13, slots without capacity; no server cache (an admin change shows on the next read; clients cache ≤ 60 s) | FR-ADH-01, §2.3, §3.1, #132 AC (visible within 1 min) |
| ADH-03 | open: only season days are offered | baseline, cart = 1 × P-ADH-1 quarters | `GET /v1/customer/checkout/days?method=delivery`, then `method=pickup` | — | delivery: only E1–E4 (no regular days); each item has `label`, `hijriDay`, `slots[]` with `remaining`; E1 `window` 07:00–17:00. Pickup: E2 left out (its `methods` is `delivery`) | #131 "season days only", FR-ADH-03, §4.3 |
| ADH-04 | open: a regular cart is untouched | baseline, cart = P-REG | days, delivery | — | regular days D0…D+13, `label`/`hijriDay`/`slots` `null`; regular capacity 40/10 | season "independent of regular days" (FR-ADH-02) |
| ADH-05 | cut-off, before | cart P-ADH-1 | clock **2027-05-13 19:59** (16:59Z); days | — | E1 available (adha 20:00 + 3) | cut-off with the season |
| ADH-06 | cut-off, after | same | clock **2027-05-13 20:01** (17:01Z); days; `PATCH /cart/fulfilment` E1 with E1-AM `slotId` | — | E1 `reason: PAST_CUTOFF`; first available is E2; the fulfilment is 409 `DAY_NOT_AVAILABLE` `details.reason` `PAST_CUTOFF` | cut-off, Riyadh time |
| ADH-07 | last booking date, the Riyadh midnight edge | cart P-ADH-1, chosen E4-AM | clock **2027-05-13T20:59:59Z** (05-13 23:59:59 Riyadh) place W1; then clock **2027-05-13T21:00:00Z** (05-14 00:00 Riyadh) C2 places the same cart | first: 167 500 charged; second: 0 | first 201 `pending_payment`, phase `direct`; second: phase `closed`, the line `isAvailable:false`, placing → 409 `ITEM_UNAVAILABLE`; days `{ "items": [] }` (the closed line leaves no days, as in ADH-64); no order, no capacity taken | `lastBookingDate` inclusive in Riyadh time, not UTC (§2.3, §4.3) |
| ADH-08 | booking closed, Eid days running | clock E2 10:00, orders exist on E2–E4 | catalog; add P-ADH-1; vendor GETs own orders | none new | phase `closed` («انتهى الحجز»); P-ADH-1 hidden, add → 409 `PRODUCT_UNAVAILABLE`; existing orders keep moving through the normal states (`confirmed→preparing→ready→…`) | booking closed ≠ season inactive |
| ADH-09 | after the season | clock 2027-05-20 | public GET; add P-ADH-1; admin deactivate then activate | none | public 200 `phase:"closed"`; add → 409 `PRODUCT_UNAVAILABLE`; past orders readable in every audience; re-activate → 409 `ADHA_SEASON_ENDED` | season end, §2.3 |
| ADH-10 | admin deactivates mid-season | baseline, C1 cart P-ADH-1 with E1-AM chosen | `POST /v1/admin/adha-season/deactivate`; C1 `GET /cart`, `POST /customer/orders`; public GET | 0 charged | audit `adha.season.deactivated`; cart line `isAvailable:false`, issue `ITEM_UNAVAILABLE`, `canCheckout=false`; placing → 409 `ITEM_UNAVAILABLE`; public 404 `NOT_FOUND`; orders already placed keep their status | #133 AC "deactivating hides the section and blocks checkout", §2.3 |
| ADH-11 | disallowed cut | E1 allows {quarters, fridge cut} | add P-ADH-1 cut minced; days; `PATCH /cart/fulfilment` E1-AM; then E2-AM delivery | — | days: E1 `reason: CUT_NOT_ALLOWED`; E1 PATCH → 422 `ADHA_CUT_NOT_ALLOWED` `details: { date, lineIds, allowedCutIds }`, cart unchanged; E2 (allows minced) → 200 | #131 AC "disallowed cuts", FR-ADH-03, §4.4 |
| ADH-12 | method not allowed that day | E2 delivery only | `PATCH /cart/fulfilment` pickup E2-AM | — | 422 `FULFILMENT_NOT_SUPPORTED` (existing code) | FR-ADH-03, §4.4 |
| ADH-13 | PUT validation | — | admin PUT with: a day 2027-05-20, a duplicate date, slot capacity 0, two overlapping slots, `end` before `start`, `lastBookingDate` 2027-05-20, an unknown cut id, `cancelUntilHoursBefore` 169, `hijriYear` 1439 | — | 400 `VALIDATION_FAILED`, `details[{field, constraints}]` with `outsideEidDays`, `isNotRepeated`, `min`, `overlaps`, `endBeforeStart`, `afterLastDay`, `unknownCut`, `max`, `min`; the saved season is unchanged (GET) | §2.2 ranges |
| ADH-14 | phase boundaries | season active, no orders | public GET at 2027-05-02T20:59:59Z, 21:00:00Z, 05-06T20:59:58Z, 20:59:59Z, 05-13T20:59:59Z, 21:00:00Z | — | `closed`, `early`, `early`, `direct`, `direct`, `closed`; Adha products listed only in `early`/`direct`, same price in both | §2.3 phase table |
| ADH-15 | PUT business refusals | after ADH-20 (V1 E1-AM booked 2) | PUT dropping E1-AM; PUT E1-AM capacity 1; PUT `days: []`; PUT E1-AM `end` 12:00, capacity 3 | — | 409 `ADHA_SLOT_HAS_BOOKINGS` `{date, start:"07:00", booked:2}`; 409 `ADHA_CAPACITY_BELOW_BOOKED` `{capacity:1, maxVendorBooked:2}`; 409 `ADHA_SEASON_EMPTIED`; each leaves the season unchanged; the last is 200 and E1-AM keeps its `id` and bookings | §2.2 slot identity and refusals |
| ADH-16 | cook option on a no-cooking day (needs #126/KIT-API-1) | cart P-ADH-J (JAZLA's own Adha product, same price and cuts as P-ADH-1, a cook option +20 000 set by the admin; cook options are JAZLA's only, `COOKING_PLATFORM_ONLY`) with `cookDishId` | `PATCH /cart/fulfilment` E1-AM, then E2-AM delivery | E2: subtotal 185 000, total 187 500, VAT 24 457 (§6 D) | E1 → 422 `ADHA_COOKING_NOT_ALLOWED` `{date, lineIds}`, days `reason: COOKING_NOT_ALLOWED`; E2 → 200 | §4.3, §4.4, §6 D |
| ADH-17 | slot required | Adha cart; regular cart | PATCH Adha without `slotId`; with E2-AM's id on date E1; PATCH regular with a `slotId` | — | 422 `ADHA_SLOT_REQUIRED` with `details.reason` `missing`, `notOnDate`, `notAdhaCart` | §4.4 |

### Cases: capacity per slot and per vendor (FR-ADH-02, #136 "Adha booking at capacity")

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-20 | slot fills | V1 E1-AM cap 2 | C1 places W2 (2 sheep, wallet) on V1 E1-AM; C2 reads days and `GET /v1/public/adha-season/days?vendorId=V1`; C2 PATCHes V1 E1-AM | W2: wallet −333 000 | order `new`→`confirmed` at once (wallet whole); V1 E1-AM `remaining: 0`, `isAvailable:false`; E1 still available (E1-PM has 2); C2's PATCH → 409 `DAY_FULL` `details: { slotId, remaining: 0 }` | per-slot capacity |
| ADH-21 | another vendor's same slot is free | after ADH-20 | C2 cart P-ADH-2 (V2), chooses V2 E1-AM, pays card | 167 500 card | `pending_payment` → `confirmed` on webhook; V2 E1-AM remaining 1 | **one vendor's full slot doesn't block another vendor** |
| ADH-22 | the same vendor's other slot is free | after ADH-20 | C2 cart P-ADH-1 (V1), chooses V1 **E1-PM** | 167 500 card | `confirmed`; V1 E1-PM remaining 1; V1 E1-AM still 0 | **a full slot doesn't block the same vendor's other slot** |
| ADH-23 | two parallel orders for the last place | V1 E2-AM 1 place left; C1 and C2 each have a 1-sheep cart on it | two `POST /v1/customer/orders` at once (`Promise.all`), different idempotency keys | the winner: 167 500 held/charged; the loser: 0, no payment row, no wallet/points movement | exactly one 201 (`pending_payment`); the other 409 `DAY_FULL`; `carcasses_booked` = cap, never cap+1 | DoD "capacity can't be oversold (two parallel e2e)", §4.4 |
| ADH-24 | the same order sent twice | C1 cart, one key | two `POST /orders` with the same `Idempotency-Key` and body | charged once | one order; the second answers the first; capacity taken once | DoD idempotent |
| ADH-25 | a cancellation frees the place in that slot | V1 E1-AM full (ADH-20), clock 05-10 (before `cancelUntil` 2027-05-14T04:00Z) | C1 cancels the W2 order (`POST /v1/customer/orders/:id/cancel`, `confirmed`, `refundTo: wallet`); then C2 PATCHes V1 E1-AM | refund 333 000 → wallet | order `cancelled`; V1 E1-AM remaining 2 again; V1 E1-PM and V2 unchanged; C2's PATCH 200 | **cancellation frees that slot only** |
| ADH-26 | an unpaid order expires and frees the place | V1 E2-AM 1 left, C1 places card and never pays | clock +15 min 1 s (`PAYMENT_WINDOW_MS`); C2 places on V1 E2-AM | C1 0 charged; C2 167 500 | C1 `pending_payment`→`cancelled` (system, expiry on read); C2 201 | the expiry release path (§4.4, §8) |
| ADH-27 | a quantity larger than the place left | V1 E1-PM 1 left | PATCH, then place, 2 × P-ADH-1 there | 0 | 409 `DAY_FULL` `{slotId, remaining: 1}`; nothing taken | carcasses = Σ quantity (§4.3) |
| ADH-28 | season capacity is separate from regular capacity | V1 regular default 10 carcasses/day, E1 is a calendar day too | fill V1 E1 Adha slots; then a regular P-REG order for V1 on 2027-05-16 | regular order 10 000 + 2 500 = 12 500 | regular order 201; V1's `day_capacities` row for 05-16 holds only the regular order (Adha never touches it) | FR-ADH-02 "independent of regular days", §4.4 |
| ADH-29 | admin board matches | after ADH-20 + ADH-21 | admin O `GET /v1/admin/adha-season/board` and `?vendorId=V1` | — | `vendorCount: 2`; E1-AM `booked 3, capacity 4` (2 × 2 vendors), `percent 75`, `status available`; with one more booking 4/4 `full`; with `vendorId=V1` E1-AM 2/2 `full`; `byMeatType` Naeemi = booked; cancelled and expired orders not counted | #132 live board, §5.1 |

### Cases: isolated cart (FR-ADH-04, §4.2)

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-30 | Adha into a regular cart | C1 cart = 1 × P-REG (V1) | `POST /cart/items` P-ADH-1 (V1, same vendor) | cart total stays 10 000 (+ fee if chosen) | **409 `ADHA_CART_ISOLATED`** `details: { cartOrderType: "ready_meat", productOrderType: "adha" }`, AR/EN message per §4.2; the next `GET /cart` is byte-for-byte the cart before (lines, coupon, fulfilment, `updatedAt`) | #131 AC "Adha + regular → 409" |
| ADH-31 | regular into an Adha cart | C1 cart = P-ADH-1 | add P-REG | stays 165 000 | 409 `ADHA_CART_ISOLATED` `{cartOrderType: "adha", productOrderType: "ready_meat"}`; cart unchanged | the reverse |
| ADH-32 | with `replaceCart=true` | C1 cart = P-REG with fulfilment set | add P-ADH-1 with `replaceCart: true` | 165 000 | 200; the cart holds only P-ADH-1, fulfilment cleared, one transaction | `replaceCart` extended to order types (§4.2) |
| ADH-33 | Adha from another vendor | C1 cart = P-ADH-1 (V1) | add P-ADH-2 (V2) | stays 165 000 | 409 `CART_VENDOR_MISMATCH` (single-vendor rule still applies) | rule order |
| ADH-34 | regular of another vendor into an Adha cart | cart P-ADH-1 (V1) | add P-REG of V2 | unchanged | 409 `ADHA_CART_ISOLATED` (checked before `CART_VENDOR_MISMATCH`) | rule precedence (§4.2) |
| ADH-35 | guest merge mixes | guest cart P-ADH-1, account cart P-REG | `POST /cart/merge` | 165 000 | 200, never refused: the guest cart replaces the account cart, `replacedPreviousCart: true` | the merge path cannot get around isolation (§4.2) |
| ADH-36 | PATCH quantity in an Adha cart | cart P-ADH-1 × 1 | `PATCH /cart/items/:id` qty 3 | 495 000 | 200; carcasses 3 at placing (a cap-2 slot then gives `DAY_FULL`) | isolation doesn't break edits |

### Cases: no cash; wallet and points (FR-ADH-04 "mandatory prepayment", §4.5)

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-40 | COD not offered | cart W1 | `GET /v1/customer/checkout/payment-methods` | `totalHalalas` 167 500 | `mada`, `card`, `wallet` (available, balance 400 000 ≥ 167 500); **no `cod`** | #131 AC "COD not offered" |
| ADH-41 | COD forced | same | `POST /orders` `paymentMethod: "cod"` | 0; no order, no capacity | **422 `PAYMENT_METHOD_NOT_AVAILABLE`** `details.method: "cod"` | refused if forced |
| ADH-42 | admin tries to allow COD for `adha` | — | admin `PATCH /v1/admin/settings/operations` `cod.allowedOrderTypes` + `adha`; then payment-methods; `POST /orders` cod | 0 | 400 `VALIDATION_FAILED`, field `cod.allowedOrderTypes`, constraint `adhaNeverCod`; settings unchanged; COD still not listed and still 422 | "never offer COD" can't be configured away |
| ADH-43 | card, W1 | cart W1 | place `card` → fake approve webhook | payment 167 500; order total 167 500, VAT 21 848 | `pending_payment` → `confirmed`; webhook replay → no second payment | money e2e, DoD idempotent |
| ADH-44 | wallet whole, W2 | cart W2 | place `wallet` | wallet 400 000 → 67 000; total 333 000, VAT 43 435 | `new` → `confirmed` in the same transaction | wallet allowed (§4.5 "today's rules") |
| ADH-45 | points + wallet part + card, W3 | cart W3 | place `card`, `pointsToRedeem` 10 000, `walletAmountHalalas` 50 000; approve | points 20 000 → 10 000; wallet −50 000; card 107 500; total 157 500, VAT 20 543 | `pending_payment` → `confirmed` | points and wallet part allowed (§4.5, §6 F "nothing about points is Adha-specific") |
| ADH-46 | wallet short | wallet 100 000, total 167 500 | payment-methods; place `wallet` | 0 | `wallet` listed `isAvailable:false`, `INSUFFICIENT_BALANCE`; placing → 409 `WALLET_INSUFFICIENT` (existing code) | no cash fallback |
| ADH-47 | the delivered sale | W1 delivered (`out_for_delivery→delivered`) | vendor finance ledger; admin money timeline | V1 ledger sale +129 130 (sales 143 478, commission −14 348); timeline lists the payment 167 500 once | `delivered` | M-1 reconciliation |

### Cases: cancellation and refund per stage (§4.6)

Rule: the customer may cancel with a refund in `pending_payment`/`new`/`confirmed` **and** while now ≤ `cancelUntil` = (order date + slot start, Riyadh) − `cancelUntilHoursBefore` h (default 48, range 0–168). For E1-AM that is 2027-05-14 07:00 Riyadh = **2027-05-14T04:00:00Z**. The cancellation fee is 0 (today's quote code). An admin may cancel any stage before delivery, full or partial `refundHalalas`, not bound by `cancelUntil`. The slot is released only for a cancel from `pending_payment`/`new`/`confirmed`; from `preparing` on it stays booked.

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-50 | unpaid | W1 `pending_payment` | C1 cancel | 0 refund (nothing captured) | `cancelled`; place freed | stage 1 |
| ADH-51 | paid, within the window | W3 `confirmed` on E1-AM, clock 2027-05-12 | `GET …/cancellation-quote`, then cancel `refundTo: card` | quote: items 155 000, delivery 2 500, fee 0, refund **157 500**; card refund 107 500, wallet +50 000, points +10 000 (once) | `cancelled`; place freed; refund rows add up to 157 500 | one refund through the existing path, DoD money |
| ADH-52 | paid, past `cancelUntil` | W1 `confirmed` on E1-AM | quote at 2027-05-14T04:00:00Z, then quote/cancel at 04:00:01Z | 0 | at 04:00:00Z the quote is 200 and `canCancel: true`; at 04:00:01Z 409 **`ADHA_CANCEL_WINDOW_CLOSED`** `details.cancelUntil: "2027-05-14T04:00:00.000Z"`, `canCancel: false`, order `adha.cancelUntil` the same; still `confirmed` | the season cancellation setting, §4.6, §6 A |
| ADH-53 | preparing (slaughter started) | W1 `preparing`, clock before `cancelUntil` | C1 cancel | 0 | 409 `CANCEL_NOT_ALLOWED` (status rule, existing code) | customer stage limit |
| ADH-54 | admin after preparing | W1 `ready` | admin `POST /v1/admin/orders/:id/cancel` with a note, `refundTo: card`, `refundHalalas` 100 000; another run with 167 501; another left out | 100 000 to the card, `refundableHalalas` 67 500 kept (§6 E); 167 501 → 0; left out → 167 500 | `cancelled`; **place not freed**; 167 501 → 422 `REFUND_EXCEEDS_PAID`; the timeline shows one payment and one refund line | admin stage, capacity rule |
| ADH-55 | vendor cannot cancel a paid Adha order | W1 `confirmed` | V1 transition → `cancelled` | 0 | 409 `ORDER_TRANSITION_NOT_ALLOWED` (vendor cancels only `new`) | roles |
| ADH-56 | admin reschedules an Adha delivery | W1 `ready` on V1 E1-AM | `POST /v1/admin/orders/:id/reschedule` to E2 without `slotId`; with E2-AM; with the same E1-AM; to a full slot; to 2027-05-20 | 0 | 422 `ADHA_SLOT_REQUIRED`; 200, the booking moves E1-AM −1 / E2-AM +1 atomically; `RESCHEDULE_SAME_DAY`; 409 `DAY_FULL`; 409 `DAY_NOT_AVAILABLE` `NOT_SEASON_DAY` | §4.4 reschedule row |
| ADH-69 | reschedule slot choice: per vendor | W1 `ready` on V1 E1-AM; V1's E2-AM full, V2's E2-AM has room | admin reschedule `{date: E2, slotId: E2-AM}` | 0 | 409 `DAY_FULL` `{slotId, remaining: 0}`: V2's room does not count for V1; E1-AM unchanged | per (vendor, slot), §4.4 |
| ADH-70 | reschedule slot choice: other slot, same vendor | W1 `ready` on V1 E1-AM; V1's E2-AM full; V1's E3-AM has room | admin reschedule `{date: E3, slotId: E3-AM}` | 0 | 200; E1-AM −1, E3-AM +1; the order's date and window are E3-AM's; the customer gets `delivery_rescheduled` | §4.4 |
| ADH-71 | reschedule: wrong slot for the date, or a slot on a regular order | slot E3-AM sent with `date: E2`; a regular P-REG order `ready` sent with any `slotId` | admin reschedule | 0 | 422 `ADHA_SLOT_REQUIRED` (wrong slot); regular order: 422 `ADHA_SLOT_REQUIRED` `details.reason: notAdhaCart` | §4.4; `reschedule-order.use-case.ts` |
| ADH-72 | reschedule race for the last place | V1's E2-AM has 1 place left; W1 and W2' (two `ready` V1 orders on E1) | two parallel admin reschedules to E2-AM | 0 | one 200, the other 409 `DAY_FULL`; E2-AM booked = capacity, never above; the loser stays on E1 | capacity can't be oversold |

### Cases: roles, flag, 1.0 compat

| Id | Stage | Setup | Action | Expected money (halalas) | Expected status | Proves |
|---|---|---|---|---|---|---|
| ADH-60 | wrong roles on the admin season | — | customer and V1 call `GET/PUT /v1/admin/adha-season`; admin O PUTs the season; admin S GETs the board and the export | — | other audiences 403 `FORBIDDEN`; staff without the area 403 `PERMISSION_DENIED` `details.permission` (`settings` / `orders`) | DoD roles, §2 |
| ADH-61 | deactivated users | staff member deactivated (`PATCH /v1/admin/staff/:userId` `isActive: false`); customer blocked with an Adha cart | staff season PUT; customer `POST /orders` | 0 | staff 401 `UNAUTHORIZED` (signed out); customer 403 `ACCOUNT_DISABLED`; no place taken | DoD roles |
| ADH-62 | another vendor's data | W1 (V1) | V2 GET/transition W1; V2 calls the admin export | — | 404 `NOT_FOUND`; export 403 `FORBIDDEN` | DoD other vendor |
| ADH-63 | vendor's view and the slaughter list | W1, W2 on E1 | V1 orders list filtered E1; admin O `GET /v1/admin/adha-season/days/2027-05-16/export?vendorId=V1&lang=ar` | — | both orders, `orderType: "adha"`, date and window = the slot, cut shown; export JSON `{ fileName: "jazlah-adha-2027-05-16-<8 chars of V1 id>.csv", content }`, UTF-8 BOM, CRLF, one row per line of orders not cancelled (expired unpaid excluded), sorted by slot start then order number, columns of §5.2 (no «المتجر» with `vendorId`); a non-season date → 404. The slaughter list is the admin export only; a vendor-side list is not built (`docs/frontend/not-built-yet.md`) | #132 export, §5.2 |
| ADH-64 | flag `adha` off | season active, carts exist | admin and public season GETs; catalog and search; product detail; add P-ADH-1; vendor creates a product `orderType: "adha"`; `GET /cart`; days; payment-methods; `POST /orders` with an existing Adha cart | 0 | every `/adha-season` route **404 `FEATURE_DISABLED`** `details.feature: "adha"`; P-ADH-1 absent from lists, search and counts, detail 404 `NOT_FOUND`, add → 409 `PRODUCT_UNAVAILABLE`; product create → `FEATURE_DISABLED`; the cart line `isAvailable:false`, issue `ITEM_UNAVAILABLE`, `canCheckout:false`; days `{ "items": [] }`; no `cod`; placing → 409 `ITEM_UNAVAILABLE`, no order | DoD flag off (L-7), §1 |
| ADH-65 | flag back on | after ADH-64 | repeat ADH-03 | — | season days back; `carcasses_booked` unchanged | the flag hides, it doesn't delete |
| ADH-66 | 1.0 compat, flags off | prod-like settings (all flags off) | 1.0 calls: catalog, cart, `checkout/days`, `payment-methods`, `orders`, `public/settings/client` | regular W-cart money unchanged | responses equal develop before #131 except additive fields: `orderType` (#126), `fulfilment.slot: null`, `label/hijriDay/slots: null`, `adha: null` on orders, `features.adha: false`; no new `reason` value appears | DoD 1.0 compat, §9 |
| ADH-67 | 1.0 app, flag on | `adha` on, 1.0 client (no Adha UI) | 1.0 adds P-ADH-1, sets fulfilment without `slotId`; then, with a valid fulfilment (E1-AM), places COD | 0; no order | fulfilment → 422 `ADHA_SLOT_REQUIRED` `missing`; COD not listed, placing COD → 422 `PAYMENT_METHOD_NOT_AVAILABLE` (the COD refusal itself, after the fulfilment step), no order; 1.0 does see Adha products with the flag on and cannot finish the purchase; that is why the three flags stay off in production until v1.1 is the forced version (precondition above) | 1.0 can't book an Adha order with cash |
| ADH-68 | Sahm Al-Khair boundary | charity flag on, season active | `charity` share purchase during the season | the charity amounts as before | the charity contribution/sacrifice flow is unchanged: not a cart, no `ADHA_CART_ISOLATED`, does not count against Adha slots | season doesn't leak into charity sacrifices |

58 rows. AR/EN and RTL for the season banner, day/slot picker and the isolation dialog are covered by the #133/#132 client QA. They are not listed here.

### Money facts from the current code

- Prices include VAT. VAT = round half up of `total × 15 / 115`: `src/common/money/vat.constants.ts:2-7`, `src/common/money/money.ts:95-112` (integer `floor((2·x·15 + 115) / 230)`), applied in `modules/cart/domain/price-cart.ts:77-80` and `modules/orders/domain/price-order.ts:35-45`.
- Order total = subtotal − coupon − points + delivery fee (`price-order.ts:35`). The delivery fee only applies to delivery (`cart/application/cart-pricer.ts:66-67`).
- Vendor sale = itemsGross net of VAT, and commission = round half up of bp/10 000 (`finance/domain/sale-of.ts:12-15`, `net-of-vat.ts:5-8`). itemsGross = subtotal unless a store-funded coupon applies, so points don't reduce it (`finance/infrastructure/orders-order-sales.ts:39-41`).
- Loyalty defaults: 1 point = 1 halala, minimum 500, at most 50% (`loyalty/domain/default-loyalty-settings*.ts`). Redeemed points come back once on cancel (`loyalty/application/apply-order-points.use-case.ts:37`).
- Cancellation quote fee is always 0 (`refunds/application/quote-order-cancellation.use-case.ts:33-34`).

### Decided by the manager (2026-12-23)

1. **1.0 with the flag on** (ADH-67): 1.0 sees Adha products and can't finish the purchase (`ADHA_SLOT_REQUIRED`). So `occasions`, `kitchens` and `adha` stay off in production until v1.1 is the forced minimum version (the precondition at the top).
2. **Slaughter list** (ADH-63): the admin export only; the vendor-side list is not built yet.
3. **Rows set to today's code by the #136 journeys** (2026-12-23): ADH-07 days after `lastBookingDate` are `{ "items": [] }`; ADH-61 an admin is cut off by staff deactivation (401 `UNAUTHORIZED`). The per-request guard does not read an admin's `disabled_at`; no route sets it, so this predates #131 and is left for the final QA. ADH-67 places COD after a valid fulfilment, so the 422 is the COD refusal itself. ADH-16 uses P-ADH-J, JAZLA's own Adha product, since #126 keeps cook options for JAZLA's products only.
