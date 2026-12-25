# Kitchens contract (KIT, v1.1 Part 3)

Covers #126 KIT-API-1 (kitchens, dishes, cook option, pricing) and #127 KIT-API-2 (cooking jobs, assignment, kitchen board). Clients: #128 KIT-DSH-1 (dashboard), #129 KIT-MOB-1 (mobile). Playbook: [v11-part3-playbook.md](../../delivery/v11-part3-playbook.md).

Conventions are the API's existing ones:

- Money is in integer halalas, VAT included.
- Names are `{ar, en}`.
- Timestamps are UTC ISO strings. Clients show them in Riyadh time.
- A day (`date`, `from`, `to`) is a Riyadh calendar day `yyyy-MM-dd`.
- Lists are keyset pages `{items, nextCursor}` (`cursor`, `limit` 1–50, default 20) unless the endpoint says otherwise.
- Errors are `{code, message, details?, requestId}`.

All paths are under `/v1`.

## 0. Decisions in this contract

These are the manager's locked decisions (playbook §3, plus the manager's messages of 2026-12-23).

- Kitchen payables are out of scope. A dish cost is recorded for reports only.
- `cookDishId` is the only change to the pricing interface.
- The DLV `ready` path skips orders that have a cooking job.
- #126 adds `products.order_type` (the existing `order_type` enum, NOT NULL, default `ready_meat`, allowed `ready_meat` | `cooked` | `adha`). The cart and order type are computed from the lines. The Adha track (API-3) builds on this column (§2.1, §4.2).

This contract also decides the following. The manager reviews these with the contract.

