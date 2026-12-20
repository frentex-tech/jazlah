# Pickup stories («قصص الاستلام»)

A customer posts a photo or a short video of an order they received. An admin reviews it, and once approved it shows to everyone in the stories feed: the home screen's stories row and the «قصص الاستلام» screen (Figma 352-32934; the admin's «مراجعة القصص» is 352-34228).

## Customer app: posting a story

1. **Upload the file** as purpose `stories.media` ([uploads.md](uploads.md)): `image/jpeg`, `image/png`, `image/webp` or `video/mp4`, up to 30 MiB. A video may last at most 30 seconds: a longer one, or one whose length can't be read, fails at confirm with `MEDIA_UPLOAD_REJECTED` (its reason says the duration is not allowed). Request the ticket, upload, then confirm.
2. **Post it:** `POST /v1/customer/stories` with `{ orderId, mediaId, caption? }`. It answers 201 with the story: `status: "pending"` while the review mode is `pre` (the default), or `approved` and live at once when it is `post`.

```json
{ "orderId": "7f3a1c2e-1b2d-4c5e-8f90-1a2b3c4d5e6f", "mediaId": "0b9e6a1d-2f3c-4d5e-8a7b-6c5d4e3f2a1b", "caption": "مفطح العزيمة وصل طازج وفي وقته" }
```

- The order must be the customer's own and **delivered or collected**. Before that the answer is `STORY_ORDER_NOT_DELIVERED`, with the order's status in `details.status`. Another customer's order is `NOT_FOUND`.
- **One story per order.** A second one is `STORY_ALREADY_EXISTS`.
- The file must be this customer's confirmed `stories.media` upload. Another file, or one of another purpose, is `MEDIA_NOT_FOUND`. A file not confirmed yet is `MEDIA_NOT_READY`.
- `caption` is optional, 1 to 300 characters. It is trimmed, and blank means no caption.

**My stories:** `GET /v1/customer/stories` lists the customer's own stories in every state, newest first, paged by cursor (`{ items, nextCursor }`). A rejected story has `rejectionReason`, written by the admin for the customer.

## Review mode and visibility

`GET /v1/public/stories/settings` gives `{ moderation, visibilityHours }`: `moderation` is `pre` (an admin approves before the story shows) or `post` (it shows at once, and an admin can hide it later); `visibilityHours` (1 to 168, default 24) is how long a published story stays in the feed. Every story has `publishedAt` and `expiresAt` (both null until published). An approved story leaves the feed at `expiresAt`.

## The feed (no sign-in)

`GET /v1/public/stories` returns approved stories only, newest first, at most 50 a page (`limit`, `cursor`). Each item is one card:

```json
{ "id": "…", "mediaKind": "photo", "mediaUrl": "https://…/stories/media/….jpg", "authorName": "خالد", "caption": "شوي الاستراحة", "vendor": { "id": "…", "name": { "ar": "ملحمة النخبة", "en": "Al Nokhba Butchery" }, "logoUrl": "https://…" }, "createdAt": "2026-11-30T09:15:00.000Z" }
```

- `mediaKind` is `photo` or `video`. A video is an MP4 at `mediaUrl`.
- `authorName` is the customer's **first name** only.
- `mediaUrl` is null only if the file is gone, and `vendor` is null only if the store no longer exists. Skip such a card.
- Each card also has `authorType` (`customer`, `vendor` or `platform`), `durationMs` (a video's length, null for a photo), `link` (`{ kind: "product" | "store", id }` or null), `publishedAt` and `expiresAt`.
- Customer stories always show. Vendor and Jazlah stories show only while `features.vendorStories` is on.

**The stories bar:** `GET /v1/public/stories/groups` returns `{ items }`, one group per author: `{ key, authorType, authorName, vendor, stories }`, Jazlah's first, then by each author's newest story; the stories inside run oldest first. `key` is stable for an author (`platform`, `vendor:<id>`, or an opaque hash for a customer): use it to remember what was seen.

**Views:** `POST /v1/public/stories/{id}/views` (no body) counts one open; 204. A story not live (unknown, pending, hidden or expired) is `NOT_FOUND`.

- The design's "order like this" product card, the star count and the share and report actions are not in the API yet.

## Vendor dashboard (while `features.vendorStories` is on)

`POST /v1/vendor/stories` with `{ mediaId, caption?, link? }` posts an offer story for the vendor's store: the file is the vendor user's own `stories.media` upload, and `link` may point to one of the store's own published products or to the store itself (anything else is `VALIDATION_FAILED` on `link.id`). It follows the review mode like a customer story. `GET /v1/vendor/stories` lists the store's stories in every state, paged. With the flag off both answer `FEATURE_DISABLED`.

## Admin dashboard: «مراجعة القصص»

| Call | Does |
|---|---|
| `GET /v1/admin/stories?status=pending` | The review queue, newest first, paged. Leave out `status` for every story, or use `approved` (showing now), `expired` (approved, past its end), `rejected` or `hidden`. Each story also has `orderId`, `orderNumber`, `status`, `isExpired` (approved but past its end: show it as expired), `rejectionReason` and `reviewedAt`. |
| `POST /v1/admin/stories/{id}/approve` | Publishes the story to the feed. |
| `POST /v1/admin/stories/{id}/reject` | `{ reason }`, 1 to 500 characters, shown to the customer. The story never shows. |
| `POST /v1/admin/stories/{id}/hide` | `{ reason }`. Takes a published story out of the feed (status `hidden`). A story that isn't published is `STORY_NOT_PUBLISHED`. |
| `POST /v1/admin/stories` | `{ mediaId, caption?, link? }`: a Jazlah story, live at once (`features.vendorStories` must be on). The file is the admin's own `stories.media` upload. |
| `GET /v1/admin/stories/counts` | `{ pending, approved, expired, rejected, hidden }` for the tabs (`approved` counts the stories showing now, `expired` the approved ones past their end), and the stats row: `publishedThisWeek` (since Sunday 00:00 Riyadh), `avgReviewMinutes` (posting to approve or reject, last 30 days, null for none) and `pointsAwarded` (story points given, last 30 days). |
| `GET` / `PUT /v1/admin/stories/settings` | Read or set `{ moderation, visibilityHours }`. Audited. |

The list also filters by `authorType` (repeatable) and has `status=hidden`; each story has `viewCount`. Approving publishes the story for `visibilityHours` and gives a customer author the `story_published` loyalty bonus (amount from the loyalty settings, only while `features.loyalty` is on); a post-moderation customer story gets it on posting.

Both review calls answer 200 with the story and are audited. Reviewing a story that is no longer pending is `STORY_ALREADY_REVIEWED`: reload the queue. An unknown id is `NOT_FOUND`.

The design's «reported» tab (customer reports, deferred) and export are not in the API yet.

## Development data

`pnpm db:seed` adds 8 approved demo stories, using the design's photos and names. They have no order (`orderId` and `orderNumber` are null), because the seed places no orders.
