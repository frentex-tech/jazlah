# Eid al-Adha season contract («موسم الأضاحي») — ADH-API-1 (#131)

This contract covers issue #131 (FR-ADH-01 to 04 and FR-ADM-13) and the v1.1 Part 3 playbook (§2). Three clients build against it: the dashboard (#132 ADH-DSH-1), the mobile app (#133 ADH-MOB-1) and Kerolles' website. Mocks must use these JSON examples exactly. After this file merges, any change needs the manager's OK and an edit to this file in the same API PR.

Conventions are those of `docs/frontend/conventions.md` and `docs/frontend/errors.md`:

- **Money:** integer halalas, VAT included.
- **Dates:** a day is `yyyy-MM-dd` in Riyadh time. A time of day is `HH:mm` in Riyadh. An instant is ISO 8601 UTC. Clients format every date and time for display and never show ISO.
- **Errors:** every error is `{ code, message, details?, requestId }`, with `message` in AR or EN by `Accept-Language`.

## 0. What exists today, and what this adds

| Today (develop)                                                                                    | This contract                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OrderType` already has `adha`. Products carry no order type, so every cart is `ready_meat`.       | `products.order_type` (`ready_meat`, `cooked` or `adha`) comes **from #126** (KIT-API-1, migration `20261223000100`), as do the cart and order types computed from the lines (`order-types-of.ts`). #131 depends on #126 and uses its `adha` value. |
| Scheduling gives a day with one window. Capacity is counted per vendor per day (`day_capacities`). | Season days with **slots**. Capacity is counted per vendor per slot, in carcasses (`adha_slot_bookings`), separately from ordinary days.                                                                                                            |
| COD is never offered for `adha` (`cod.allowedOrderTypes` default).                                 | The rule becomes absolute: `adha` cannot be added to `cod.allowedOrderTypes`.                                                                                                                                                                       |
| Customer cancel depends only on status (`pending_payment`, `new` or `confirmed`).                  | Adha orders also need `now ≤ cancelUntil` (`cancelUntilHoursBefore`).                                                                                                                                                                               |
| No `adha` flag.                                                                                    | The `adha` flag is added by JAZ-API-1's flags PR. This PR uses it.                                                                                                                                                                                  |

## 1. Flag `adha`

`features.adha` is off by default and stays off in production. It gates **everything** below.

| While `adha` is off                                                    | Result                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every `/adha-season` route (admin and public)                          | `FEATURE_DISABLED` (404), `details.feature = "adha"`                                                                                                                                                                                                                                                                                                                                               |
| Products with `orderType = "adha"`                                     | Hidden from every public list and search. The detail route is `NOT_FOUND`, as for any hidden product. A cart line becomes `isAvailable: false`, and checkout answers `ITEM_UNAVAILABLE`.                                                                                                                                                                                                           |
| Vendor or admin creating or editing a product with `orderType: "adha"` | `FEATURE_DISABLED`                                                                                                                                                                                                                                                                                                                                                                                 |
| `GET /v1/customer/checkout/days` and the cart                          | Exactly as today for regular carts. A cart that still holds an Adha line (added before the flag or the season went off) shows it `isAvailable: false` with an `ITEM_UNAVAILABLE` issue and `canCheckout: false`; `/checkout/days` answers `{ "items": [] }`, `payment-methods` still never lists `cod`, and placing answers `ITEM_UNAVAILABLE`. The customer removes the line or empties the cart. |
| Clients                                                                | Hide every entry point: the season banner, the seasonal theme, the dashboard «موسم الأضاحي» menu item and its board, and the product form's «أضحية» type. No counts, no badges.                                                                                                                                                                                                                    |

Adha products are also hidden when the flag is **on** but the season is inactive, or its `phase` is `closed` (§2.3). They show again when the phase opens. Visibility is read live. The public product cache holds answers for 30 s, and every season write clears it.

## 2. The season (admin)

There is one season row (a singleton), edited before each Eid. Staff permissions:

- `settings` for GET, PUT, activate and deactivate.
- `orders` for the board and the export.

A staff member without the area gets `PERMISSION_DENIED` (403, `details.permission`). Another audience's token (customer, vendor) gets `FORBIDDEN` (403).

### 2.1 `GET /v1/admin/adha-season`

Answers the season as below. Before the first PUT it answers `NOT_FOUND` (404): the dashboard then shows the empty form.

```json
{
  "id": "6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b",
  "hijriYear": 1448,
  "isActive": false,
  "phase": "closed",
  "bookingOpensAt": "2027-04-25T21:00:00.000Z",
  "earlyBookingEndsAt": "2027-05-05T20:59:59.000Z",
  "lastBookingDate": "2027-05-15",
  "eidDate": "2027-05-16",
  "cancelUntilHoursBefore": 48,
  "days": [
    {
      "date": "2027-05-16",
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "methods": "both",
      "cookingAllowed": false,
      "allowedCuts": [
        {
          "id": "0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21",
          "name": { "ar": "أرباع", "en": "Quarters" }
        },
        {
          "id": "5d2c9a10-1e3f-4b6a-8c7d-9e0f1a2b3c4d",
          "name": { "ar": "تفصيل ثلاجة", "en": "Fridge cut" }
        }
      ],
      "slots": [
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000001",
          "start": "07:00",
          "end": "11:00",
          "capacity": 30
        },
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000002",
          "start": "13:00",
          "end": "17:00",
          "capacity": 20
        }
      ],
      "capacity": 50
    },
    {
      "date": "2027-05-17",
      "label": { "ar": "أول أيام التشريق", "en": "1st day of Tashreeq" },
      "hijriDay": 11,
      "methods": "delivery",
      "cookingAllowed": true,
      "allowedCuts": [
        {
          "id": "0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21",
          "name": { "ar": "أرباع", "en": "Quarters" }
        },
        {
          "id": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
          "name": { "ar": "مفروم", "en": "Minced" }
        }
      ],
      "slots": [
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000003",
          "start": "08:00",
          "end": "14:00",
          "capacity": 40
        }
      ],
      "capacity": 40
    }
  ],
  "updatedAt": "2026-12-23T12:00:00.000Z",
  "updatedBy": { "id": "c0ffee00-1111-4222-8333-444455556666", "name": "سارة" }
}
```

Field rules (all computed by the API, none stored twice):

- **Capacity:** `capacity` on a slot or a day is in carcasses **per vendor**. A day's `capacity` is the sum of its slots' capacities.
- **Labels:** `label` and `hijriDay` come from the day's offset to `eidDate`:

  | Offset | `hijriDay` | Label AR          | Label EN            |
  | ------ | ---------- | ----------------- | ------------------- |
  | 0      | 10         | يوم العيد         | Eid day             |
  | 1      | 11         | أول أيام التشريق  | 1st day of Tashreeq |
  | 2      | 12         | ثاني أيام التشريق | 2nd day of Tashreeq |
  | 3      | 13         | ثالث أيام التشريق | 3rd day of Tashreeq |

- **Ordering:** `days` are sorted by date, and each day's `slots` by start time.
- **Cuts:** `allowedCuts` are catalog cutting styles. This is how a day stops offering a cut, e.g. no «مفروم» on Eid day. `GET /v1/admin/lists/cutting-styles` needs the `catalog` permission, so the season form uses a new picker route under `settings`: `GET /v1/admin/adha-season/cutting-styles`, which answers `{ "items": [{ "id", "name": { "ar", "en" } }] }`, every **active** cutting style, oldest first, not paged.
- **Methods:** `methods` is `delivery`, `pickup` or `both`, the same enum as the product's `fulfilment`.
- **Cooking:** `cookingAllowed` says whether a line with a cook option (`cookDishId`, KIT-API-1) may book this day.
- **Phase:** see §2.3.

### 2.2 `PUT /v1/admin/adha-season`

Replaces the whole season. `isActive` is not part of the body. It answers exactly what the next GET answers. Audited as `adha.season.updated`, with before and after. It is allowed while the season is active, for example to move `eidDate` after the moon sighting.

```json
{
  "hijriYear": 1448,
  "bookingOpensAt": "2027-04-25T21:00:00.000Z",
  "earlyBookingEndsAt": "2027-05-05T20:59:59.000Z",
  "lastBookingDate": "2027-05-15",
  "eidDate": "2027-05-16",
  "cancelUntilHoursBefore": 48,
  "days": [
    {
      "date": "2027-05-16",
      "methods": "both",
      "cookingAllowed": false,
      "allowedCutIds": [
        "0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21",
        "5d2c9a10-1e3f-4b6a-8c7d-9e0f1a2b3c4d"
      ],
      "slots": [
        { "start": "07:00", "end": "11:00", "capacity": 30 },
        { "start": "13:00", "end": "17:00", "capacity": 20 }
      ]
    }
  ]
}
```

**Slot identity:** a slot is identified by `(date, start)`. A slot kept with the same date and start keeps its `id` and its bookings. Its `end` and `capacity` can change.

**Validation:** `VALIDATION_FAILED` (400), with `details: [{ field, constraints }]`. Field and rule errors answer in one pass: every failing row below at once, a rule that reads a field already refused skipped.

| Field                              | Rule                                                                                                                              | Constraint name                               |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `hijriYear`                        | integer, 1440 to 1600                                                                                                             | `min`, `max`                                  |
| `bookingOpensAt`                   | ISO instant with its time and zone; a date alone (`2027-04-26`) is refused                                                        | `isISO8601`                                   |
| `earlyBookingEndsAt`               | ISO instant (as `bookingOpensAt`) or null (null: no early phase), from `bookingOpensAt` to the end of `lastBookingDate` in Riyadh | `beforeBookingOpens`, `afterLastBookingDate`  |
| `bookingOpensAt`                   | not after the end of `lastBookingDate`                                                                                            | `afterLastBookingDate`                        |
| `lastBookingDate`, `eidDate`       | `yyyy-MM-dd`                                                                                                                      | `isCalendarDate`                              |
| `lastBookingDate`                  | not after the last day in `days`                                                                                                  | `afterLastDay`                                |
| `cancelUntilHoursBefore`           | integer, 0 to 168 (default 48)                                                                                                    | `min`, `max`                                  |
| `days`                             | 0 to 4 entries (0 is allowed while inactive)                                                                                      | `arrayMaxSize`                                |
| `days.<i>.date`                    | from `eidDate` to `eidDate + 3`                                                                                                   | `outsideEidDays`                              |
| `days.<i>.date`                    | not repeated                                                                                                                      | `isNotRepeated`                               |
| `days.<i>.date`                    | not in the past (a day already saved is spared)                                                                                   | `notPast`                                     |
| `days.<i>.methods`                 | `delivery`, `pickup` or `both`                                                                                                    | `isIn`                                        |
| `days.<i>.allowedCutIds`           | 1 to 50 ids, each an existing **active** cutting style, no repeats                                                                | `arrayMinSize`, `unknownCut`, `isNotRepeated` |
| `days.<i>.slots`                   | 1 to 12 slots                                                                                                                     | `arrayMinSize`, `arrayMaxSize`                |
| `days.<i>.slots.<j>.start`, `.end` | `HH:mm`                                                                                                                           | `isTimeOfDay`                                 |
| `days.<i>.slots.<j>.end`           | after `start`                                                                                                                     | `endBeforeStart`                              |
| `days.<i>.slots.<j>`               | does not overlap another slot of the day                                                                                          | `overlaps`                                    |
| `days.<i>.slots.<j>.capacity`      | integer, 1 to 10000                                                                                                               | `min`, `max`                                  |

**Business refusals** (409; the PUT changes nothing):

| Code                         | When                                                                                                                                                                                                                                                                                       | `details`                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `ADHA_SLOT_HAS_BOOKINGS`     | The body drops a slot or day that has a live booking (any vendor): carcasses still counted in it (a carcass kept by an order cancelled after preparing counts), or an order not cancelled referring to it (`booked` may then be 0). A slot whose orders are all cancelled is removed (§7). | `{ date, start, booked }`                    |
| `ADHA_CAPACITY_BELOW_BOOKED` | A slot's new capacity is below the bookings of one vendor in it                                                                                                                                                                                                                            | `{ date, start, capacity, maxVendorBooked }` |
| `ADHA_SEASON_EMPTIED`        | The season is active and `days` is empty                                                                                                                                                                                                                                                   | –                                            |

Other errors: `FEATURE_DISABLED`, `SERVICE_UNAVAILABLE`, and the admin auth errors.

### 2.3 Status machines

**Season:**

| From                 | Action                                  | To       | Who                   |
| -------------------- | --------------------------------------- | -------- | --------------------- |
| inactive (or no row) | `POST /v1/admin/adha-season/activate`   | active   | admin with `settings` |
| active               | `POST /v1/admin/adha-season/deactivate` | inactive | admin with `settings` |

Both routes have no body and answer the season (the GET shape). They are audited as `adha.season.activated` and `adha.season.deactivated`. Repeating one answers the same season and writes no new audit entry.

| Code                  | Status | When                                                       |
| --------------------- | ------ | ---------------------------------------------------------- |
| `NOT_FOUND`           | 404    | Activate before any PUT                                    |
| `ADHA_SEASON_NO_DAYS` | 409    | Activate with no day, or a day with no slot                |
| `ADHA_SEASON_ENDED`   | 409    | Activate when the last season day is before today (Riyadh) |

Deactivating keeps orders already placed: they follow the normal order statuses. It hides Adha products and refuses new Adha checkouts (`ITEM_UNAVAILABLE`).

**Phase (computed on every read, never stored):**

| Condition, in order              | `phase`  | AR (client)                           | EN (client)                              |
| -------------------------------- | -------- | ------------------------------------- | ---------------------------------------- |
| Flag off, or season inactive     | `closed` | الحجز مغلق                            | Booking closed                           |
| now < `bookingOpensAt`           | `closed` | يبدأ الحجز {bookingOpensAt formatted} | Booking opens {bookingOpensAt formatted} |
| now < `earlyBookingEndsAt`       | `early`  | الحجز المبكر متاح                     | Early booking open                       |
| Riyadh today ≤ `lastBookingDate` | `direct` | الحجز متاح                            | Booking open                             |
| otherwise                        | `closed` | انتهى الحجز                           | Booking ended                            |

Adha products are purchasable only in `early` or `direct`. The two open phases have **the same rules and prices**: `early` is a label the apps show. ASSUMPTION, for the manager: if early booking must carry a price or other difference, that is a contract change.

**Orders** have no new status. They use the normal `OrderStatus`, and `orderType` is `adha`.

## 3. Public and customer reads

### 3.1 `GET /v1/public/adha-season`

No auth. `FEATURE_DISABLED` while the flag is off. `NOT_FOUND` when there is no season or it is inactive: hide the seasonal UI. The answer is read from the database on each request, with no server cache, so an admin change shows on the next read. Clients may cache it for up to 60 s (the "shows within a minute" acceptance).

```json
{
  "hijriYear": 1448,
  "phase": "early",
  "bookingOpensAt": "2027-04-25T21:00:00.000Z",
  "earlyBookingEndsAt": "2027-05-05T20:59:59.000Z",
  "lastBookingDate": "2027-05-15",
  "eidDate": "2027-05-16",
  "cancelUntilHoursBefore": 48,
  "days": [
    {
      "date": "2027-05-16",
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "methods": "both",
      "cookingAllowed": false,
      "slots": [
        { "start": "07:00", "end": "11:00" },
        { "start": "13:00", "end": "17:00" }
      ]
    }
  ]
}
```

It carries no capacity, because capacity is per vendor (§3.2).

### 3.2 `GET /v1/public/adha-season/days?vendorId=…&productId=…`

No auth. `vendorId` is required. `productId` is optional and must be one of that vendor's visible Adha products. Errors:

- `FEATURE_DISABLED`.
- `NOT_FOUND` when the season is inactive, the vendor is not active, or `productId` is not one of its visible Adha products.
- `VALIDATION_FAILED` for a missing or malformed id.

This is the day picker of the product page, before anything is in the cart.

```json
{
  "vendorId": "7e1f…",
  "phase": "direct",
  "days": [
    {
      "date": "2027-05-16",
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "methods": "both",
      "cookingAllowed": false,
      "capacity": 50,
      "remaining": 12,
      "isAvailable": true,
      "slots": [
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000001",
          "start": "07:00",
          "end": "11:00",
          "capacity": 30,
          "remaining": 0,
          "isAvailable": false
        },
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000002",
          "start": "13:00",
          "end": "17:00",
          "capacity": 20,
          "remaining": 12,
          "isAvailable": true
        }
      ],
      "cuts": [
        {
          "cutId": "0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21",
          "name": { "ar": "أرباع", "en": "Quarters" },
          "available": true,
          "unavailableReason": null
        },
        {
          "cutId": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
          "name": { "ar": "مفروم", "en": "Minced" },
          "available": false,
          "unavailableReason": {
            "ar": "هذا التقطيع غير متاح في هذا اليوم",
            "en": "This cut is not available on this day"
          }
        }
      ]
    }
  ]
}
```

- **Remaining:** `remaining = capacity − booked` for **this vendor**, never below 0. A booking counts while its order is not cancelled. An unpaid order past `expiresAt` counts as released, the same rule as today's day capacity.
- **Availability:** a slot or day is `isAvailable: false` when `remaining` is 0. Every day is `isAvailable: false` when `phase` is `closed`. Days that `cutoffs.adha` puts past their cut-off (lead days and time, from the operations settings) are `isAvailable: false` too.
- **No Adha product:** an active vendor with no visible Adha product (without `productId`) answers `days: []`, so no capacity shows for a vendor that sells nothing for Eid.
- **Cuts:** `cuts` lists the cutting styles the vendor's visible Adha products offer (only `productId`'s when it is sent). `available` is whether the day's `allowedCutIds` holds the cut.
- **Freshness:** not cached, so `remaining` is live. The final word is still the reservation at place-order (§4.4).

## 4. Cart, scheduling, checkout

### 4.1 Products

- **From #126:** product create and edit (vendor and admin) take an optional `orderType`: `ready_meat` (the default), `cooked` or `adha`, and every product response (vendor, admin, public) gains `orderType` (additive). The column, its DTOs and the line-based cart and order types are #126's; the kitchens contract owns their shape.
- **Added by #131:** `orderType: "adha"` while the `adha` flag is off is `FEATURE_DISABLED` (§1), an Adha product needs at least one cutting option, and the visibility rules of §1 and §2.3. `fulfilment` stays as it is.

### 4.2 Cart isolation: `ADHA_CART_ISOLATED` (409)

`POST /v1/customer/cart/items` refuses an Adha product into a cart that has non-Adha lines (`ready_meat` or `cooked`), and a non-Adha product into a cart that has Adha lines. An Adha product with a cook option is still an Adha line:

```json
{
  "code": "ADHA_CART_ISOLATED",
  "message": "الأضحية لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل",
  "details": { "cartOrderType": "ready_meat", "productOrderType": "adha" },
  "requestId": "…"
}
```

The EN message is "An Adha order needs its own cart. Empty your cart to continue."

- **Order of checks:** isolation is checked before `CART_VENDOR_MISMATCH`.
- **Mobile dialog:** show the error `message` with two buttons, «تفريغ السلة والمتابعة» / "Empty cart and continue" and «إلغاء» / "Cancel".
- **Continue:** resend the same `POST /v1/customer/cart/items` with `"replaceCart": true`. No new endpoint. **This extends `replaceCart`:** today it empties the cart only when the store differs. From #131 it also empties the cart, and clears the fulfilment, when the order types differ (same store or not), then adds the line, in one transaction. `DELETE /v1/customer/cart` then add also works, in two requests.
- **Merge:** the guest merge (`POST /v1/customer/cart/merge`) never refuses (as today). An order-type difference is treated like a different store: the guest cart replaces the account cart, and the answer says `replacedPreviousCart: true`.

The cart and line `orderType` fields come from #126. With this rule, a cart holding an Adha line is always `adha`.

### 4.3 Days and slots for an Adha cart

`GET /v1/customer/checkout/days?method=delivery|pickup` keeps its shape. For an Adha cart it answers **season days only**, with these differences:

- **Ignored:** the booking horizon, the closed days and the ordinary day capacity. Season days are separate from ordinary days (FR-ADH-02).
- **Still applied:** `cutoffs.adha` and the pause (`ORDERING_PAUSED`).
- **Methods:** a day whose `methods` does not include `method` is left out.
- **New fields** on each item, `null` for ordinary days:
  - `label`
  - `hijriDay`
  - `slots[]`, shaped as in §3.2 for the cart's vendor
- **`reason` values for Adha carts only** (a 1.0 app never has an Adha cart):

  | `reason`              | When                                                             |
  | --------------------- | ---------------------------------------------------------------- |
  | `FULL`                | Every slot of the day is full for the cart's vendor              |
  | `PAST_CUTOFF`         | Past `cutoffs.adha` or `lastBookingDate`                         |
  | `CUT_NOT_ALLOWED`     | A line's cut is not in the day's `allowedCutIds`                 |
  | `COOKING_NOT_ALLOWED` | A line has a cook option and the day has `cookingAllowed: false` |

```json
{
  "items": [
    {
      "date": "2027-05-16",
      "isAvailable": true,
      "reason": null,
      "window": { "start": "07:00", "end": "17:00" },
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "slots": [
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000001",
          "start": "07:00",
          "end": "11:00",
          "capacity": 30,
          "remaining": 0,
          "isAvailable": false
        },
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000002",
          "start": "13:00",
          "end": "17:00",
          "capacity": 20,
          "remaining": 12,
          "isAvailable": true
        }
      ]
    }
  ]
}
```

`window` on an Adha day runs from its first slot's start to its last slot's end.

**Remaining counts carcasses.** One Adha line's `quantity` is that many carcasses, so a slot needs `remaining ≥` the sum of the cart's Adha quantities.

`SchedulingService` keeps its method names; the changes are additive:

- `availableDays({ vendorId, method, orderTypes: ['adha'] })` returns the season days above. Full slots are listed with `remaining: 0`, `isAvailable: false`, as in §3.2.
- `assertDayAvailable(request, date)` gains an optional `slotId`, required for Adha. `CheckoutDay` gains `label`, `hijriDay` and `slots` (null for ordinary days).
- The slot counting is a new `AdhaCapacityService` (in `adha/`) that scheduling calls. It reuses the `CapacityService` pattern: insert the row if missing, then one conditional UPDATE, `booked + n <= capacity`. There is no lock.

### 4.4 `PATCH /v1/customer/cart/fulfilment` and placing

The body gains `slotId` (uuid). It is required for an Adha cart and refused for an ordinary one.

```json
{
  "method": "delivery",
  "addressId": "3c1d…",
  "date": "2027-05-16",
  "slotId": "a1b2c3d4-0000-4000-8000-000000000002"
}
```

| Code                       | Status | When                                                                                                                                                                    |
| -------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ADHA_SLOT_REQUIRED`       | 422    | Adha cart without `slotId`, a `slotId` that is not a slot of `date`, or a `slotId` sent for an ordinary cart. `details.reason`: `missing`, `notOnDate` or `notAdhaCart` |
| `DAY_NOT_AVAILABLE`        | 409    | `date` is not a season day, or the day is past its cut-off. `details.reason` as in §4.3, plus `NOT_SEASON_DAY`                                                          |
| `DAY_FULL`                 | 409    | The slot has fewer remaining than the cart's carcasses. `details: { slotId, remaining }`                                                                                |
| `ADHA_CUT_NOT_ALLOWED`     | 422    | A line's cut is not allowed that day. `details: { date, lineIds, allowedCutIds }`                                                                                       |
| `ADHA_COOKING_NOT_ALLOWED` | 422    | A line with a cook option, on a day with `cookingAllowed: false`. `details: { date, lineIds }`                                                                          |
| `FULFILMENT_NOT_SUPPORTED` | 422    | The day's `methods` excludes `method` (existing code)                                                                                                                   |