| #    | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1  | **One cooking job per order.** The job holds `items[]`: one item per cooked line, each with its own dish × quantity. All of an order's cooking goes to one kitchen.                                                                                                                                                                                                                                                                     | There is one customer shipment, and it leaves from one kitchen. Capacity, timestamps and status stay per order.                                                                                                                                                                                                                                                                                                                                                  |
| D-2  | **A cooking cart holds only cooking lines.** A cooking line is a `cooked` product, or a line with `cookDishId`. Mixing cooking and non-cooking lines in one cart answers `COOKING_CART_ISOLATED` (409), and the customer continues with `replaceCart` (§5.5). Cooking orders are delivery only. So `mixed` is not reachable from kitchens. An Adha cart is governed by Adha isolation instead (Adha contract #828 §4.2), not this rule. | The manager suggested allowing ready_meat + cooked as `mixed`. A mixed order would need two customer shipments: one from Jazlah and one from the kitchen. The one-active-shipment index and the shipment→order status mirroring forbid that. The only other way is for the raw meat to travel through the kitchen. This is the same rule as Adha's `ADHA_CART_ISOLATED`. Allowing `mixed` later needs a split-shipment design.                                   |
| D-3  | **The meat transfer Jazlah → kitchen is not a `shipments` row.** It is recorded on the job: `meat-sent` takes Jazlah's driver (`courierName`, `courierPhone`), the manual adapter's way, and the only adapter in use.                                                                                                                                                                                                                   | `shipments_one_active_order_key` (migration 20261203120000) allows one active shipment per order. `ChangeShipmentStatusUseCase` moves the order with its shipment, so an internal leg's `picked_up` would move the customer's order early. With no row, neither the index nor the listeners change. A provider-dispatched meat leg (`kind=internal`, left out of the index and the mirroring) comes with the first real delivery adapter, which is out of scope. |
| D-4  | **The kitchen's `ready` moves the order to `ready`.** The actor is `kitchen`, and the customer shipment is created with the kitchen as pickup. Vendor or admin `mark-ready` on a cooking order answers `ORDER_READY_BY_KITCHEN` (409). `mark-ready` is the only route to `ready`.                                                                                                                                                       | It keeps one path to `ready`, so the shipment can never leave from Jazlah by mistake.                                                                                                                                                                                                                                                                                                                                                                            |
| D-5  | **The job is created when the order becomes `confirmed`**, in the same transaction, and is auto-assigned right away. The job is never created before confirmation.                                                                                                                                                                                                                                                                      | Unpaid orders never count against a kitchen's capacity.                                                                                                                                                                                                                                                                                                                                                                                                          |
| D-6  | **`lateMinutes` measures `readyAt − dueAt`**: the kitchen's own lateness, not the courier's.                                                                                                                                                                                                                                                                                                                                            | The finished tab rates the kitchen.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| D-7  | **A `cooked` product is a platform (Jazlah) product with a `dishId`.** Cook options apply only to platform products.                                                                                                                                                                                                                                                                                                                    | It matches the issue text. A cooked dish needs a dish for its servings and the kitchens that cook it.                                                                                                                                                                                                                                                                                                                                                            |
| D-8  | **No `kitchenDisplayName` on product cards.** The kitchen is unknown until the order is assigned. Once it is, the order detail shows `kitchenName`. `readyInMinutes` is computed (§5.5).                                                                                                                                                                                                                                                | DoD: no field that would always be `null`.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| D-9  | **Kitchen access uses a new `user_access.kitchen_id` (FK kitchens).** `organisation_id` keeps its vendors FK, and the API reads `organisationId = kitchen_id` for kitchen rows.                                                                                                                                                                                                                                                         | The playbook says `organisation_id` points at kitchens. One column cannot reference two tables, so dropping the vendors FK would lose vendor integrity. Every reader of `organisationId` stays unchanged.                                                                                                                                                                                                                                                        |
| D-10 | **`/kitchen/me` and `/kitchen/auth/logout-all` work with the flag off.** `me` then answers `kitchen: null`.                                                                                                                                                                                                                                                                                                                             | The flag gates `/v1/kitchen/*`, but a signed-in kitchen user must still be able to sign out.                                                                                                                                                                                                                                                                                                                                                                     |

## 1. Flag `kitchens`

The flag name is a contract: it is never renamed. Production keeps it off. JAZ-API-1's flags PR adds it to `FEATURE_FLAGS`, `FeatureFlagsResponseDto` and `UpdateFeatureFlagsDto`.

| Entry point                                                                                                        | Flag off                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET/POST/PATCH /admin/kitchens*`, `/admin/dishes*`, `/admin/cooking-jobs*`, `PUT/GET /admin/products/:id/cooking` | `FEATURE_DISABLED` (404, `details.feature = "kitchens"`)                                                                                                                                                                                                                             |
| Every `/kitchen/*` route except `GET /kitchen/me` and `POST /kitchen/auth/logout-all` (D-10)                       | `FEATURE_DISABLED` (404)                                                                                                                                                                                                                                                             |
| Public catalog: lists, search, category, store, product detail                                                     | `orderType = cooked` products are hidden. The detail answers `NOT_FOUND` (404), as for an unpublished product. `cookOptions` is `[]`, and `servesPeople`, `cookReadyDate`, `readyInMinutes` and `cookAvailability` are `null`. `orderType=cooked` and `dishId` filters find nothing. |
| `GET /public/dishes`                                                                                               | `FEATURE_DISABLED` (404)                                                                                                                                                                                                                                                             |
| Cart add or update with `cookDishId`                                                                               | `FEATURE_DISABLED` (404). An existing cooking line turns unavailable (`isAvailable: false`, issue `ITEM_UNAVAILABLE`), as for any unavailable product.                                                                                                                               |
| Order detail (every audience)                                                                                      | `cookingJob: null`, and items keep `cook` as ordered (history is not hidden).                                                                                                                                                                                                        |
| Admin dashboard overview                                                                                           | `attention.cookingJobsWithoutKitchen: 0`                                                                                                                                                                                                                                             |

When the flag is off, clients hide every entry point, count and badge: «المطابخ» and «مهام الطبخ» in the nav, `/kitchen` (typed URLs get the 404 page), «اطبخها لي», and the cooked-dishes category.

Turning the flag off while jobs are live freezes them. Ops must not do that; admin can still cancel the orders.

The flag only stops new selling. An order with a cooking line still gets its job (auto-assigned) at confirmation whatever the flag, e.g. a card order placed with the flag on and captured while it is off (QA K-7).

Admin permission: the existing `AdminArea` `kitchens` covers kitchens, dishes, cooking jobs and product cooking. Without it, the answer is `PERMISSION_DENIED` (403). Reading dishes (`GET /admin/dishes`, `GET /admin/dishes/:id`) also accepts the `catalog` area, so the product form can pick a dish. Writing dishes stays `kitchens` only.

## 2. Migrations

### 2.1 `20261223000100_kitchens` (#126)

**`dishes`**

| Column                     | Type        | Notes                                                                 |
| -------------------------- | ----------- | --------------------------------------------------------------------- |
| `id`                       | uuid PK     |                                                                       |
| `name_ar`, `name_en`       | text        | each 2–60 chars; UNIQUE (`lower(name_ar)`), UNIQUE (`lower(name_en)`) |
| `serves_people`            | int         | CHECK 1–200                                                           |
| `cost_halalas`             | int         | CHECK 0–10,000,000. Reports only.                                     |
| `is_active`                | bool        | default true                                                          |
| `created_at`, `updated_at` | timestamptz |                                                                       |

**`kitchens`**

| Column                     | Type                                       | Notes                                                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | uuid PK                                    |                                                                                                                                                                                                                                             |
| `name_ar`, `name_en`       | text                                       | each 2–80 chars; UNIQUE (`lower(name_ar)`), UNIQUE (`lower(name_en)`)                                                                                                                                                                       |
| `city`                     | text                                       | 2–60 chars                                                                                                                                                                                                                                  |
| `address`                  | text                                       | 5–200 chars                                                                                                                                                                                                                                 |
| `latitude`, `longitude`    | float8                                     | Required. This is the courier pickup point. The API accepts only Saudi Arabia's bounding box: latitude 16 to 33 and longitude 34 to 56, ends included. The DB CHECK `kitchens_location_check` holds only valid coordinates, as for vendors. |
| `phone`                    | text                                       | Saudi mobile, nullable. Goes on the pickup point.                                                                                                                                                                                           |
| `daily_capacity`           | int                                        | Dishes (sum of item quantities) per Riyadh day. CHECK 1–500.                                                                                                                                                                                |
| `status`                   | enum `kitchen_status` (`active`, `paused`) | default `active`                                                                                                                                                                                                                            |
| `created_at`, `updated_at` | timestamptz                                |                                                                                                                                                                                                                                             |

**Join tables**

- `kitchen_zones` (`kitchen_id` FK kitchens CASCADE, `zone_id` FK coverage_zones RESTRICT): PK on both columns.
- `kitchen_dishes` (`kitchen_id` FK kitchens CASCADE, `dish_id` FK dishes RESTRICT): PK on both columns.

**`product_cook_options`**

- Columns: `product_id` FK products CASCADE, `dish_id` FK dishes RESTRICT, `extra_price_halalas` int (CHECK 0–10,000,000).
- PK on (`product_id`, `dish_id`).

**`products`**

- Add `order_type order_type NOT NULL DEFAULT 'ready_meat'`, using the existing enum.
- CHECK `order_type IN ('ready_meat', 'cooked', 'adha')`. The CHECK, not the enum, decides which values a product may take.
- Add an INDEX on (`order_type`, `status`).
- Add `dish_id uuid NULL` FK dishes RESTRICT.
- CHECK `(order_type = 'cooked') = (dish_id IS NOT NULL)`.
- Backfill: the column default fills every existing row with `ready_meat` and no dish. Nothing changes for them.

**`cart_items`**

- Add `cook_dish_id uuid NULL`, a plain id with no FK, like the size and cutting ids on the line (DECISIONS, KIT-API-1). Dishes are never deleted, only switched off.
- `configuration_key` gains a `cook:<dishId>` part, **only when `cook_dish_id` is set**. Existing rows' keys stay byte-identical. The same product with and without cooking gives two lines.

**`order_items`**

- Add `cook_dish_id uuid NULL`, a plain id as on the cart line; the snapshot carries the dish name.
- The `snapshot` JSON gains `cook: {id, name:{ar,en}} | null`. Old rows read as `null`.

**`user_access`**

- Add `kitchen_id uuid NULL` FK kitchens RESTRICT, indexed.
- `organisation_id` keeps its vendors FK: one column cannot reference two tables. The API sets `principal.organisationId` to `kitchen_id` for kitchen rows, so every reader (`organisationOf`, the realtime room `kitchen:{id}`) is unchanged.
- The CHECK `user_access_organisation_check` is replaced (D-9). It is the only constraint that changes. The steps run in one migration, in this order: drop the old check, backfill (below), add the new check:
  ```sql
  (audience = 'admin'   AND organisation_id IS NULL     AND kitchen_id IS NULL)
  OR (audience = 'vendor'  AND organisation_id IS NOT NULL AND kitchen_id IS NULL)
  OR (audience = 'kitchen' AND organisation_id IS NULL
      AND (kitchen_id IS NOT NULL OR deactivated_at IS NOT NULL))
  ```
- **Backfill.** Kitchen accesses from before kitchens existed point at the platform vendor (DECISIONS, Vendors). Only seeded development and review accounts have them. The migration sets their `organisation_id` to NULL and `deactivated_at` to `COALESCE(deactivated_at, now())`, and leaves the rows in place.
- Inviting the user to a kitchen re-activates the same row with `kitchen_id`. The seeds create a development kitchen and point the dev kitchen account at it.

**Rollback:** a plain revert of this migration, since nothing else depends on it yet. First, restore the old check's data by setting `organisation_id` to the platform vendor for kitchen rows.

### 2.2 `20261223000200_cooking_jobs` (#127)

**`cooking_jobs`**

| Column                                                                                                                                           | Type                                         | Notes                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------ |
| `id`                                                                                                                                             | uuid PK                                      |                                                                    |
| `order_id`                                                                                                                                       | FK orders                                    | UNIQUE (one job per order, D-1)                                    |
| `kitchen_id`                                                                                                                                     | FK kitchens RESTRICT                         | nullable                                                           |
| `status`                                                                                                                                         | enum `cooking_job_status`                    |                                                                    |
| `assigned_by`                                                                                                                                    | enum `cooking_assigned_by` (`auto`, `admin`) | nullable                                                           |
| `due_at`                                                                                                                                         | timestamptz                                  | the order's `fulfilmentDate` at `windowStart`, Riyadh time         |
| `due_date`                                                                                                                                       | date                                         | the Riyadh day of `due_at`, indexed with `kitchen_id` for the load |
| `quantity`                                                                                                                                       | int                                          | the sum of item quantities, the capacity units                     |
| `meat_courier_name`, `meat_courier_phone`                                                                                                        | text                                         | nullable                                                           |
| `assigned_at`, `meat_preparing_at`, `meat_sent_at`, `meat_received_at`, `cooking_at`, `ready_at`, `picked_up_at`, `delivered_at`, `cancelled_at` | timestamptz                                  | nullable                                                           |
| `created_at`, `updated_at`                                                                                                                       | timestamptz                                  |                                                                    |

`cooking_job_status` values: `unassigned`, `assigned`, `meat_preparing`, `meat_sent`, `received`, `cooking`, `ready`, `picked_up`, `cancelled`.

**`cooking_job_items`**

| Column                         | Type                    | Notes                                                                                |
| ------------------------------ | ----------------------- | ------------------------------------------------------------------------------------ |
| `id`                           | uuid PK                 |                                                                                      |
| `job_id`                       | FK cooking_jobs CASCADE |                                                                                      |
| `order_item_id`                | FK order_items          | UNIQUE                                                                               |
| `dish_id`                      | FK dishes RESTRICT      |                                                                                      |
| `dish_name_ar`, `dish_name_en` | text                    | snapshot                                                                             |
| `quantity`                     | int                     |                                                                                      |
| `servings`                     | int                     | `dish.serves_people × quantity`                                                      |
| `dish_cost_halalas`            | int                     | Snapshot of `dish.cost_halalas × quantity`, for reports only. No payable is created. |
| `notes`                        | text                    | nullable, the line's customer note                                                   |

**`kitchen_day_loads`**

- Columns: `kitchen_id`, `date`, `booked` int (CHECK `booked >= 0`).
- PK on (`kitchen_id`, `date`).
- It is changed only like `day_capacities`: `INSERT … ON CONFLICT DO NOTHING`, then a conditional `UPDATE kitchen_day_loads l SET booked = booked + q FROM kitchens k WHERE k.id = l.kitchen_id AND booked + q <= k.daily_capacity`. Zero rows updated means `KITCHEN_FULL`. Two parallel assigns cannot oversell.

**`operations_settings`**

- `cooking_assign_lead_minutes int NOT NULL DEFAULT 420` (CHECK 60–2880) was added early, by 20261223000100 (#126), so the settings screen has it.
- `assignBy = dueAt − lead`. With the 16:00 window start, the default gives «أسندها قبل 9:00 صباحًا».

## 3. Status machine: `CookingJob.status`

The order keeps its normal `OrderStatus` values: none are new. The job has its own status.

| From                            | Action                                                                                     | To                                                                                               | Who     | Also                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| (none)                          | order → `confirmed`                                                                        | `assigned` or `unassigned`                                                                       | system  | Auto-assign (§3.1). If no kitchen fits: `unassigned` and the admin alert (§7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `unassigned`                    | `POST /admin/cooking-jobs/:id/assign`                                                      | `assigned`, or `meat_preparing` if the order is already `preparing`                              | admin   | `assignedBy: admin`; books the kitchen's day load                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `assigned`, `meat_preparing`    | `POST …/assign` (reassign)                                                                 | same status                                                                                      | admin   | Moves the day load to the new kitchen. Emits `kitchen.job.updated` to the old kitchen and `kitchen.job.assigned` to the new one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `assigned`                      | order → `preparing` (Jazlah marks it as usual)                                             | `meat_preparing`                                                                                 | system  |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `meat_preparing`                | `POST /admin/cooking-jobs/:id/meat-sent {courierName, courierPhone}`                       | `meat_sent`                                                                                      | admin   | Records Jazlah's driver (D-3)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `meat_sent`                     | `POST /kitchen/jobs/:id/received`                                                          | `received`                                                                                       | kitchen | `meatReceivedAt`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `received`                      | `POST /kitchen/jobs/:id/cooking`                                                           | `cooking`                                                                                        | kitchen | `cookingAt`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `meat_sent`                     | `POST /kitchen/jobs/:id/start`                                                             | `cooking`                                                                                        | kitchen | Sets `meatReceivedAt` and `cookingAt` to the same instant: «استلمت اللحم — بدء الطبخ».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `cooking`                       | `POST /kitchen/jobs/:id/ready`                                                             | `ready`                                                                                          | kitchen | Order → `ready` (actor `kitchen`). Customer shipment created with pickup `{kind:'kitchen'}` (§6).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ready`                         | `POST /kitchen/jobs/:id/request-courier`                                                   | `ready`                                                                                          | kitchen | Asks again for a courier. It reuses the existing order `request-courier`, which records the ops request and alerts `admin:orders`. No status change and no second shipment.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ready`                         | order → `picked_up` (shipment)                                                             | `picked_up`                                                                                      | system  | `pickedUpAt`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `picked_up`                     | order → `delivered`                                                                        | `picked_up`                                                                                      | system  | `deliveredAt`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `picked_up`                     | order → `out_for_delivery`, `delivery_failed`, `returned`, or an admin cancel after pickup | `picked_up`                                                                                      | system  | No change: the food has left the kitchen. The order's own status tells the rest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| any but `picked_up`             | order → `cancelled`                                                                        | `cancelled`                                                                                      | system  | Frees the day load. Emits `kitchen.job.updated`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `unassigned` … `meat_preparing` | `POST /admin/cooking-jobs/:id/reschedule {date}` (§5.7)                                    | same status; `unassigned` → `assigned` (or `meat_preparing` if the order is already `preparing`) | admin   | `dueAt` and `dueDate` move, and so do the load and the order's delivery day (manager decision D10, 2026-12-24). The job stays at its kitchen if that kitchen still fits the new day (active, serves the zone, cooks the dishes, has room). Otherwise it moves to the first other fitting kitchen in auto-assignment's order (§3.1), with `assignedBy: auto`, audited `kitchens.job.reassigned` (`kitchens.job.assigned` for an `unassigned` job). The old kitchen gets `kitchen.job.updated` and the new one `kitchen.job.assigned`. If no kitchen fits: `DAY_FULL` and nothing changes. A reschedule never makes a job `unassigned`. |
| `meat_sent` … `cooking`         | `POST /admin/cooking-jobs/:id/reschedule {date}`                                           | same status                                                                                      | admin   | `dueAt` moves. The kitchen keeps the job and the load is booked even over capacity, because the meat is already there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

Any other action answers `COOKING_JOB_TRANSITION_NOT_ALLOWED` (409, `details: {status, action}`). Kitchen actions are idempotent on replay: repeating `received` on a `received` job answers 200 with the job, unchanged.

### 3.1 Auto-assignment

A kitchen is a **candidate** when all of these hold:

- its `status` is `active`;
- one of its `zoneIds` is the zone of the delivery address (`CoverageService.findZone`);
- it cooks every dish in the job's items;
- its remaining capacity on `dueDate` (`dailyCapacity − booked`) is at least the job's `quantity`.

The candidates are ordered:

1. nearest first, by straight-line distance from the kitchen to the delivery address;
2. then the lower `booked`;
3. then `id`.

The first candidate whose conditional load update succeeds wins. If none does, the job stays `unassigned`.

### 3.2 Labels (AR / EN)

| Status           | Admin and kitchen label                  | Kitchen board column                      |
| ---------------- | ---------------------------------------- | ----------------------------------------- |
| `unassigned`     | بانتظار الإسناد / Awaiting a kitchen     | (not on any kitchen board)                |
| `assigned`       | مُسند للمطبخ / Assigned                   | جديد / New                                |
| `meat_preparing` | اللحم قيد التجهيز / Meat being prepared  | جديد / New                                |
| `meat_sent`      | اللحم في الطريق للمطبخ / Meat on its way | جديد / New                                |
| `received`       | استلم المطبخ اللحم / Meat received       | جديد / New                                |
| `cooking`        | قيد الطبخ / Cooking                      | قيد الطبخ / Cooking                       |
| `ready`          | جاهز · طلب المندوب / Ready for pickup    | جاهز / Ready                              |
| `picked_up`      | تم الاستلام / Picked up                  | تم التسليم / Handed over                  |
| `cancelled`      | ملغاة / Cancelled                        | (left off the board; shown in «المنتهية») |

The API returns `boardColumn` (`new` | `cooking` | `ready` | `handed_over` | `null`), so the board does not map statuses itself.

**Admin KPI groups** for a day:

- `unassigned` = `unassigned`
- `meatPreparing` = `assigned` + `meat_preparing`
- `atKitchen` = `meat_sent` + `received` + `cooking`
- `readyForPickup` = `ready`

**Customer stages** (mobile, five steps). `cookingJob.stage`:

| Job status                                 | `stage`      | AR / EN                                            |
| ------------------------------------------ | ------------ | -------------------------------------------------- |
| `unassigned`, `assigned`, `meat_preparing` | `preparing`  | يتجهّز اللحم في جزلة / Preparing the meat at Jazlah |
| `meat_sent`, `received`                    | `at_kitchen` | في المطبخ / At the kitchen                         |
| `cooking`                                  | `cooking`    | يُطبخ الآن / Cooking                                |
| `ready`                                    | `ready`      | جاهز / Ready                                       |
| `picked_up`                                | `on_the_way` | في الطريق إليك / On the way                        |
| `cancelled`                                | `cancelled`  | (the order's cancelled state shows instead)        |

## 4. Pricing (#126)

`PricingService.priceLine(input)`: `LineSelection` gains `cookDishId: string | null`. `quoteLines` and the cart pricer take it the same way. This is the only interface change.

Rules:

- `unit = size.price + cutting.extra + packaging.extra + cook.extra`.
- `line = unit × quantity`. **The cook extra is per unit**, so it is multiplied by the quantity (Figma: 60 × 4 = 240 SAR).
- The breakdown gains `{kind:'cook', optionId: dishId, amount: extraPriceHalalas}`.
- A `cookDishId` that is not among the product's active `cookOptions` gives `OPTION_NOT_IN_PRODUCT`. It joins the "cutting, packaging, without items" group; the code still appears once. It zeroes the line.
- A product's cook options list only dishes that are active and that at least one active kitchen cooks.
- A cooked-dish product is priced like any product: size + cutting + packaging.
- VAT stays on the order total: `vat = round_half_up(total × 15 / 115)`, where `total = items − coupon discount − points + deliveryFee` (`price-order.ts`).

`docs/frontend/fixtures/pricing-cases.json` gains, in the same PR as #126:

- the product field `cookOptions: [{dishId, extraPriceHalalas}]`;
- the selection field `cookDishId`;
- cases for: a cook extra × quantity; cook + cutting + packaging; an unknown dish (`OPTION_NOT_IN_PRODUCT`); and cook with an unavailable size (`SIZE_UNAVAILABLE` first).

The apps' price function must pass them (#129 acceptance).

### 4.1 Money examples (to the halala)

The examples assume a delivery fee setting of 1,500 (the default is 0) and the default loyalty rules: 1 point per riyal earned on items, 1 halala per point, at least 500 points, at most 50% of items. Points are earned only while the `loyalty` flag is on. Admin refunds use the existing `refundTo` (`card`: to the card as far as it can take, the rest to the wallet; `wallet`: all to the wallet) and `refundHalalas` (left out: all of it). Deposit and balance do not apply: cooking orders are paid in full at checkout.

**A: a cooked dish, card.** «مندي لحم — صحن» size 18,000 × 2.

| Step          | Amount (halalas)                 |
| ------------- | -------------------------------- |
| Items         | 36,000                           |
| Delivery fee  | 1,500                            |
| Total         | 37,500                           |
| VAT           | 4,891 (562,500 / 115 = 4,891.30) |
| Card captured | 37,500                           |

- Job `quantity` is 2, and `servings` is 2 × `servesPeople`.
- Cancelled by the customer at `confirmed` (job `assigned`): refund 37,500 to the card. The job is `cancelled` and the kitchen's load drops by 2.
- Delivered: earns 360 points (36,000 / 100).

**B: cook it for me, ×4, points + wallet + card.** A Jazlah product with size 12,500 + كبسة cook extra 6,000, quantity 4.

| Step            | Amount (halalas)                           |
| --------------- | ------------------------------------------ |
| Unit            | 18,500                                     |
| Items           | 74,000 (of which the cook extra is 24,000) |
| Points redeemed | 2,000 points = −2,000 (cap 37,000)         |
| Delivery fee    | 1,500                                      |
| Total           | 73,500                                     |
| VAT             | 9,587 (1,102,500 / 115 = 9,586.96)         |
| Wallet          | 10,000                                     |
| Card            | 63,500                                     |

- Admin cancels at `cooking` with `refundTo: card` and no `refundHalalas`: the card gets 63,500 and the wallet 10,000. The 2,000 points come back (existing reversal). The job is `cancelled`, and its `dishCostHalalas` stays for reports.
- Admin cancels at `cooking` with `refundTo: card, refundHalalas: 50000`: the card gets 50,000 and the wallet 0.
- Either way, the admin timeline shows each refund line once.

**C: a carcass with مفطح, COD.** Carcass medium 145,000 + cook extra 15,000, quantity 1.

| Step                            | Amount (halalas)                     |
| ------------------------------- | ------------------------------------ |
| Items                           | 160,000                              |
| Delivery fee                    | 1,500                                |
| Total                           | 161,500                              |
| VAT                             | 21,065 (2,422,500 / 115 = 21,065.22) |
| Shipment COD (from the kitchen) | 161,500                              |

- `cooked` is in `codAllowedOrderTypes` by default. The COD cap rules are unchanged.
- Admin cancels at `ready`: nothing was collected, so the refund is 0. The shipment is cancelled with the order.
- Delivered: earns 1,600 points.

**Cancel and refund at each stage.** The amounts are for example B; the existing cancellation rules are unchanged.

| Order status                                       | Job status                         | Who may cancel                                      | Refund                                                                                | Job and kitchen load                                                 |
| -------------------------------------------------- | ---------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `confirmed`                                        | `unassigned` / `assigned`          | customer or admin                                   | everything paid: 73,500 (63,500 card + 10,000 wallet), and the 2,000 points come back | `cancelled`, and the load is freed                                   |
| `preparing`                                        | `meat_preparing`                   | admin only (the customer gets `CANCEL_NOT_ALLOWED`) | admin's choice: all or part (`refundHalalas`)                                         | `cancelled`, and the load is freed                                   |
| `preparing`                                        | `meat_sent`, `received`, `cooking` | admin only                                          | admin's choice                                                                        | `cancelled`, and the load is freed. The dish cost stays for reports. |
| `ready`                                            | `ready`                            | admin only                                          | admin's choice. The shipment is cancelled with the order.                             | `cancelled`                                                          |
| `picked_up`, `out_for_delivery`, `delivery_failed` | `picked_up`                        | admin only                                          | admin's choice                                                                        | stays `picked_up`                                                    |
| `delivered`                                        | `picked_up`                        | nobody: an order cannot be cancelled after delivery | none (the existing complaint flow applies)                                            | stays `picked_up`                                                    |

### 4.2 Cart and order type from the lines

`orderTypesOf(cart)` (today always `['ready_meat']`) now reads each line:

- a line whose product is `adha` → `adha`, even when it has a `cookDishId` (Adha contract #828, example D);
- otherwise, a line with `cookDishId` → `cooked`;
- otherwise → its product's `orderType`.

`Order.orderType` is that type when there is only one, and `mixed` when there are several. That is the existing `orderTypeOf` rule. With D-2 and Adha isolation, a cart is always a single type: `ready_meat`, `cooked` or `adha`.

**A CookingJob is created for every order that has at least one line with a cook dish**, whatever the order type. That includes an `adha` order with cooked lines, and any `cooked` product line. Its items are only the cooked lines.

The cart response and each cart line gain `orderType`, an additive field. The Adha contract reads these same fields.

This is what makes the existing `cutoffs.cooked`, `codAllowedOrderTypes` and checkout days apply to cooking orders. An Adha order keeps `cutoffs.adha` and its own day rules, including `cookingAllowed`. Existing products are `ready_meat`, so nothing changes for them.

## 5. Endpoints

### 5.1 Admin: dishes (`kitchens` area)

`GET /admin/dishes?isActive&cursor&limit` answers `{items: Dish[], nextCursor}`, sorted by name.

`POST /admin/dishes` with `{name:{ar,en}, servesPeople, costHalalas, isActive?}` answers 201 with a `Dish`. `PATCH /admin/dishes/:id` takes any of the same fields and answers 200 with a `Dish`. `GET /admin/dishes/:id` answers 200 with a `Dish`.

```json
{
  "id": "6d1f…",
  "name": { "ar": "مندي لحم", "en": "Lamb mandi" },
  "servesPeople": 4,
  "costHalalas": 9000,
  "isActive": true,
  "kitchensCount": 3,
  "createdAt": "2026-12-23T08:00:00.000Z"
}
```

Errors:

- `VALIDATION_FAILED` (400)
- `DISH_NAME_TAKEN` (409, `details.field`: `ar` | `en`)
- `NOT_FOUND` (404)

Audit actions: `catalog.dish.created` and `catalog.dish.updated`, on entity `dish` (dishes are a catalog list).

### 5.2 Admin: kitchens

`GET /admin/kitchens?status&cursor&limit` answers `{items: Kitchen[], nextCursor}`, sorted by name.

`GET /admin/kitchens/:id`, `POST /admin/kitchens` (201) and `PATCH /admin/kitchens/:id` (any field) all answer a `Kitchen`.

The request body:

```json
{
  "name": { "ar": "مطبخ الريان", "en": "Al Rayyan Kitchen" },
  "city": "الرياض",
  "address": "طريق الملك فهد، حي العليا",
  "location": { "lat": 24.7136, "lng": 46.6753 },
  "phone": "0551234567",
  "zoneIds": ["…"],
  "dishIds": ["…"],
  "dailyCapacity": 40,
  "status": "active"
}
```

The `Kitchen` response:

```json
{
  "id": "a1b2…",
  "name": { "ar": "مطبخ الريان", "en": "Al Rayyan Kitchen" },
  "city": "الرياض",
  "address": "طريق الملك فهد، حي العليا",
  "location": { "lat": 24.7136, "lng": 46.6753 },
  "phone": "+966551234567",
  "zones": [
    { "id": "…", "name": { "ar": "شمال الرياض", "en": "North Riyadh" } }
  ],
  "dishes": [
    {
      "id": "…",
      "name": { "ar": "مندي لحم", "en": "Lamb mandi" },
      "servesPeople": 4,
      "isActive": true
    }
  ],
  "dailyCapacity": 40,
  "todayLoad": 12,
  "isFullToday": false,
  "status": "active",
  "supervisor": { "name": "سالم العتيبي" },
  "usersCount": 2,
  "createdAt": "2026-12-23T08:00:00.000Z",
  "updatedAt": "2026-12-23T08:00:00.000Z"
}
```

Computed fields:

- `todayLoad` is `booked` for today's Riyadh day.
- `isFullToday` is `todayLoad >= dailyCapacity`. It is a boolean, never a status value.
- `supervisor` is the earliest-invited active user, or `null`.

The zone picker reads the existing `GET /v1/admin/coverage-zones`, and `zoneIds` are those zones' ids.

Lowering `dailyCapacity` below the day's load is allowed: it only stops new assignments. The same goes for pausing: jobs already assigned stay. The «تصدير» CSV is built on the client from the rows.

Errors:

- `VALIDATION_FAILED` (400): includes `dailyCapacity` outside 1–500, and a location outside the box of §2.1. That case gives `details: [{ "field": "location", "constraints": ["isInSaudiArabia"] }]`, the existing validation body.
- `KITCHEN_NAME_TAKEN` (409, `details.field`)
- `NOT_FOUND` (404): also an unknown `zoneIds` or `dishIds`, with `details.field`

Audit actions: `kitchens.kitchen.created`, `.updated`, `.paused` and `.resumed`, on entity `kitchen`.

### 5.3 Admin: kitchen users

`GET /admin/kitchens/:id/users` answers `{items: KitchenUser[]}`. It is not paged.

`POST /admin/kitchens/:id/users` with `{name, phone}` answers 201 with a `KitchenUser`. If no user has that phone, one is created. The user then signs in with the staff OTP on `/login?panel=kitchen`.

`PATCH /admin/kitchens/:id/users/:userId` with `{isActive}` answers 200 with a `KitchenUser`. Deactivating ends the user's kitchen sessions.

```json
{
  "id": "…",
  "name": "سالم العتيبي",
  "phone": "+966*******67",
  "isActive": true,
  "lastSignInAt": null,
  "invitedAt": "2026-12-23T08:00:00.000Z"
}
```

`phone` is masked by the shared `maskPhoneNumber`: the country code and the last two digits (QA KIT-3).

Errors:

- `KITCHEN_ACCESS_ALREADY_HELD` (409): the phone is active in another kitchen
- `STAFF_ALREADY_EXISTS` (409): the phone is already active in this kitchen
- `NOT_FOUND` (404)

Audit actions: `kitchens.user.added`, `.deactivated` and `.reactivated`, on entity `kitchen_user`.

### 5.4 Products: `orderType`, `dishId` and cook options

**Product create and edit.** These are the admin's `POST /admin/products` and `PUT /admin/products/:id`, and the vendor's create and edit, which keep their existing moderation.

- Both take `orderType?: "ready_meat" | "cooked" | "adha"`, plus `dishId?: uuid` (required when `orderType` is `cooked`, refused otherwise).
- Left out on create: `ready_meat`. **Left out on an edit (`PUT`): the product keeps its current `orderType` and `dishId`.** Older dashboards and vendor apps never send them.
- `cooked` is accepted only on platform (Jazlah) products, and a cooked product is delivery only. Setting its fulfilment to `pickup` or `both`, in create or `PUT` (admin and vendor) or `PATCH …/fulfilment`, answers `VALIDATION_FAILED` with `details: [{ "field": "fulfilment", … }]`. `adha` rules belong to the Adha contract (API-3).
- **Every product response** gains `orderType` and `dish: {id, name:{ar,en}} | null`. That covers admin, vendor and public responses, card and detail. `dishId` is kept alongside for writes. All fields are additive.

Errors:

- `COOKING_PLATFORM_ONLY` (422): `cooked` on a product that is not Jazlah's, or a vendor sending `cooked`
- `VALIDATION_FAILED` (400): `cooked` without `dishId`, or `dishId` on another type
- `NOT_FOUND` (404): an unknown `dishId`, with `details.field = "dishId"`

**Cook options.** `GET /admin/products/:id/cooking` and `PUT /admin/products/:id/cooking` (the full replace) both answer:

```json
{
  "productId": "…",
  "cookOptions": [
    {
      "dishId": "…",
      "name": { "ar": "كبسة", "en": "Kabsa" },
      "servesPeople": 6,
      "extraPriceHalalas": 6000,
      "isActive": true
    }
  ]
}
```

- The request body is `{cookOptions: [{dishId, extraPriceHalalas}]}`.
- It works only on platform products whose `orderType` is `ready_meat` (such as a Jazlah carcass) or `adha` (an Adha sacrifice cooked for the customer, on `cookingAllowed` days).

Errors:

- `COOKING_PLATFORM_ONLY` (422): the product is not Jazlah's, or its type is `cooked`
- `VALIDATION_FAILED` (400): duplicate dishes
- `NOT_FOUND` (404)

Audit action: `catalog.product.cooking_updated`. Product create and edit keep their existing audit actions, which now carry `orderType`.

### 5.5 Public catalog and cart (customer)

**Product card (lists and search).** It gains:

- `orderType`, `dish` and `dishId` (§5.4).
- `servesPeople: int | null`: `cooked` products only (the dish's `servesPeople`).
- `cookReadyDate: "yyyy-MM-dd" | null`: the earliest delivery date under `cutoffs.cooked` at "now". It is set on `cooked` products and on products with cook options.
- `readyInMinutes: int | null`: minutes from now to `cookReadyDate` at the delivery `windowStart` (Riyadh time), the earliest the dish can reach the customer. It is `null` exactly when `cookReadyDate` is.

**Product detail.** It gains the same fields, plus:

```json
"cookOptions": [{ "dishId": "…", "name": { "ar": "كبسة", "en": "Kabsa" }, "servesPeople": 6, "extraPriceHalalas": 6000 }],
"cookAvailability": { "earliestDate": "2026-12-24", "sameDayCutoff": "18:00" }
```

- `cookAvailability` is `null` when the product is neither `cooked` nor has cook options.
- `sameDayCutoff` is `cutoffs.cooked.time` (it can be `null`).
- A `cooked` product whose dish is inactive, or that no active kitchen cooks, is `isAvailable: false`.
- No per-day "cooking not available on day X" state on the product page. A day that cannot take cooking is refused in the checkout days (below, and Adha's `cookingAllowed`). Mobile lists the design state in `not-built-yet.md`.

**Product list filters.** `GET /public/products` (the existing list) gains two optional filters, combined with the existing ones:

- `orderType`: `ready_meat` | `cooked` | `adha`. The «أطباق مطبوخة» section uses `orderType=cooked`.
- `dishId`: uuid, for `cooked` products of that dish.

An unknown value finds nothing (as for the other ids), and a bad enum is `VALIDATION_FAILED` (400).

**`GET /public/dishes`** (public, no sign-in, not paged). It lists the active dishes that have at least one published, buyable `cooked` product, sorted by name. The chips (مندي، مظبي، كبسة…) use it.

```json
{
  "items": [
    {
      "id": "…",
      "name": { "ar": "مندي لحم", "en": "Lamb mandi" },
      "servesPeople": 4
    }
  ]
}
```

With the flag off it answers `FEATURE_DISABLED` (404).

**Cart.** `POST /customer/cart/items` and `PATCH …/items/:id` take `cookDishId?: uuid|null`.

- The cart line, the order item, and the vendor and admin order items gain `cook: {id, name:{ar,en}} | null` (the existing `OrderOptionResponseDto`).
- Errors: `OPTION_NOT_IN_PRODUCT` (422), `COOKING_CART_ISOLATED` (409, D-2), `FEATURE_DISABLED` (404).
- **`COOKING_CART_ISOLATED`** fires when a cooking line meets a non-cooking line in a cart that is not Adha. It never fires on an Adha cart: there, `ADHA_CART_ISOLATED` applies, checked first.

  ```json
  {
    "code": "COOKING_CART_ISOLATED",
    "message": "الأطباق المطبوخة لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل",
    "details": { "cartOrderType": "ready_meat", "productOrderType": "cooked" },
    "requestId": "…"
  }
  ```

  The EN message is "Cooked dishes need their own cart. Empty your cart to continue."

- **Order of checks:** Adha isolation, then cooking isolation, then `CART_VENDOR_MISMATCH`.
- **Mobile dialog:** the same as Adha. Show `message` with «تفريغ السلة والمتابعة» / "Empty cart and continue" and «إلغاء» / "Cancel". To continue, resend the same `POST /v1/customer/cart/items` with `"replaceCart": true`.
- **#126 extends `replaceCart`.** Today it empties the cart only when the store differs. From #126 it also empties the cart, and clears the fulfilment, when the order types differ (same store or not), then adds the line, in one transaction. #126 merges first, so #131 reuses this extension. The guest merge treats an order-type difference like a different store: the guest cart replaces the account cart, and the answer gives `replacedPreviousCart: true`.
- Pickup on a cooking cart: the existing `FULFILMENT_NOT_SUPPORTED`.

**Checkout days.**

- A cooking cart uses `cutoffs.cooked` (§4.2) together with Jazlah's existing orders-per-day capacity (`day_capacities`), which is unchanged.
- **From #127:** on top of that, a day is open only if at least one candidate kitchen (§3.1) fits the cart on that day. Otherwise the day is full.
- **From #866:** the candidate kitchens are those serving the delivery address's zone. That address is the optional `deliveryAddressId` query when sent (the app's chosen address, before any day is saved), else the cart's saved one. An address that is not the customer's own answers exactly like an unknown one: the zone is not weighed. Without either, the zone is not weighed. Without the query the answer is unchanged.
- **From QA K-3:** `PATCH /customer/cart/fulfilment` checks the chosen day the same way, for the chosen address, and answers `DAY_FULL` (409) with nothing saved.
- **From #127:** `place-order` re-checks this and answers `DAY_FULL` (409). Until then a cooking cart's days are those of `cutoffs.cooked` and `day_capacities` only.
- It does not reserve kitchen load. Assignment on confirmation books it, and losing that race leaves the job `unassigned` with the admin alert.

### 5.6 Order detail: `cookingJob`

`OrderResponseDto` gains `cookingJob`. It is `null` when there is no job or the flag is off. It shows the same in GET answers and in action answers.

Customer:

```json
"cookingJob": { "stage": "cooking", "kitchenName": { "ar": "مطبخ الريان", "en": "Al Rayyan Kitchen" },
  "dueAt": "2026-12-24T13:00:00.000Z",
  "stages": [ { "stage": "preparing", "at": "2026-12-24T06:10:00.000Z" },
              { "stage": "at_kitchen", "at": "2026-12-24T08:05:00.000Z" },
              { "stage": "cooking", "at": "2026-12-24T09:40:00.000Z" },
              { "stage": "ready", "at": null }, { "stage": "on_the_way", "at": null } ] }
```

The customer `stages` take their times from these fields:

| Stage        | Field             |
| ------------ | ----------------- |
| `preparing`  | `meatPreparingAt` |
| `at_kitchen` | `meatSentAt`      |
| `cooking`    | `cookingAt`       |
| `ready`      | `readyAt`         |
| `on_the_way` | `pickedUpAt`      |

`kitchenName` is `null` while the job is unassigned. That is all the customer learns about the kitchen.

While the job is `unassigned` or `assigned`, the current stage is `preparing` and its `at` is `null`. That is expected: `meatPreparingAt` is set when the order moves to `preparing`. A job assigned after its order is already `preparing` keeps the time the order moved to `preparing` (manager, QA KIT-2), not the assignment time.

Admin and vendor (Jazlah): the same fields, plus `job`, the `AdminCookingJob` of §5.7.

**One shape for every audience (manager, 2026-12-23).** `OrderResponseDto` is one DTO shared by the customer, vendor and admin, and the Dart client cannot take a `oneOf`. So `cookingJob` is `OrderCookingJobResponseDto | null` everywhere:

- `stage`, `kitchenName`, `dueAt` and `stages[]`, as above, for every audience;
- `job: AdminCookingJob | null`, filled for the admin and the vendor and always `null` for the customer, in every customer route (the order detail, the order list and the action answers).

The order list row (`OrderSummaryResponseDto`, used by the admin and vendor lists and the orders board) gains `hasCookingJob: boolean` (additive). It is `true` when the order has at least one line with a cook dish, whatever the order type and the flag. The board shows the cooking badge from it. Until #127 it is worked out from the order type and the first lines. From #127 on it reads the job.

The admin timeline gains these kinds: `cooking_assigned`, `cooking_meat_sent`, `cooking_received`, `cooking_started`, `cooking_ready`. Labels are in AR/EN, the actor is the admin or `kitchen` as actor, and there are no money lines.

### 5.7 Admin: cooking jobs

**`GET /admin/cooking-jobs?date&status&kitchenId&cursor&limit`**

- `date` defaults to today.
- Sorted by `dueAt`, then `id`.
- Answers `{items: AdminCookingJob[], nextCursor}`.

```json
{
  "id": "…",
  "orderId": "…",
  "orderNumber": "JZ-261224-0042",
  "orderType": "cooked",
  "status": "meat_preparing",
  "items": [
    {
      "dish": { "id": "…", "name": { "ar": "مندي لحم", "en": "Lamb mandi" } },
      "quantity": 4,
      "servings": 16,
      "notes": null
    }
  ],
  "quantity": 4,
  "servings": 16,
  "kitchen": {
    "id": "…",
    "name": { "ar": "مطبخ الريان", "en": "Al Rayyan Kitchen" }
  },
  "zone": { "id": "…", "name": { "ar": "شمال الرياض", "en": "North Riyadh" } },
  "dueAt": "2026-12-24T13:00:00.000Z",
  "assignBy": "2026-12-24T06:00:00.000Z",
  "assignedBy": "auto",
  "customerNotes": "بدون بهارات حارة",
  "occasionTypeName": null,
  "vendorName": { "ar": "جزلة", "en": "Jazlah" },
  "meatCourier": null,
  "timestamps": {
    "assignedAt": "…",
    "meatPreparingAt": "…",
    "meatSentAt": null,
    "meatReceivedAt": null,
    "cookingAt": null,
    "readyAt": null,
    "pickedUpAt": null,
    "deliveredAt": null,
    "cancelledAt": null
  },
  "lateMinutes": null
}
```

- `kitchen` is `null` when unassigned.
- `zone` is `null` when the address is outside every zone.
- `occasionTypeName` is `{ar,en} | null`. It is filled through a port from the occasions module (#121) for occasion orders, and stays `null` for others.
- `meatCourier` is `{name, phone} | null`.
- `orderType` (required, the order's `OrderType`, manager decision 2026-12-24): the order's kind, `adha` for an Eid al-Adha order.

**`GET /admin/cooking-jobs/:id`** answers an `AdminCookingJob`.

`orderNumber` is the one order number (`Order.number`, `JZ-yymmdd-nnnn`) on admin and kitchen screens alike. The Figma «#10482» and «#OC-1042» are placeholders.

There is no bulk assignment. The «إسناد يدوي» header button opens the first unassigned job's picker.

**`GET /admin/cooking-jobs/summary?from&to&date`**

- `from` and `to` default to today and today + 6, with at most 31 days.
- `date` defaults to today.

```json
{
  "days": [
    { "date": "2026-12-24", "count": 14 },
    { "date": "2026-12-25", "count": 9 }
  ],
  "date": "2026-12-24",
  "kpis": {
    "unassigned": 3,
    "meatPreparing": 5,
    "atKitchen": 4,
    "readyForPickup": 2
  },
  "noKitchen": { "count": 3, "assignBy": "2026-12-24T06:00:00.000Z" }
}
```

- `days` holds **every** day from `from` to `to`, in order, with `count: 0` on days without jobs.
- `count` covers every job that is not cancelled.
- `noKitchen` counts the `unassigned` jobs on `date` that have no candidate right now. Its `assignBy` is the earliest among them, or `null`.

**`GET /admin/cooking-jobs/:id/candidates`** answers `{items: [...]}`, every active or paused kitchen:

```json
{
  "items": [
    {
      "kitchenId": "…",
      "name": { "ar": "…", "en": "…" },
      "status": "active",
      "remaining": 28,
      "servesZone": true,
      "cooksDishes": true,
      "distanceKm": 4.2,
      "available": true
    }
  ]
}
```

- `available` = `active` and `servesZone` and `cooksDishes` and `remaining >= job.quantity`.
- Sorted with available kitchens first, then by distance.

**`POST /admin/cooking-jobs/:id/assign`** with `{kitchenId}` answers 200 with an `AdminCookingJob`. It assigns or reassigns (§3). Errors:

- `KITCHEN_PAUSED` (409)
- `KITCHEN_ZONE_NOT_SERVED` (422)
- `KITCHEN_DISH_NOT_COOKED` (422, `details.dishIds`)
- `KITCHEN_FULL` (409, `details: {date, remaining}`)
- `COOKING_JOB_TRANSITION_NOT_ALLOWED` (409): the job is already past `meat_preparing`, or cancelled
- `NOT_FOUND` (404)

**`POST /admin/cooking-jobs/:id/meat-sent`** with `{courierName (2–80), courierPhone (Saudi mobile)}` answers 200 with an `AdminCookingJob`. Errors: `COOKING_JOB_TRANSITION_NOT_ALLOWED` (409) and `NOT_FOUND` (404).

**`POST /admin/cooking-jobs/:id/reschedule`** with `{date, slotId?}` (a Riyadh calendar day, `YYYY-MM-DD`; `slotId` a uuid) answers 200 with an `AdminCookingJob`, equal to the next GET (manager decision 2026-12-24). It accepts a job from `unassigned` to `cooking` (§3). The existing `/admin/orders/:id/reschedule` is unchanged: it still accepts only `ready` and `delivery_failed` orders, and a `ready` job stays `ready`.

- The new day passes the same checks as checkout's days for a cooking order, through the same scheduling code: the `cooked` cut-off, closed days, the store's day capacity and a fitting kitchen (§5.5). An Eid al-Adha order also needs a season day that allows its lines' cuts and cooking (adha §4.3, final QA F-1 and ADH-F3): the days list shows any other day `CUT_NOT_ALLOWED` or `COOKING_NOT_ALLOWED`, and the move is `ADHA_CUT_NOT_ALLOWED` or `ADHA_COOKING_NOT_ALLOWED`, as at checkout.
- In one transaction: the job's `dueAt` and `dueDate`; the kitchen load (the old day goes down by `quantity`, the new day goes up); and the order's delivery day with its day capacity.
- Which kitchen, before `meat_sent` (manager decision D10, 2026-12-24): the job's own kitchen if it still fits the new day; otherwise the first other fitting kitchen, nearest first as auto-assignment (§3.1). The job moves to it in the same transaction and keeps its status; an `unassigned` job gets a kitchen as `assign` does (`assignedBy: auto`). The move is audited (`kitchens.job.reassigned`, or `kitchens.job.assigned` for an `unassigned` job) and gets a timeline line. If a parallel booking takes the room after the check, the next candidate is tried. If no kitchen fits: `DAY_FULL`, and the status, the loads, the order's day and its slot are all unchanged. A reschedule never makes a job `unassigned`. From `meat_sent` on (`meat_sent`, `received`, `cooking`; manager, final) the kitchen keeps the job, booked even over capacity: 200, never `DAY_FULL` because of the kitchen (§3), and the days list marks no day `FULL` because of the kitchen.
- Audit action `kitchens.job.rescheduled` on entity `cooking_job`, plus an admin timeline line. Flag gate and permission as every admin cooking route.
- An Adha order (an Adha slot or `orderType` `adha`, manager decision 2026-12-24) needs `slotId`: `ADHA_SLOT_REQUIRED` (`reason` `missing`) without one; any other order with a `slotId` gets `ADHA_SLOT_REQUIRED` (`notAdhaCart`), both before any write. The order moves through the order reschedule's own slot code with the season's request (its carcasses), from its old slot to `slotId`. The old slot, the new slot, the day capacity and the kitchen load move in the one transaction. Its own day in another slot is allowed; its own slot again is `RESCHEDULE_SAME_DAY`. A non-Adha order's own day stays `DAY_NOT_AVAILABLE`.
- The old `/admin/orders/:id/reschedule` accepts only `ready` and `delivery_failed` orders. At that point the cooking job is `ready` or `picked_up` and stays as it is: the slot and the delivery move, the job and its load do not.
- Errors: `COOKING_JOB_TRANSITION_NOT_ALLOWED` (409: `picked_up`, `ready` or `cancelled`), `ADHA_SLOT_REQUIRED` (422: `missing`, `notAdhaCart`, `notOnDate`), `RESCHEDULE_SAME_DAY` (409: an Adha order's own slot), `DAY_FULL` (409), `DAY_NOT_AVAILABLE` (409: a day the cut-off or a closed day refuses, as at checkout), `VALIDATION_FAILED` (400: a malformed date), `FEATURE_DISABLED` (404), `NOT_FOUND` (404).
- **`GET /admin/cooking-jobs/:id/reschedule-days`** (manager decision 2026-12-24) answers the same `RescheduleDayListResponseDto` as `/admin/orders/:id/reschedule-days` (each Adha day with its `slots`), by the same request and checks as this POST: before `meat_sent`, an open day with no fitting kitchen is `FULL`. A day it answers available passes the POST; a `FULL` day is `DAY_FULL` there. Same flag gate and permission; `NOT_FOUND`; `COOKING_JOB_TRANSITION_NOT_ALLOWED` (`action` `reschedule`) for a status the POST refuses.
- e2e: an ordinary move; a full kitchen day moves the job to another fitting kitchen; with no other kitchen it is `DAY_FULL` and nothing changes; two parallel reschedules never book past capacity; flag off.

Concurrency: every job action locks the job row. A double submit gets the second answer from the same state, or the transition error. Two parallel assigns of jobs to a kitchen with room for one: one succeeds and the other gets `KITCHEN_FULL`. This gets an e2e test.

Audit actions: `kitchens.job.assigned`, `.reassigned` and `.meat_sent`, on entity `cooking_job`. Each of these changes has an admin timeline line.

### 5.8 Kitchen panel (`/kitchen/*`, audience `kitchen`, token-scoped)

Scoping and privacy:

- A job of another kitchen, or an unassigned job, answers `NOT_FOUND` (404).
- The kitchen never gets the customer's name, phone or address.
- A deactivated user gets `ACCOUNT_DISABLED` (403) on the very next request, even with an access token issued before: the organisation status guard checks the kitchen access on every `kitchen` route, as it checks customers (manager decision 2026-12-24, replacing the 15-minute rule). Refresh and sign-in are refused too.
- Accepted (QA K-6, manager 2026-12-24): once the user is reactivated, an access token issued before the deactivation works again until it expires (at most 15 minutes), because the user is active again. The ended sessions' refresh tokens stay refused.
- A paused kitchen keeps working on the jobs it already has.

**`GET /kitchen/me`** (existing) gains `kitchen: {id, name:{ar,en}, status} | null`. It is `null` only for an access with no kitchen.

**`GET /kitchen/jobs?from&to`**

- `from` and `to` default to today, with at most 7 days.
- Lists the kitchen's jobs that are not cancelled, with `dueDate` in the range, sorted by `dueAt`.
- Answers `{items: KitchenJob[], counts: {new, cooking, ready, handedOver}}`. It is not paged.

**`GET /kitchen/jobs/finished?cursor&limit`**

- Lists `picked_up` and `cancelled` jobs of the last 30 Riyadh days (by `pickedUpAt` or `cancelledAt`).
- Newest first, paged.

**`GET /kitchen/jobs/:id`** answers a `KitchenJob`.

**Actions.** Each answers 200 with a `KitchenJob`, the same as the next GET:

- `POST /kitchen/jobs/:id/received`
- `POST /kitchen/jobs/:id/cooking`
- `POST /kitchen/jobs/:id/start`
- `POST /kitchen/jobs/:id/ready`
- `POST /kitchen/jobs/:id/request-courier`

Errors: `COOKING_JOB_TRANSITION_NOT_ALLOWED` (409) and `NOT_FOUND` (404).

```json
{
  "id": "…",
  "orderNumber": "JZ-261224-0042",
  "status": "meat_sent",
  "boardColumn": "new",
  "items": [
    {
      "dish": { "id": "…", "name": { "ar": "مندي لحم", "en": "Lamb mandi" } },
      "quantity": 4,
      "servings": 16,
      "notes": null
    }
  ],
  "quantity": 4,
  "servings": 16,
  "dueAt": "2026-12-24T13:00:00.000Z",
  "customerNotes": "بدون بهارات حارة",
  "vendorName": { "ar": "جزلة", "en": "Jazlah" },
  "occasionTypeName": { "ar": "عقيقة", "en": "Aqiqah" },
  "meatCourier": { "name": "فهد", "phone": "+966500000000" },
  "courier": null,
  "timestamps": {
    "assignedAt": "…",
    "meatPreparingAt": "2026-12-24T05:30:00.000Z",
    "meatSentAt": "2026-12-24T06:20:00.000Z",
    "meatReceivedAt": null,
    "cookingAt": null,
    "readyAt": null,
    "pickedUpAt": null,
    "deliveredAt": null,
    "cancelledAt": null
  },
  "lateMinutes": null
}
```

- `courier` is the customer shipment's driver `{name, phone} | null`, once it is assigned.
- `lateMinutes` (D-6) is `null` until `readyAt`. Then it is `max(0, floor((readyAt − dueAt) / 60 s))`, where 0 means «في الموعد». It stays `null` on cancelled jobs.

«طباعة بطاقات التحضير» and «تصدير» are built on the client from these answers.

## 6. Delivery

- #127 changes `EnsureOrderShipment` (the order-ready effect, which does not check for a cooking job today) to look for a job when the order moves to `ready`:
  - **No cooking job:** it creates the shipment as today.
  - **A cooking job:** the kitchen's `ready` (D-4) is the only way the order reaches `ready`. The shipment's pickup point is then `{kind:'kitchen', id, name: kitchen.name.ar, phone, latitude, longitude, address}`. The drop-off is the customer's address. COD and the dispatch work as today.
- `request-courier` re-runs the dispatch when `dispatchedAt` is null.
- The meat leg is D-3: no shipment row, and nothing visible to the customer.
- The existing `POST /admin/shipments/:id/assign` records the customer leg's driver. The order is `ready` at that point, as the endpoint requires.

## 7. Notifications, realtime, alerts, settings

- **Realtime.** Room `kitchen:{kitchenId}` (already derived from the token in `realtime-rooms.ts`), with the existing gateway auth.
  - `kitchen.job.assigned` `{jobId}`: on auto or admin assignment. The events are emitted as stated, but the kitchen board does not depend on them for now: it polls `GET /kitchen/jobs` every 30 s and plays its sound when a new job appears.
  - `kitchen.job.updated` `{jobId}`: on meat-sent, cancel, reassign away, picked-up or delivered.
  - The existing `order.updated` events are unchanged.
- **Admin alert.** `GET /admin/dashboard/overview` gains `attention.cookingJobsWithoutKitchen`: the unassigned jobs due today or tomorrow that have no candidate, from the same rule as `noKitchen`. It is 0 when the flag is off. The cooking page shows the banner from `summary.noKitchen`.
- **Customer notifications.** None are new. The order's existing status notifications fire as usual: `confirmed`, `ready`, `out_for_delivery` and the rest. SMS stays `log` in production.
- **Jobs.** None are new. Auto-assignment runs in the confirming transaction, and there is no retry cron: unassigned jobs are assigned by hand.
- **Settings.**
  - `cutoffs.cooked` already exists: `{time:"18:00", leadDays:1}`, with `leadDays` from 0 to 30.
  - `cookingAssignLeadMinutes` is new: default 420, range 60–2880. #126 adds it (migration 20261223000100). `GET /admin/settings/operations` always answers it, whatever the `kitchens` flag. `PATCH` saves it, and a value out of range gives `VALIDATION_FAILED`.

## 8. Error codes (new)

| Code                                     | HTTP | When                                                                                          |
| ---------------------------------------- | ---- | --------------------------------------------------------------------------------------------- |
| `COOKING_JOB_TRANSITION_NOT_ALLOWED`     | 409  | An action that the job's status does not allow                                                |
| `KITCHEN_FULL`                           | 409  | The kitchen has no capacity left for the job's day                                            |
| `KITCHEN_PAUSED`                         | 409  | Assigning to a paused kitchen                                                                 |
| `KITCHEN_ZONE_NOT_SERVED`                | 422  | The kitchen does not serve the address zone                                                   |
| `KITCHEN_DISH_NOT_COOKED`                | 422  | The kitchen does not cook a dish of the job                                                   |
| `KITCHEN_NAME_TAKEN` / `DISH_NAME_TAKEN` | 409  | The name is already used, with `details.field` = `ar` or `en`                                 |
| `KITCHEN_ACCESS_ALREADY_HELD`            | 409  | The phone is active in another kitchen                                                        |
| `COOKING_CART_ISOLATED`                  | 409  | Mixing cooking and other lines in a cart that is not Adha (continue with `replaceCart: true`) |
| `COOKING_PLATFORM_ONLY`                  | 422  | Cooking settings on a product that is not Jazlah's                                            |
| `ORDER_READY_BY_KITCHEN`                 | 409  | Vendor or admin `mark-ready` on a cooking order                                               |

Each new code gets AR/EN messages in `ERROR_MESSAGES`.

## 9. 1.0 impact (flag off, production)

| Endpoint the 1.0 app calls       | What it sees                                                                                                                                                                                                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog lists, search and detail | The same products (no cooked dish exists, and they are hidden while the flag is off). New fields: `servesPeople: null`, `cookReadyDate: null`, `cookOptions: []`, `cookAvailability: null`. All are additive, and unknown fields are ignored by the generated client.                                                |
| Cart and checkout                | The same prices and rules. The cart and its lines get `orderType: "ready_meat"`, and lines get `cook: null`. `COOKING_CART_ISOLATED` cannot fire, because no cooked product is visible and 1.0 never sends `cookDishId`. `replaceCart` behaves as today: every product is `ready_meat`, so order types never differ. |
| Order list and detail            | `cookingJob: null`, and items get `cook: null`. No new `OrderStatus` or `OrderType` value: `cooked` was already in 1.0's enum, and it is reachable only with the flag on.                                                                                                                                            |
| Client settings                  | `features.kitchens: false`                                                                                                                                                                                                                                                                                           |
| Product responses                | `orderType: "ready_meat"`, `dish: null` and `dishId: null` on every existing product. All are new fields, so 1.0 ignores them. The list answers the same as today without the new filters, which 1.0 never sends.                                                                                                    |

No enum value that 1.0 parses is new. The new enums (`stage`, `boardColumn`, cooking job status) live only in new fields.

## 10. Acceptance tests (CI)

**#126**

- Pricing unit tests, and the shared fixture cases with a cook option.
- `orderType`: create and edit round-trip; `cooked` refused on a vendor product; a cooking cart gets the `cooked` order type and `cutoffs.cooked` days; a mixed cart answers `COOKING_CART_ISOLATED`, and `replaceCart: true` empties it and continues, for the same store too; an Adha product with a cook option stays `adha` and gets a CookingJob.
- A kitchen user invited by phone signs in with the staff OTP. `GET /kitchen/me` names the kitchen, and the dashboard lands on `/kitchen`.
- Flag-off e2e: admin kitchens 404 `FEATURE_DISABLED`, the cooked product hidden, cart `cookDishId` refused.
- Role tests: a wrong role, the admin `kitchens` area missing, another kitchen.

**#127**

- e2e: auto-assign picks the nearest candidate. When it is full, the next one is picked. When none fits, the job is `unassigned` and the alert count is 1.
- e2e: two parallel assigns cannot oversell.
- e2e: the kitchen's `ready` creates a shipment with the kitchen's address as pickup.
- e2e: another kitchen's job answers 404, and the kitchen answer has no customer name, phone or address.
- e2e: every action answers the same as the next GET, for the admin, kitchen and customer answers.
- e2e: the money of examples A and B, reconciled across totals, payments, refunds and the timeline.
- e2e: flag off.
