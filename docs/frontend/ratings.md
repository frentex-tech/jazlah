# Ratings and reviews («التقييمات»)

A customer rates an order once it has arrived: the order (its products), the store and the delivery, 1 to 5 stars each, with an optional comment. The store and product pages show the reviews and the average. An admin can hide an offensive comment; its stars still count. Everything is behind the `ratings` flag (off by default): while it is off every route below answers `FEATURE_DISABLED` (404), so hide the stars, the reviews and the «قيّم طلبك» button.

## Customer app: rating an order

`POST /v1/customer/orders/{id}/rating` with:

```json
{ "orderStars": 5, "vendorStars": 4, "deliveryStars": 5, "comment": "اللحم طازج والتوصيل بالوقت" }
```

- **When:** only for the customer's own order once it is `delivered` or `collected`. Before that the answer is `RATING_ORDER_NOT_RECEIVED`, with the order's status in `details.status`. Another customer's order is `NOT_FOUND`.
- **Once per order.** A second rating is `RATING_ALREADY_EXISTS`. There is no edit.
- `orderStars` and `vendorStars` are required, integers 1 to 5. `deliveryStars` is optional (1 to 5) and is ignored for a pickup order: don't show the delivery row for pickup. `comment` is optional, 1 to 500 characters after trimming.
- It answers 201 with the rating. While loyalty is on, the customer earns the rating bonus (`ratingPoints` in the loyalty settings, 20 by default) once per rating.

**Is it rated?** `GET /v1/customer/orders/{id}/rating` answers the rating, or `NOT_FOUND` when the order has none yet. On a delivered or collected order, `NOT_FOUND` means: show «قيّم طلبك».

**The request push:** 2 hours after an order is delivered or collected, the customer gets a notification of type `rating_request` that opens the order (`data.route: "order"`, `data.id`). Nothing is sent when the order is already rated, or while the flag is off.

## Store and product pages: reviews

- `GET /v1/public/vendors/{id}/reviews`: the store's reviews, with the store stars.
- `GET /v1/public/products/{id}/reviews`: the ratings of the orders the product was in, with their order stars.

Both are public, newest first, and paged by cursor:

```json
{
  "summary": { "ratingAvg": 4.6, "ratingCount": 128 },
  "items": [{ "id": "…", "authorName": "محمد", "stars": 5, "comment": "اللحم طازج والتوصيل بالوقت", "createdAt": "2026-12-19T13:00:00.000Z" }],
  "nextCursor": null
}
```

- `summary.ratingAvg` has one decimal and is `null` before the first rating; show the stars only when `ratingCount` > 0. The summary counts every rating, hidden ones included.

**Stars on cards and the store header (no extra call).** Product cards (`GET /v1/public/products` and the other product lists), the product page (`GET /v1/public/products/{id}`) and the store (`GET /v1/public/vendors`, `GET /v1/public/vendors/{id}`) carry `ratingAvg` (one decimal, null before the first rating) and `ratingCount`, the same figures as the reviews' `summary`. Both are null while `features.ratings` is off: hide the stars. The product list is cached briefly, so a new rating can take a short while to show on cards.
- `comment` is `null` when the customer wrote none or an admin hid it: show the stars without a comment.
- `authorName` is the customer's first name as it was on the order.

## Admin dashboard: moderation (area `ratings`)

- `GET /v1/admin/ratings`: newest first, filters `vendorId`, `hidden` (`true`/`false`) and `maxStars` (store stars at most this, to find the low ones). Comments show here also when hidden.
- `POST /v1/admin/ratings/{id}/hide` with `{ "reason": "ألفاظ غير لائقة" }` (1 to 200 characters): the comment no longer shows publicly. `POST /v1/admin/ratings/{id}/unhide` shows it again. Both answer the rating and are audited. Repeating either changes nothing.