The cart's `fulfilment` gains `slot: { id, start, end } | null`. For Adha, `window` is the slot's window, for pickup too.

`POST /v1/customer/orders` runs the same checks again, then **reserves the slot** for the vendor in the order's transaction (`DAY_FULL` on a race). Adha orders do not touch `day_capacities`: every path that reserves or releases capacity branches on `orderType` and uses `adha_slot_bookings` for Adha:

| Path                                                                                  | Adha behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Place order                                                                           | reserves the slot (`orders.carcasses` = the Adha quantities)                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Transition with `releaseCapacity` (cancel from `pending_payment`, `new`, `confirmed`) | releases the slot                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Unpaid expiry (on read, and `ExpireOrdersForDayUseCase`)                              | releases the slot                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Cancel after preparing started                                                        | keeps the slot booked (the carcass is already slaughtered), as day capacity today                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `POST /v1/admin/orders/{id}/reschedule` (ready or failed delivery)                    | the body gains `slotId`, required for an Adha order (`ADHA_SLOT_REQUIRED`); `date` must be a season day of the same season (`DAY_NOT_AVAILABLE`, `NOT_SEASON_DAY`). Moves the booking from the old slot to the new one atomically (`DAY_FULL` if the new slot is full). The same slot is `RESCHEDULE_SAME_DAY`. The new day must allow the order's lines as at checkout (§4.3; manager, final QA ADH-F3): `ADHA_CUT_NOT_ALLOWED` `{date, lineIds, allowedCutIds}`, `ADHA_COOKING_NOT_ALLOWED` `{date, lineIds}`. |

