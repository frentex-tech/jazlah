# Farm visits («زيارات المزارع»)

A customer books a slot to visit a vendor's farm, with a number of visitors. The vendor may charge an optional fee, paid online or from the wallet. The vendor checks the visitors in, or marks a no-show, and can register the animal they chose (#167). The full rules, shapes and examples are in the contract, [`docs/contracts/v11-part5/visits.md`](../contracts/v11-part5/visits.md). This guide is the map; the contract has the details.

Everything is behind the `visits` flag, off by default. While it is off, every route below answers `FEATURE_DISABLED` (404), except the admin visit settings, the admin vendors list and the vendor switch. Hide these entry points: the Services tile, the CMS link `visits`, a vendor's "Book a visit", the bookings list in the profile, and the dashboard nav items.

## The booking and its statuses

`pending_payment` → `booked` → `checked_in` → `completed`, plus `cancelled`, `no_show` and `expired`. The labels and every transition are in the contract, §2.

- **Show buttons from `allowedActions` only.** The customer's actions are `pay` and `cancel`; the vendor's are `check_in`, `no_show` and `cancel`.
- **A paid booking holds its seats for 15 minutes** (`paymentExpiresAt`). Open `payment.nextAction.redirectUrl`, then re-read the booking.
- **Cancel:** it is free up to `freeCancelUntil` (24 h before the start), with a full refund. After that, and after a no-show, there is no refund. A vendor cancel always refunds in full. `refundStatus` shows a card refund `pending` until the provider confirms it.
- Every action answers the booking: the same body as the next `GET`.
- Times are Riyadh `HH:mm` on the wire. Show them with the shared formatter (`4:00 م`), never as ISO.

## Customer app

| Endpoint | What it does |
|---|---|
| `GET /v1/public/visit-vendors` | The vendors offering visits now, platform first. |
| `GET /v1/public/vendors/{id}/visit-slots?from&to` | The days and slots with `remaining` seats. A closed day has `closed: true`. |
| `POST /v1/customer/visits` | Books a slot (`Idempotency-Key` required). `SLOT_FULL`, `VISIT_SLOT_NOT_AVAILABLE` (`details.reason`), `VISIT_VISITORS_LIMIT`, `VISIT_ALREADY_BOOKED`. |
| `POST /v1/customer/visits/{id}/pay` | A new payment attempt while `pending_payment`. |
| `GET /v1/customer/visits?when=upcoming\|past` | «زياراتي», in two tabs. |
| `GET /v1/customer/visits/{id}` | The booking detail, with the farm, directions, instructions, and the phone while the booking is active. |
| `POST /v1/customer/visits/{id}/cancel` | Cancels, with the refund rule above. |

Notifications use route `visit` with the booking id: open the booking detail.

## Vendor dashboard

| Endpoint | What it does |
|---|---|
| `GET`/`PUT /v1/vendor/visit-settings` | The fee, the fee credit and the farm. Writing needs `visitsEnabled` (`VISITS_NOT_ENABLED`). |
| `GET /v1/vendor/visit-slots/overrides` and `PUT`/`DELETE …/weekdays/{weekday}`, `…/dates/{date}` | Change or close a weekday or a date. Existing bookings are kept (`keptBookings`). |
| `GET /v1/vendor/visit-slots?from&to` | The calendar, with seats booked per slot. |
| `GET /v1/vendor/visits` and `/{id}` | The bookings. |
| `POST /v1/vendor/visits/{id}/check-in`, `/no-show`, `/cancel` | The booking actions. |

Realtime: `visit.booked` and `visit.cancelled` arrive in the vendor room. Re-read the calendar or the list when one arrives.

## Admin dashboard

| Endpoint | What it does |
|---|---|
| `GET`/`PUT /v1/admin/visits/settings` | The default weekly slots and the limits (`settings` area). |
| `GET /v1/admin/visits/vendors` | Every vendor's visit settings (`settings` or `orders` area). |
| `PUT /v1/admin/vendors/{id}/visits` | Turns visits on or off for a vendor, and sets the platform store's fee and farm (`settings` area). |
| `GET /v1/admin/visits` and `/{id}` | Every booking, read only (`orders` area). |
