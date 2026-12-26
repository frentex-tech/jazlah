# Dashboard home: the overview figures

The home screen of the admin dashboard (لوحة المعلومات) and of the vendor dashboard reads one endpoint each. Every figure is worked out on the server on each request.

| App | Endpoint | Scope |
|---|---|---|
| Admin dashboard | `GET /v1/admin/dashboard/overview?range=7d` (`adminGetDashboardOverview`) | every store |
| Vendor dashboard | `GET /v1/vendor/dashboard/overview?range=7d` (`vendorGetDashboardOverview`) | the signed-in vendor's own orders and products (the store comes from the token) |

`range` is `7d` (default), `14d` or `30d`: the last 7, 14 or 30 Riyadh days, today included. It sets the length of `ordersPerDay` and the window of `topVendors`; the today/yesterday cards do not depend on it. Another value gets `VALIDATION_FAILED`. Auth errors are the usual ones of each audience (`UNAUTHORIZED`, `ACCESS_TOKEN_EXPIRED`, `FORBIDDEN`, `RATE_LIMITED`; `VENDOR_SUSPENDED` on the vendor route), and `SERVICE_UNAVAILABLE` when the database is down.

```json
{
  "range": "7d",
  "orders": { "today": 128, "yesterday": 114, "changePercent": 12.3 },
  "revenue": { "todayHalalas": 4835000, "yesterdayHalalas": 4476852, "changePercent": 8 },
  "averageOrderValue": { "todayHalalas": 37773, "yesterdayHalalas": 36695, "changePercent": 2.9 },
  "onTimeDelivery": { "todayPercent": 94, "yesterdayPercent": 92, "changePoints": 2 },
  "ordersPerDay": [{ "date": "2026-11-24", "orders": 101 }, "… 7 entries, oldest first, today last"],
  "todayByStatus": { "delivered": 85, "preparing": 28, "onTheWay": 15, "cancelled": 6 },
  "topVendors": [{ "vendorId": "…", "name": { "ar": "مجازر الفلاح", "en": "Al Falah" }, "salesHalalas": 1842000, "orders": 41 }],
  "attention": { "openComplaints": 2, "lateShipments": 3, "payoutsAwaitingApproval": 1 }
}
```

`topVendors` and `attention` are on the admin's answer only.

## What each figure means

- **Days are Riyadh days** (UTC+3), midnight to midnight. "Today" is today so far; "yesterday" is all of yesterday.
- **Which orders count.** An order counts on the day it was **placed**. An unpaid `pending_payment` order is an open checkout, not an order: it is never counted anywhere.
- **Orders and sales** (`orders`, `revenue`, `averageOrderValue`, `ordersPerDay`) count as the KPIs below do: orders not `cancelled`, `returned` or unpaid, and `revenue` is their totals (VAT and delivery included, after any coupon) **net of their succeeded refunds**, the KPIs' `netSalesHalalas` for that day. A status is read as it is now: an order cancelled today leaves yesterday's figures. `topVendors` is gross over the window. `todayByStatus` also shows today's cancelled and returned orders, in its own `cancelled` group outside `orders.today`.
- **Average order value**: net sales divided by the orders they come from, rounded down, never below zero; `null` on a day without sales.
- **On-time delivery**: of the orders handed over that day (moved to `delivered` or `collected`), the percent handed over on or before their fulfilment day (Riyadh). `null` on a day without hand-overs. `changePoints` is today minus yesterday in percentage points.
- **`changePercent`** is (today − yesterday) / yesterday × 100, one decimal, negative when down; `null` when yesterday is 0 or null. Show it with a dash, not as 0%.
- **`ordersPerDay`**: orders placed each day of the window that count as sales, zero-filled, oldest first, today last. The design's "week total" is their sum.
- **`todayByStatus`**: today's orders by group. The three active groups (`delivered`, `preparing`, `onTheWay`) add up to `orders.today`; `cancelled` is shown beside them, not counted in it, so never sum all four. The dashboard draws each group's bar as its share of `orders.today` (capped at 100%).

| Group | Statuses |
|---|---|
| `delivered` | `delivered`, `collected` |
| `preparing` | `new`, `confirmed`, `preparing`, `ready` |
| `onTheWay` | `picked_up`, `out_for_delivery`, `delivery_failed` |
| `cancelled` | `cancelled`, `returned` |

