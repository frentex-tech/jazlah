# Scheduling test plan (SCH-QA-1)

Which days a customer can choose, and why a day is refused: FR-SCH-03 (cut-off per order type, Riyadh time), FR-SCH-05 (closed days by scope), FR-SCH-06 (daily capacity), FR-SCH-07 (pause). Every row below is one automated test in `services/api/test/scheduling.e2e-spec.ts`, named by its id (`node scripts/e2e.mjs test/scheduling.e2e-spec.ts --passWithNoTests` from `services/api/`; it runs in the serial settings phase).

## How the cases run

- **Frozen time.** The app's shared `CLOCK` (`src/common/time/clock.port.ts`) is replaced by a `FixedClock` set per case; nothing reads the real time and nothing sleeps. "D0" is **2027-03-10** (a Wednesday) in Riyadh; D+n is n days later. Times are Riyadh wall-clock (UTC+3) unless a UTC instant is given.
- **Baseline settings** (written to the operations settings row before every case; the row is restored when the suite ends):

  | Setting | Value |
  |---|---|
  | cut-offs | ready meat 12:00 + 0 days; carcass 10:00 + 1; cooked 14:00 + 0; occasion 16:00 + 2; adha 20:00 + 3 |
  | booking horizon | 14 days (today to today + 13) |
  | closed days | none |
  | default capacity | 40 orders, 10 carcasses a day |
  | pause | off |
  | minimum order, cash on delivery | 0; on, no cap, review |

  Default clock: D0 09:00.
- **Through HTTP or the service.** Carts hold only ready meat in Sprint 3 (DECISIONS.md, "Every cart order is `ready_meat`"), so the days route, `PATCH /v1/customer/cart/fulfilment` and `POST /v1/customer/orders` are tested with ready meat. The other kinds of order and mixed carts are asked of `SchedulingService.availableDays` in the same app (same settings row, same day rows), which those routes call. Capacity with carcasses is asked of `CapacityService.reserve`, which placing an order calls.

## Cases