**Concurrency:** two parallel orders on the last carcass give one 201 and one `DAY_FULL`. This is proven by an e2e. A double submit with the same `Idempotency-Key` answers the first order (existing behaviour).

### 4.5 Payment: no COD, ever

- `GET /v1/customer/checkout/payment-methods` never lists `cod` for an Adha cart, and the cart's `orderType` decides it. `wallet`, `mada` and `card` follow today's rules. A wallet part with a card works as today.
- Placing with `paymentMethod: "cod"` gives `PAYMENT_METHOD_NOT_AVAILABLE` (422), `details.method = "cod"` (existing code).
- `PATCH /v1/admin/settings/operations` refuses `adha` in `cod.allowedOrderTypes` with `VALIDATION_FAILED` (`cod.allowedOrderTypes`, constraint `adhaNeverCod`). The migration also removes `adha` from that list if it was saved.

```json
{
  "items": [
    { "method": "mada", "isAvailable": true, "reason": null },
    { "method": "card", "isAvailable": true, "reason": null },
    {
      "method": "wallet",
      "isAvailable": false,
      "reason": "INSUFFICIENT_BALANCE"
    }
  ],
  "walletBalanceHalalas": 20000,
  "totalHalalas": 167500
}
```

### 4.6 Cancellation: `cancelUntilHoursBefore`