- **`topVendors`**: the five stores with the most sales over the window, biggest first (fewer when fewer sold). `name` is the store's name now.
- **`attention`**: `lateShipments` counts open orders (not delivered, collected, cancelled, returned or unpaid) whose fulfilment day is before today. `openComplaints` counts every store's complaints still open (`pending`), `payoutsAwaitingApproval` every store's payouts in `scheduled` (held ones wait on the store); both are counted whatever the `complaints` and `finance` flags (#790). The schema keeps them nullable.

Amounts are integer halalas, as everywhere ([conventions.md](conventions.md)).

## Reports: KPIs over a range

`GET /v1/admin/dashboard/kpis?from=2026-12-01&to=2026-12-31` (`adminGetDashboardKpis`), admin only, every store. `from` and `to` are Riyadh days (`yyyy-MM-dd`), both included; `to` must be `from` or later (`VALIDATION_FAILED`, `minRange` on `to`) and at most 366 days after it (`maxRange` on `to`).

- **Orders and sales** count as on the home screen: placed in the range, not unpaid, `cancelled` or `returned`. `grossSalesHalalas` is their totals.
- **`refundsHalalas`**: completed refunds of the counted orders (a cancelled order's refund is left out, as its sales are). `netSalesHalalas` = gross − refunds, never negative.
- **`averageOrderValueHalalas`**: net sales / `ordersCount`, rounded down; 0 with no orders.
- **`newCustomers`**: accounts created in the range that are not staff (vendor, kitchen or admin access) and not deleted.
- **Cash on delivery**: `codOrdersCount` and `codSalesHalalas` among the counted orders; the share is `codOrdersCount / ordersCount` (guard 0).
- **`topProducts`**: the 10 products with the most line sales in the counted orders, biggest first, with units and the name last ordered. Refunds are per order and name no items, so product sales are not reduced by them.

## Customers

Admin only. A customer is an account never granted staff access (vendor, kitchen or admin) and not deleted.

- **List:** `GET /v1/admin/customers` (`adminListCustomers`), newest first, keyset pages (`cursor`, `limit`). `q` (1 to 100 characters) matches part of the saved name, case-insensitively, or part of the mobile: digits typed in the local form (`0500…`) also match the stored `+966500…`, and Arabic digits work. `status=active|blocked` filters.
- **Orders in each row:** `ordersCount` counts orders placed (paid or cash on delivery, cancelled ones included; never-paid ones not). `totalSpentHalalas` is what their sales came to (not cancelled or returned) less the completed refunds of those orders. `lastOrderAt` is their last placed order, or null.
- **Detail:** `GET /v1/admin/customers/{id}` adds `email`, `marketingConsent`, `blockedReason`, `blockedAt`, and `walletBalanceHalalas` (the wallet balance now, whatever the `wallet` flag). `NOT_FOUND` for staff, deleted or unknown accounts.
- **Block:** `POST /v1/admin/customers/{id}/block` with `{ reason }` (1 to 500 characters). From the next request every customer route answers `ACCOUNT_DISABLED` (403), an access token already issued included, and sign-in and token refresh are refused. Orders already placed carry on. Blocking a blocked customer changes nothing (the first reason stays).
- **Unblock:** `POST /v1/admin/customers/{id}/unblock`. Unblocking an active customer changes nothing.
- Both answer the customer after the change, and each real change is written to the audit log with the admin and reason.

## Feature flags on admin routes

- **Setup before launch:** the admin setup routes of loyalty, charity and stories (their settings, tiers and the like) work whatever the flag, so the admin can prepare before switching a feature on. Only the customer-facing routes answer `FEATURE_DISABLED` while the flag is off.
- **`staffRoles` off:** `GET /v1/admin/staff`, deactivating or reactivating someone (`PATCH /v1/admin/staff/{id}` with `isActive`) and the audit log still work, so an owner can always cut someone off and read the trail. Adding staff, changing a role (`roleId`) and the roles routes answer `FEATURE_DISABLED`.

## Demo data on staging

The development and staging seed adds about 200 demo orders over the last 14 days (10 to 18 a day, mostly delivered, some cancelled, today's still on their way) on the seeded stores and customers, so the home screen has something to show. Each start adds only the days not seeded yet. They are ordinary orders: they appear in the order lists too. Each one delivered at a partner store also has its sale in that store's finance ledger (items without VAT, minus the commission, dated at the hand-over, as live), so the finance pages and the stores' earnings are not empty; the platform's own store has no ledger, and the demo orders have no refunds or payouts. The seed is always refused with `DEPLOYMENT_ENV=production`.

## Vendor overview actions

Only `GET /v1/vendor/dashboard/overview` includes `waitingOrders` and `products`. Neither depends on the chart range. `waitingOrders.count` counts this store’s new and confirmed orders across all days. `firstDate` is their earliest Riyadh delivery or pickup day (YYYY-MM-DD), null at zero. Open the board on that day. `products.total` includes drafts. `products.published` counts published products in active categories at an active store, including temporarily unavailable products visible on their detail page.