| Id | Rule | Setup (on top of the baseline) | Frozen Riyadh time | Request | Expected |
|---|---|---|---|---|---|
| CUT-01 | cut-off, before | ready meat 12:00 + 0 | D0 11:59 | `GET /checkout/days?method=delivery` | first available D0; no PAST_CUTOFF day |
| CUT-02 | cut-off, exactly at it counts as before | ready meat 12:00 + 0 | D0 12:00 | days, delivery | first available D0 |
| CUT-03 | cut-off, after | ready meat 12:00 + 0 | D0 12:01 | days, delivery | D0 PAST_CUTOFF; first available D+1 |
| CUT-04 | lead days | ready meat 12:00 + 2 | D0 10:00 | days, delivery | D0, D+1 PAST_CUTOFF; first D+2 |
| CUT-05 | lead days plus after cut-off | ready meat 12:00 + 2 | D0 12:01 | days, delivery | D0 to D+2 PAST_CUTOFF; first D+3 |
| CUT-06 | no cut-off time: lead days only | ready meat null + 1 | D0 23:59 | days, delivery | D0 PAST_CUTOFF; first D+1 |
| TYP-01 | carcass before cut-off | baseline | D0 09:59 | `availableDays([carcass])` | first D+1 |
| TYP-02 | carcass after cut-off | baseline | D0 10:01 | `availableDays([carcass])` | first D+2 |
| TYP-03 | cooked before cut-off | baseline | D0 13:59 | `availableDays([cooked])` | first D0 |
| TYP-04 | cooked after cut-off | baseline | D0 14:01 | `availableDays([cooked])` | first D+1 |
| TYP-05 | occasion before cut-off | baseline | D0 15:59 | `availableDays([occasion])` | first D+2 |
| TYP-06 | occasion after cut-off | baseline | D0 16:01 | `availableDays([occasion])` | first D+3 |
| TYP-07 | adha before cut-off | baseline | D0 19:59 | `availableDays([adha])` | first D+3 |
| TYP-08 | adha after cut-off | baseline | D0 20:01 | `availableDays([adha])` | first D+4 |
| MID-01 | today is the Riyadh day | baseline | D0 00:30 (2027-03-09T21:30Z, the previous UTC day) | days, pickup | list starts D0; D0 available |
| MID-02 | the Riyadh day before midnight | baseline | D-1 23:59 (2027-03-09T20:59Z) | days, pickup | list starts D-1, PAST_CUTOFF; first D0 |
| MIX-01 | mixed cart: the latest earliest day | baseline | D0 11:00 | `availableDays([ready_meat, carcass])` and reversed | ready meat alone D0, carcass alone D+2, mixed D+2 in either order |
| HOR-01 | horizon, default 14 (delivery and pickup) | baseline | D0 09:00 | days, each method | exactly D0 to D+13; D+13 available; no VENDOR_CLOSED |
| HOR-02 | horizon boundary | baseline | D0 09:00 | `PATCH /cart/fulfilment` pickup D+13, then D+14 | D+13: 200; D+14: 409 DAY_NOT_AVAILABLE, `details.reason` OUTSIDE_HORIZON |
| HOR-03 | horizon follows the setting | horizon 7 | D0 09:00 | days, pickup; fulfilment D+7 | D0 to D+6; D+7 OUTSIDE_HORIZON |
| HOR-04 | lead days as long as the horizon | ready meat 12:00 + 14 | D0 09:00 | days, pickup | 14 days, every one PAST_CUTOFF |
| CLS-01 | closed day, scope both | D+1 closed `both` | D0 09:00 | days, delivery and pickup | D+1 CLOSED for both; D+2 open |
| CLS-02 | closed day, scope delivery | D+1 closed `delivery` | D0 09:00 | days, delivery and pickup | delivery D+1 CLOSED; pickup D+1 open |
| CLS-03 | closed day, scope pickup | D+1 closed `pickup` | D0 09:00 | days, delivery and pickup | pickup D+1 CLOSED; delivery D+1 open |
| CLS-04 | choosing a closed day | D+1 closed `pickup` | D0 09:00 | fulfilment pickup D+1 | 409 DAY_NOT_AVAILABLE, `details.reason` CLOSED |
| CAP-01 | vendor's own day limit reached | day row D+2: limit 2, booked 2 | D0 09:00 | days, pickup; fulfilment D+2 | D+2 FULL; 409 DAY_FULL |
| CAP-02 | one place left | day row D+2: limit 2, booked 1 | D0 09:00 | days, pickup; fulfilment D+2 | D+2 available; 200 |
| CAP-03 | default limit counts placed orders | 1 order a day; customer B chose D0 first | D0 09:00 | customer A places on D0; B reads days, then places | B's D0 FULL; B's placing 409 DAY_FULL |
| CAP-04 | carcass capacity | default 10 carcasses | D0 09:00 | `CapacityService.reserve` on D+3 with 11, then 10, then 1 | DAY_FULL, reserved, DAY_FULL |
| CAP-05 | a rejected order frees its day | 1 order a day; an order placed on D+1 | D0 09:00 | vendor moves it to `cancelled`; days, fulfilment D+1 | D+1 FULL before; open and choosable after |
| PAU-01 | pause blocks the days route | paused, both messages | D0 09:00 | days, pickup; then resumed | 409 ORDERING_PAUSED, `details` with both messages; after resume first D0 |
| PAU-02 | pause blocks choosing a day | paused | D0 09:00 | fulfilment pickup D0 | 409 ORDERING_PAUSED with the messages |
| PAU-03 | pause blocks placing | D0 chosen, then paused | D0 09:00 | `POST /customer/orders` | 409 ORDERING_PAUSED; no order |
| DNA-01 | choosing a day past its cut-off | baseline | D0 12:01 | fulfilment pickup D0 | 409 DAY_NOT_AVAILABLE, `details.reason` PAST_CUTOFF |
| DNA-02 | the day is checked again at placing | D0 chosen at D0 11:00 | D0 12:01 | `POST /customer/orders` | 409 DAY_NOT_AVAILABLE, `details.reason` PAST_CUTOFF |

35 rows; HOR-01 runs once per method, so the suite has 36 tests.

## Not covered (the code does not implement it yet)

| Asked by | Rule | Why not tested |
|---|---|---|
| SCH-API-2 | pickup VENDOR_CLOSED (vendor working hours) | The reason exists in `DAY_UNAVAILABLE_REASONS` but `computeCheckoutDays` never answers it: vendors have no working hours in Sprint 3 (DECISIONS.md, "Pickup in Sprint 3 follows the operations settings"). HOR-01 checks that no day answers it. |
| SCH-API-2, FR-SCH-06 | a day FULL in the days list because of carcasses | `computeCheckoutDays` compares orders only, and `AvailableDaysRequest` carries no carcass count; carcasses are refused only at placing (`CapacityService.reserve`, CAP-04). Every cart has 0 carcasses in Sprint 3 (DECISIONS.md, "Every cart order is `ready_meat`"). |
| SCH-QA-1 | carcass, cooked, occasion, adha and mixed carts through the cart and the days route | Products carry no order type yet, so every cart is ready meat; these are tested on `SchedulingService` instead (TYP-*, MIX-01). |
| Sprint 3 contract | a day freed when an unpaid order passes `expiresAt` | Only cash on delivery exists: orders have no `expiresAt` and no payment timeout yet (online payment comes after November 30). The release that exists, a rejected order, is CAP-05. |
| SCH-DSH-1 | per-vendor capacity set through the admin routes | `/v1/admin/vendors/{id}/capacity` answers NOT_IMPLEMENTED; CAP-01 and CAP-02 write the day row directly. |
