# Pickup stories («قصص الاستلام»)

A customer posts a photo or a short video of an order they received. An admin reviews it, and once approved it shows to everyone in the stories feed: the home screen's stories row and the «قصص الاستلام» screen (Figma 352-32934; the admin's «مراجعة القصص» is 352-34228).

## Customer app: posting a story

1. **Upload the file** as purpose `stories.media` ([uploads.md](uploads.md)): `image/jpeg`, `image/png`, `image/webp` or `video/mp4`, up to 30 MiB. Request the ticket, upload, then confirm.
2. **Post it:** `POST /v1/customer/stories` with `{ orderId, mediaId, caption? }`. It answers 201 with the story, `status: "pending"`.

```json
{ "orderId": "7f3a1c2e-1b2d-4c5e-8f90-1a2b3c4d5e6f", "mediaId": "0b9e6a1d-2f3c-4d5e-8a7b-6c5d4e3f2a1b", "caption": "مفطح العزيمة وصل طازج وفي وقته" }
```

- The order must be the customer's own and **delivered or collected**. Before that the answer is `STORY_ORDER_NOT_DELIVERED`, with the order's status in `details.status`. Another customer's order is `NOT_FOUND`.
- **One story per order.** A second one is `STORY_ALREADY_EXISTS`.
- The file must be this customer's confirmed `stories.media` upload. Another file, or one of another purpose, is `MEDIA_NOT_FOUND`. A file not confirmed yet is `MEDIA_NOT_READY`.
- `caption` is optional, 1 to 300 characters. It is trimmed, and blank means no caption.

**My stories:** `GET /v1/customer/stories` lists the customer's own stories in every state, newest first, paged by cursor (`{ items, nextCursor }`). A rejected story has `rejectionReason`, written by the admin for the customer.

## The feed (no sign-in)

`GET /v1/public/stories` returns approved stories only, newest first, at most 50 a page (`limit`, `cursor`). Each item is one card:

```json
{ "id": "…", "mediaKind": "photo", "mediaUrl": "https://…/stories/media/….jpg", "authorName": "خالد", "caption": "شوي الاستراحة", "vendor": { "id": "…", "name": { "ar": "ملحمة النخبة", "en": "Al Nokhba Butchery" }, "logoUrl": "https://…" }, "createdAt": "2026-11-30T09:15:00.000Z" }
```

- `mediaKind` is `photo` or `video`. A video is an MP4 at `mediaUrl`.
- `authorName` is the customer's **first name** only.
- `mediaUrl` is null only if the file is gone, and `vendor` is null only if the store no longer exists. Skip such a card.
- The design's "order like this" product card, the star count and the share and report actions are not in the API yet.

## Admin dashboard: «مراجعة القصص»

| Call | Does |
|---|---|
| `GET /v1/admin/stories?status=pending` | The review queue, newest first, paged. Leave out `status` for every story, or use `approved` or `rejected`. Each story also has `orderId`, `orderNumber`, `status`, `rejectionReason` and `reviewedAt`. |
| `POST /v1/admin/stories/{id}/approve` | Publishes the story to the feed. |
| `POST /v1/admin/stories/{id}/reject` | `{ reason }`, 1 to 500 characters, shown to the customer. The story never shows. |

Both review calls answer 200 with the story and are audited. Reviewing a story that is no longer pending is `STORY_ALREADY_REVIEWED`: reload the queue. An unknown id is `NOT_FOUND`.

The design's tab counts, weekly stats and points («+50 نقطة») are not in the API yet. Points come with loyalty.

## Development data

`pnpm db:seed` adds 8 approved demo stories, using the design's photos and names. They have no order (`orderId` and `orderNumber` are null), because the seed places no orders.