The deadline is `cancelUntil = (order date + slot start, Riyadh) − cancelUntilHoursBefore hours`. The setting comes from the season (default 48, range 0 to 168). The hours are fixed on the order when it is placed (`orders.adha_cancel_hours_before`): a later season save never moves the deadline of an order already placed, and an admin reschedule to another slot keeps the same hours before the new slot's start. Orders placed before this column took the season's hours at migration time.

| Route                                                                                                           | Adha rule                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/customer/orders/{id}/cancellation-quote`, `POST /v1/customer/orders/{id}/cancel` (flag `cancellation`) | Allowed when the status allows it today **and** now ≤ `cancelUntil`. After that: `ADHA_CANCEL_WINDOW_CLOSED` (409), `details: { cancelUntil }`. AR: «انتهت مدة إلغاء الأضحية، تواصل مع خدمة العملاء». EN: "The time to cancel this Adha order has passed. Please contact customer service." |
| Order response                                                                                                  | `canCancel` takes the window into account. A new field, `adha: { slotId, slotStart, slotEnd, cancelUntil } \| null`, is additive and `null` for other orders. Show «يمكنك الإلغاء حتى {cancelUntil formatted}».                                                                             |
| Admin cancel and refund (`POST /v1/admin/orders/{id}/cancel`)                                                   | Unchanged and not bound by `cancelUntil`: any stage before delivery, full or partial `refundHalalas`. `ORDER_TRANSITION_NOT_ALLOWED` once delivered, collected, cancelled or returned.                                                                                                      |

The refund path is the existing one: `refundTo` card or wallet, the card first as far as it can take, and the rest to the wallet. The slot is released only for a cancel from `pending_payment`, `new` or `confirmed` (§4.4). The customer rule needs both flags on: `cancellation` (the routes) and `adha`.

## 5. Daily board and the slaughter list (admin, permission `orders`)

### 5.1 `GET /v1/admin/adha-season/board?vendorId=…`

`vendorId` is optional and narrows the board to one vendor. Errors: `FEATURE_DISABLED`, `NOT_FOUND` (no season), `PERMISSION_DENIED`, `FORBIDDEN`. The client computes nothing.

```json
{
  "hijriYear": 1448,
  "phase": "direct",
  "thresholds": { "almostFullPercent": 80 },
  "vendorCount": 2,
  "days": [
    {
      "date": "2027-05-16",
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "booked": 88,
      "capacity": 100,
      "percent": 88,
      "status": "almost_full",
      "slots": [
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000001",
          "start": "07:00",
          "end": "11:00",
          "booked": 60,
          "capacity": 60,
          "percent": 100,
          "status": "full",
          "byMeatType": [
            {
              "meatTypeId": "11111111-…",
              "name": { "ar": "نعيمي", "en": "Naeemi" },
              "count": 52
            },
            {
              "meatTypeId": "22222222-…",
              "name": { "ar": "حاشي", "en": "Young camel" },
              "count": 8
            }
          ]
        },
        {
          "id": "a1b2c3d4-0000-4000-8000-000000000002",
          "start": "13:00",
          "end": "17:00",
          "booked": 28,
          "capacity": 40,
          "percent": 70,
          "status": "available",
          "byMeatType": [
            {
              "meatTypeId": "11111111-…",
              "name": { "ar": "نعيمي", "en": "Naeemi" },
              "count": 28
            }
          ]
        }
      ],
      "vendors": [
        {
          "vendorId": "7e1f…",
          "name": "ملحمة الريان",
          "booked": 38,
          "capacity": 50,
          "percent": 76,
          "status": "available"
        },
        {
          "vendorId": "8a2b…",
          "name": "جزلة",
          "booked": 50,
          "capacity": 50,
          "percent": 100,
          "status": "full"
        }
      ]
    }
  ]
}
```

- **Vendors counted:** the participating vendors are the active vendors with at least one published Adha product (`vendorCount`).
- **Capacity:** a slot's or day's `capacity` = the season capacity × `vendorCount` (or × 1 with `vendorId`).
- **Booked:** the slot bookings, the same count as the customer's remaining (§3.2): `booked = capacity − remaining` per vendor. Unpaid orders past `expiresAt` are excluded, and a carcass kept by an order cancelled after preparing started stays booked (§4.4).
- **Percent and status:** `percent = floor(booked × 100 / capacity)`, not capped: `booked` can pass `capacity` when a vendor unpublishes its Adha products after bookings (fewer vendors counted), and the status is then `full`. `status` is `full` when `booked ≥ capacity`, `almost_full` when `percent ≥ 80`, and `available` otherwise. The client shows `available` as متاح / Available, `almost_full` as قارب على الامتلاء / Almost full, and `full` as مكتمل / Full.
- **By meat type:** `byMeatType` counts carcasses by the product's meat type (catalog `meat-types`). It counts orders that are not cancelled, so a carcass kept by a cancelled order is in `booked` but in no meat type. A product with no meat type counts under `meatTypeId: null`, `name: { "ar": "غير محدد", "en": "Unspecified" }`.

### 5.2 `GET /v1/admin/adha-season/days/{date}/export?vendorId=…&format=csv&lang=ar|en`

- **Response:** the project's export shape, `{ "fileName": "jazlah-adha-2027-05-16.csv", "content": "…" }`. That is JSON, like `/v1/admin/orders/export`, not a file download.
- **Query:** `format` accepts only `csv` and defaults to `csv`. `lang` defaults to `ar`. `vendorId` is optional; with it, `fileName` gains `-<first 8 characters of the vendor id>` (vendors have no short code).
- **Errors:** `NOT_FOUND` when `date` is not a season day, plus `FEATURE_DISABLED`, `PERMISSION_DENIED`, `FORBIDDEN` and `VALIDATION_FAILED`.
- **Building:** built with the existing `toCsv`: a UTF-8 BOM, CRLF line ends, and formula-safe cells.
- **PDF:** not built, as the manager decided. It goes in `not-built-yet.md` under #132.

There is one row per order line. Rows are sorted by slot start, then order number. Rows include orders that are not cancelled (unpaid orders past `expiresAt` excluded), so «حالة الدفع» tells paid from pending.

| Column (AR / EN)            | Value                                                                                              |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| رقم الطلب / Order number    | `JZ-270510-0042`                                                                                   |
| المتجر / Store              | only without `vendorId`                                                                            |
| العميل / Customer           | full name                                                                                          |
| الجوال / Phone              | full, in the local form `05XXXXXXXX` (no `+`, so it needs no formula escape; other cells keep it)  |
| المنتج / Product            | product name in `lang`                                                                             |
| الحجم / Size                | size name                                                                                          |
| الكمية / Quantity           | carcasses                                                                                          |
| التقطيع / Cutting           | cut name, or «بدون» / "None"                                                                       |
| الطريقة / Method            | توصيل / Delivery, or استلام / Pickup                                                               |
| الفترة / Slot               | `07:00–11:00`                                                                                      |
| العنوان / Address           | the delivery address as placed, or «استلام من المتجر» / "Store pickup"                             |
| ملاحظات / Notes             | order notes, then line notes, joined with « · »                                                    |
| حالة الدفع / Payment status | مدفوع / Paid, بانتظار الدفع / Awaiting payment, مسترد جزئيًا / Partly refunded, or مسترد / Refunded |

## 6. Money examples (to the halala)

The rules are today's rules:

- Prices include VAT, and VAT = round half up of total × 15 / 115.
- A coupon applies to the subtotal, never to the delivery fee.
- No COD.

The delivery fee below is 2500, an example settings value.

**A. One Naeemi, card, cancelled in time.**

|                                           | Halalas    |
| ----------------------------------------- | ---------- |
| Naeemi sheep (size كبير) × 1              | 165000     |
| Cut «أرباع», extra                        | 0          |
| Subtotal                                  | 165000     |
| Delivery fee                              | 2500       |
| **Total**                                 | **167500** |
| VAT inside (167500 × 15 / 115 = 21847.83) | 21848      |
| Paid with mada                            | 167500     |

Cancelled before `cancelUntil` with `refundTo: card`: 167500 goes back to the card, and the slot is released (−1 carcass). The same cancel after `cancelUntil` gives `ADHA_CANCEL_WINDOW_CLOSED`, and nothing is refunded. Only an admin can cancel then, through the existing refund path.

**B. Two sheep, pickup, wallet part plus card.**

|                                           | Halalas    |
| ----------------------------------------- | ---------- |
| Naeemi × 2 (165000 each)                  | 330000     |
| Cut «تفصيل ثلاجة», extra 1500 × 2         | 3000       |
| Subtotal                                  | 333000     |
| Pickup fee                                | 0          |
| **Total**                                 | **333000** |
| VAT inside (333000 × 15 / 115 = 43434.78) | 43435      |
| Wallet part (`walletAmountHalalas`)       | 50000      |
| Card (mada)                               | 283000     |

The slot needs `remaining ≥ 2` and books 2 carcasses. Cancelled in time with `refundTo: card`: 283000 goes to the card and 50000 back to the wallet (the card takes only what it paid), 333000 in total. The admin money timeline shows the two payment lines and the two refund lines, each once.

**C. Young camel, coupon 10%, wallet only.**

|                                           | Halalas    |
| ----------------------------------------- | ---------- |
| Young camel (حاشي) × 1                    | 480000     |
| Subtotal                                  | 480000     |
| Coupon 10% of the subtotal (rounded down) | −48000     |
| Delivery fee                              | 2500       |
| **Total**                                 | **434500** |
| VAT inside (434500 × 15 / 115 = 56673.91) | 56674      |
| Paid with `wallet` (whole total)          | 434500     |

Cancelled in time with `refundTo: wallet`: 434500 goes to the wallet. The coupon use is handled as on any cancelled order (unchanged).

**D. Cooked on a `cookingAllowed` day (needs KIT-API-1).**

|                                                                                      | Halalas    |
| ------------------------------------------------------------------------------------ | ---------- |
| Naeemi × 1                                                                           | 165000     |
| Cook option extra (from `PricingService.priceLine` with `cookDishId`; example value) | 20000      |
| Subtotal                                                                             | 185000     |
| Delivery fee                                                                         | 2500       |
| **Total**                                                                            | **187500** |
| VAT inside (187500 × 15 / 115 = 24456.52)                                            | 24457      |

The same cart on a day with `cookingAllowed: false` gives `ADHA_COOKING_NOT_ALLOWED`. The cook extra amount is the kitchens contract's, not this one's.

**E. Admin cancel after preparing started (after `cancelUntil`), partial refund.** Case A's order, already `preparing` (the carcass is slaughtered). The admin cancels with `refundTo: card` and `refundHalalas: 100000`.

|                                           | Halalas |
| ----------------------------------------- | ------- |
| Paid (mada)                               | 167500  |
| Refunded to the card                      | 100000  |
| Kept (order `refundableHalalas` after it) | 67500   |

The slot stays booked (§4.4). Left out, `refundHalalas` refunds all 167500. The admin timeline shows one payment line and one refund line.

**F. Loyalty points (default rules: 1 halala per point, at least 500 points, at most 50% of the total).** Case A's cart, with 3000 points redeemed.

|                                           | Halalas    |
| ----------------------------------------- | ---------- |
| Total before points                       | 167500     |
| Points discount (3000 × 1)                | −3000      |
| **To pay**                                | **164500** |
| VAT inside (164500 × 15 / 115 = 21456.52) | 21457      |
| Paid with mada                            | 164500     |

Cancelled in time with `refundTo: card`: 164500 goes to the card, and the 3000 points are handled as on any cancelled order (today's loyalty rule, unchanged). Nothing about points is Adha-specific.

**Not applicable:** a deposit and balance (Adha is paid in full when placed: FR-ADH-04) and COD.

## 7. Migration `20261223000500_adha_season`

| Change                                        | Detail                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adha_seasons`                                | One row (singleton, unique `singleton = true`). Columns: `id`, `hijri_year` int (1440 to 1600), `is_active` bool default false, `booking_opens_at` timestamptz, `early_booking_ends_at` timestamptz null, `last_booking_date` date, `eid_date` date, `cancel_until_hours_before` int default 48 (check 0 to 168), `updated_at`, `updated_by` uuid → users. Checks mirror the DTO (`early_booking_ends_at >= booking_opens_at`). No row is created: GET answers `NOT_FOUND` until the first PUT.                                                                                                                                                                                                                         |
| `adha_days`                                   | `id`, `season_id` → `adha_seasons` (cascade), `date` date (unique per season), `methods` product_fulfilment, `cooking_allowed` bool, `allowed_cut_ids` uuid[] (1 to 50, check constraint; validated in code: cutting styles are a catalog list).                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `adha_slots`                                  | `id`, `day_id` → `adha_days`, `start_minute`, `end_minute` int (0 to 1440, end > start), `capacity` int (1 to 10000). Unique `(day_id, start_minute)`. Delete is RESTRICT while bookings exist.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `adha_slot_bookings`                          | `slot_id` → `adha_slots`, `vendor_id` → `vendors`, `carcasses_booked` int ≥ 0. Unique `(slot_id, vendor_id)`. Reserved with the conditional UPDATE.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `carts.adha_slot_id`, `orders.adha_slot_id`   | uuid null → `adha_slots`: carts SET NULL (a removed slot clears the cart's choice; the customer picks again), orders RESTRICT (a slot a live order refers to cannot be removed: ADHA_SLOT_HAS_BOOKINGS; the season save first clears the slot of its cancelled orders, which then answer `adha: null` and keep `fulfilment_date`; a cancelled delivery order keeps its stored window, a cancelled pickup order then shows no window, as the slot no longer exists, §2.2). Set only for Adha carts and orders. Orders keep `fulfilment_date`; `window_start`/`window_end` = the slot for delivery; a pickup order stores no window (`orders_fulfilment_check`) and reads it from `adha_slot_id` through `orderWindowOf`. |
| `operations_settings.cod_allowed_order_types` | Remove `adha` if present (data fix only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

Adha tables only. `products.order_type` is not here: it is in #126's migration `20261223000100`. The `adha` flag needs no migration: a missing JSON key means off.

## 8. Settings keys, notifications, jobs

| Key                           | Default                    | Range                       | Where                                         |
| ----------------------------- | -------------------------- | --------------------------- | --------------------------------------------- |
| `adha.cancelUntilHoursBefore` | 48                         | 0 to 168 hours              | `cancelUntilHoursBefore` on the season (§2.2) |
| `adha.almostFullPercent`      | 80                         | fixed in code, not editable | board `thresholds.almostFullPercent`          |
| `cutoffs.adha`                | as today (lead days, time) | as today                    | operations settings, applied to season days   |
| `cod.allowedOrderTypes`       | without `adha`             | `adha` refused              | operations settings                           |

- **Notifications:** none new. Adha orders send the existing order notifications (placed, confirmed, status changes) with their existing AR and EN texts. SMS stays `log` in production.
- **Jobs:** none new. Unpaid expiry stays expiry-on-read, and it releases the slot as it releases a day today.

## 9. 1.0 impact (flags off, production)

| Endpoint the 1.0 app calls                                              | What it sees                                                                                                                                                                   |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /v1/public/products`, `/products/{id}`, the store pages            | The same products: no Adha product exists or shows while the flag is off. Product objects carry `orderType` from #126 (additive, 1.0 ignores it).                              |
| `GET/POST/PATCH /v1/customer/cart…`                                     | The same answers. `fulfilment.slot` is an additive `null` (and `orderType` is #126's additive field). `ADHA_CART_ISOLATED` can never fire, because there are no Adha products. |
| `GET /v1/customer/checkout/days`                                        | The same days. `label`, `hijriDay` and `slots` are `null` additive fields. No new `reason` value can appear, because those values are Adha-only.                               |
| `GET /v1/customer/checkout/payment-methods`, `POST /v1/customer/orders` | Unchanged.                                                                                                                                                                     |
| `GET /v1/customer/orders…`                                              | `adha: null` is additive. `orderType` values are unchanged, and `adha` has existed since 1.0.                                                                                  |
| `GET /v1/public/settings/client`                                        | `features.adha: false`, the only new key (from the flags PR).                                                                                                                  |

No new enum value appears in any field 1.0 parses while the flag is off. The OpenAPI enum of `reason` gains `CUT_NOT_ALLOWED`, `COOKING_NOT_ALLOWED` and `NOT_SEASON_DAY`, which the server can send only for an Adha cart; the pre-deploy compat check runs the 1.0 app against the new API to confirm.

## 10. Tests that prove it (in #131)

- **Unit:**
  - Season validation: every constraint in §2.2.
  - Phase computation at each boundary.
  - Day labels.
  - Scheduling for season days: per-slot capacity per vendor, a disallowed cut, methods, `cookingAllowed`, `cutoffs.adha`.
  - `cancelUntil`.
  - Board percent and status thresholds.
  - The CSV columns.
- **e2e:**
  - Adha plus a regular item gives 409 `ADHA_CART_ISOLATED`, and `replaceCart` continues.
  - COD is not listed, and placing with `cod` gives 422.
  - The slot at capacity, with two parallel orders on the last carcass.
  - `ADHA_CANCEL_WINDOW_CLOSED`, and the slot kept after preparing.
  - `replaceCart` across order types from the same store, and the guest merge replacing.
  - Rescheduling an Adha delivery to another slot.
  - The flag off gives `FEATURE_DISABLED` on every route and hides products.
  - Roles: `settings` against `orders`, a wrong role, and a deactivated admin.
  - Action answer = GET.
  - Money case B reconciled across the order, payments, ledger, refunds and the admin timeline.
