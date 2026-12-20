# Registry: Ratings

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **RatingsModule** — `src/modules/ratings/index.ts` — ratings of received orders (RAT-API-1), behind the `ratings` flag; admin area `ratings`.
- **CustomerRatingsService** — `src/modules/ratings/customer-ratings.service.ts` — rate a delivered or collected order once (with its products, the `rating` loyalty bonus), read your rating; `src/modules/ratings/to-rating-response.ts`, `src/modules/ratings/rating-row.type.ts`.
- **PublicReviewsService** — `src/modules/ratings/public-reviews.service.ts` — a store's and a product's reviews with the average and count (hidden comments withheld, their stars counted).
- **AdminRatingsService** — `src/modules/ratings/admin-ratings.service.ts` — the list, hide and unhide a comment; audited (`src/modules/ratings/ratings-audit-actions.constants.ts`); `src/modules/ratings/to-admin-rating-response.ts`.
- **RatingRequestsService** — `src/modules/ratings/rating-requests.service.ts` — turns `ratings.rating-request` outbox entries 2 hours old into `rating_request` notifications; run by `src/modules/ratings/rating-requests.processor.ts`, scheduled by `src/modules/ratings/ratings.scheduler.ts` (`src/modules/ratings/rating-requests.constants.ts`).
