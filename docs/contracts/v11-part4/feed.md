# Feed marketplace contract (FED, v1.1 Part 4)

Covers #149 FED-API-1: seller applications, feed types, listings, buy requests, public browse, and the hand-off to chat. Clients: #151 FED-DSH-1 (dashboard), #152 FED-MOB-1 (mobile). Moderation (#150 FED-API-2) is in [moderation.md](moderation.md); chat (#155 CHT-API-1) is in [chat.md](chat.md). Playbook: [v11-part4-playbook.md](../../delivery/v11-part4-playbook.md).

Conventions are the API's existing ones:

- Money is integer halalas. In the feed, a price is **what the seller enters**: no VAT math, no platform fee, no payment (playbook §3).
- Names are `{ar, en}`.
- Timestamps are UTC ISO strings. Clients show them in Riyadh time in the agreed format (`2:00 م`, never ISO), and relative times ("منذ 5 دقائق") come from the one shared formatter.
- A day (`neededBy`) is a Riyadh calendar day, `yyyy-MM-dd`.
- Lists are keyset pages `{items, nextCursor}` (`cursor`, `limit` 1–50, default 20) unless the endpoint says otherwise. The cursor is opaque. A cursor read with other filters or another sort answers `400 VALIDATION_FAILED` on `cursor`. The owner lists (`my/listings`, `my/buy-requests`) use the project's standard page cursor, which is not tied to `status`: the client drops the cursor when the tab changes (manager, review L-3).
- Errors are `{code, message, details?, requestId}`. Validation is `400 VALIDATION_FAILED` with `details: [{field, constraints}]`.
- **Browse is public** (no sign-in): `/v1/public/feed/*`. Everything else is `/v1/customer/feed/*` and needs a customer token. Without one the answer is `401 UNAUTHORIZED`; the app sends a guest who taps «ابدأ محادثة», «أرسل عرضك» or «انشر إعلانك» to sign-in.
- Every action answers the same body as the next `GET` for that audience.
- Every customer route can also answer `401 UNAUTHORIZED`, `401 ACCESS_TOKEN_EXPIRED`, `403 ACCOUNT_DISABLED` (a deactivated customer) and `429 RATE_LIMITED`. Every public route can also answer `429 RATE_LIMITED`. These are not repeated below.

All paths are under `/v1`.

## 0. Decisions in this contract

These are the manager's locked decisions (playbook §3, plus the manager's messages of 2026-12-25):

- No payments.
- Sellers are customers approved by the admin, and the CR number is optional.
- The 5 seeded types, which the admin manages.
- Listings last 30 days and can be renewed.
- An expiring-soon push.
- Public browse.
- **No review of each listing**: an approved seller's listing is live at once.
- Units are `bale | ton | kg | bag`.
- The CR document is an image.
- The seller's phone goes to signed-in users.
- Removed or expired listings answer `404 FEED_LISTING_NOT_FOUND` to others.

This contract also decides the following. The manager reviews these with the contract.

| #    | Decision                                                                                                                                                                                                                                                                                       | Why                                                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1  | **No review of each listing** (manager). Figma's «إعلاناتي» tabs «قيد المراجعة / مرفوضة» and the admin tab «بانتظار المراجعة» are not built. They go in `docs/frontend/not-built-yet.md`. «إعلاناتي» has the tabs «منشورة / متوقفة / منتهية / محذوفة من الإدارة».                              | The seller was vetted at the application, and moderation removes listings after the fact (#150).                                             |
| D-2  | **A unit can carry a weight.** `unit` is `bale`, `ton`, `kg` or `bag` (manager). `unitWeightKg` is optional (1–2000) for `bale` and `bag`, and always null for `ton` and `kg`. The API computes `pricePerKgHalalas` when the weight is known. Figma's «حزمة 20 كجم» is shown as «بالة 20 كجم». | Figma shows «بالة 15 كجم» and «1.90 ﷼ للكجم». The clients hold the unit labels and plurals.                                                  |
| D-3  | **City is free text** (2–50 characters, Arabic expected), as in coverage zones and kitchens. `GET /public/feed/cities` reuses the coverage cities and adds the cities that listings already use.                                                                                               | No city lookup exists. Coverage cities are delivery zones, and feed sellers are anywhere in Saudi Arabia (Figma shows حائل).                 |
| D-4  | **The buy-request board shows the requester's first name only**: the first word of `CustomerProfile.fullName`. It is null with no name, and the client then shows «عميل جزلة» / "Jazlah customer".                                                                                             | The board is public, and a full name would show a customer to guests (PDPL). Figma's full name («منصور العتيبي») goes on the design-QA list. |
| D-5  | **Public location is rounded** to 2 decimals (about 1 km). Only the owner sees the exact point; `distanceKm` uses the rounded one (#975).                                                                                                                                                      | A listing point can be a farm or a home.                                                                                                     |
| D-6  | **The seller deletes with status `deleted`** (terminal, hidden everywhere). It is not a row delete.                                                                                                                                                                                            | Conversations and reports keep their context.                                                                                                |
| D-7  | **Status is read as of now.** An `active` or `paused` listing whose `expiresAt` has passed reads `expired` on every route, before the job writes it. So does an `open` buy request.                                                                                                            | "Expired listings leave browse at once" (acceptance), whatever the job's cadence.                                                            |
| D-8  | **Renewing doesn't bump the listing in `newest`**, which sorts by `createdAt`.                                                                                                                                                                                                                 | Otherwise sellers renew daily to stay on top.                                                                                                |
| D-9  | **New admin area `feed`.** `ADMIN_PERMISSIONS` only has single-word areas, so the playbook's `feed.moderate` is the area `feed`. #149 adds it for feed types; #150 uses it for moderation.                                                                                                     | It is the existing permission model. The staff-role screen needs one label, «سوق الأعلاف / Feed marketplace».                                |
| D-10 | **«N محادثات» on «إعلاناتي» is built** (manager): `conversationsCount` on the owner view comes from chat's `ConversationCountReader` (§4.6). «N مشاهدة» is `viewsCount`.                                                                                                                       | Figma 100%. Chat owns conversations; a shared port keeps the modules apart.                                                                  |
| D-11 | **«بائع معتمد» is not a field.** Every listing's seller is approved, so the client always shows the badge on a listing. The seller card has no avatar: the client shows initials, as chat does.                                                                                                | DoD: no field that always has the same value.                                                                                                |
| D-12 | **Price copy:** «السعر حسب البائع / Price set by the seller», with no VAT line. The post form's helper text is «السعر الذي تبيع به الوحدة / Your price per unit», replacing Figma's «بدون ضريبة».                                                                                              | No VAT math in the feed.                                                                                                                     |

## 1. Flag `feed`

The name is a contract and is never renamed. Production keeps it off. JAZ-API-1's flags PR adds it to `FEATURE_FLAGS`, `FeatureFlagsResponseDto` and `UpdateFeatureFlagsDto`.

| Entry point                                         | Flag off                                                                                                                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every `/customer/feed/*` and `/public/feed/*` route | `404 FEATURE_DISABLED` with `details.feature = "feed"`, from `@RequireFeature('feed')` on the controller, before body validation                            |
| `POST /customer/feed/buy-requests/:id/respond`      | As above, and the use case then checks `chat`: off answers `404 FEATURE_DISABLED` with `details.feature = "chat"`. `FeatureGuard` reads one flag per route. |
| Chat open with a `feed_*` context                   | Chat checks `chat`, then `feed` (chat.md §1)                                                                                                                |
| `/admin/feed/types*`, `/admin/feed/settings`        | Open, so ops can prepare before launch (as the occasions settings are)                                                                                      |
| Jobs                                                | Expiry still runs, so states stay true. No push is sent while the flag is off.                                                                              |

When the flag is off, clients hide every entry point, count and badge: the «سوق الأعلاف» tile and tab, «إعلاناتي» and «طلبات الشراء». A deep link opens the home screen. In the dashboard, «سوق الأعلاف» shows only the types and settings pages.

## 2. Status machines

Repeating an action that is already done answers 200 with the same body and changes nothing. These are the "(no-op)" rows below. Any other action not in a table answers `409 …_ACTION_NOT_ALLOWED` with `details: {status, action}`.

### 2.1 Seller status (`GET /customer/feed/me` → `sellerStatus`)

| `sellerStatus` | AR           | EN              | App screen                                                                       |
| -------------- | ------------ | --------------- | -------------------------------------------------------------------------------- |
| `none`         | —            | —               | «طلب التسجيل كبائع» form                                                         |
| `pending`      | قيد المراجعة | Under review    | «طلب التسجيل كبائع · قيد المراجعة»                                               |
| `rejected`     | مرفوض        | Rejected        | «… · مرفوض»: the reason label (moderation.md §3.5), the note, and «قدّم مرة أخرى» |
| `approved`     | بائع معتمد   | Approved seller | seller tools                                                                     |
| `banned`       | محظور        | Banned          | «… · محظور». #150 fills it, and it wins over every other value (moderation.md).  |

`FeedSellerApplication.status` is `pending | approved | rejected`.

| From                                        | Action                                                | To                                                                     | Who                          |
| ------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------- |
| no application, or the latest is `rejected` | `POST /customer/feed/seller-applications`             | `pending`                                                              | customer who isn't a seller  |
| `pending`                                   | the same POST (no-op)                                 | `pending`, the same application, 200                                   | customer                     |
| `pending`                                   | approve                                               | `approved`, with `users.is_feed_seller = true` in the same transaction | admin `feed` (moderation.md) |
| `approved`, `rejected`                      | approve or reject again                               | `409 SELLER_APPLICATION_NOT_PENDING` (moderation.md)                   | admin `feed`                 |
| `pending`                                   | reject with `rejectionReasonCode` and `rejectionNote` | `rejected`                                                             | admin `feed` (moderation.md) |

A user has at most one `pending` application (a partial unique index).

### 2.2 `FeedListing.status`

| Status    | AR               | EN               | In browse | Meaning                                                                                   |
| --------- | ---------------- | ---------------- | --------- | ----------------------------------------------------------------------------------------- |
| `active`  | منشور            | Live             | yes       | Visible until `expiresAt`                                                                 |
| `paused`  | متوقف            | Paused           | no        | Paused by the seller. The clock keeps running.                                            |
| `expired` | منتهي            | Expired          | no        | `expiresAt` passed (D-7). It can be renewed.                                              |
| `removed` | محذوف من الإدارة | Removed by admin | no        | Moderation removed it. `removedReasonCode` and `removedNote` are for the owner and admin. |
| `deleted` | محذوف            | Deleted          | no        | Deleted by the seller (terminal)                                                          |

| From                          | Action                                    | To                                                                                   | Who                          |
| ----------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------- |
| (none)                        | `POST /customer/feed/my/listings`         | `active`, `expiresAt = now + listingDays`                                            | approved seller              |
| `active`                      | `pause`                                   | `paused`                                                                             | owner                        |
| `paused`                      | `pause` (no-op)                           | `paused`                                                                             | owner                        |
| `paused`                      | `resume`                                  | `active` (checks `maxActiveListings`)                                                | owner                        |
| `active`                      | `resume` (no-op)                          | `active`                                                                             | owner                        |
| `active`, `paused`            | `renew`                                   | same status, `expiresAt = now + listingDays`                                         | owner                        |
| `expired`                     | `renew`                                   | `active`, `expiresAt = now + listingDays` (checks `maxActiveListings`)               | owner                        |
| `active`, `paused`, `expired` | `PATCH` (edit)                            | same status. `expiresAt` is unchanged.                                               | owner                        |
| `active`, `paused`, `expired` | `DELETE`                                  | `deleted`                                                                            | owner                        |
| `deleted`                     | `DELETE` (no-op)                          | `deleted`                                                                            | owner                        |
| `active`, `paused`            | expiry job, or any read after `expiresAt` | `expired`                                                                            | system                       |
| `active`, `paused`, `expired` | remove (reason code and note)             | `removed`                                                                            | admin `feed` (moderation.md) |
| `removed`                     | restore                                   | `active` if `expiresAt > now`, else `expired`. It doesn't check `maxActiveListings`. | admin `feed` (moderation.md) |

- Errors: `409 FEED_LISTING_ACTION_NOT_ALLOWED` for a transition not in the table, and `409 FEED_LISTING_LIMIT` with `details: {max}` from the limit checks.
- The owner view has `allowedActions[]`: a subset of `edit`, `pause`, `resume`, `renew`, `delete`, in that order, without the no-ops. The client shows only these buttons. While moderation bans the owner, it keeps only `pause` and `delete` (#1006).

### 2.3 `FeedBuyRequest.status`

| Status    | AR               | EN               | On the board | Meaning                               |
| --------- | ---------------- | ---------------- | ------------ | ------------------------------------- |
| `open`    | مفتوح            | Open             | yes          | Sellers can respond until `expiresAt` |
| `closed`  | مغلق             | Closed           | no           | Closed by the requester               |
| `expired` | منتهي            | Expired          | no           | `expiresAt` passed (D-7)              |
| `removed` | محذوف من الإدارة | Removed by admin | no           | Moderation removed it                 |

| From                        | Action                                    | To                                                                                                       | Who                          |
| --------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------- |
| (none)                      | `POST /customer/feed/my/buy-requests`     | `open`. `expiresAt` = the earlier of the end of `neededBy` (Riyadh 23:59:59) and `now + buyRequestDays`. | any signed-in customer       |
| `open`                      | `PATCH` (edit)                            | `open`. `expiresAt` is recomputed from the new `neededBy` and the original `createdAt`.                  | owner                        |
| `open`                      | `close`                                   | `closed`                                                                                                 | owner                        |
| `closed`                    | `close` (no-op)                           | `closed`                                                                                                 | owner                        |
| `open`                      | expiry job, or any read after `expiresAt` | `expired`                                                                                                | system                       |
| `open`, `closed`, `expired` | remove (reason code and note)             | `removed`                                                                                                | admin `feed` (moderation.md) |
| `removed`                   | restore                                   | `open` if `expiresAt > now`, else `expired`                                                              | admin `feed` (moderation.md) |

- Errors: `409 FEED_BUY_REQUEST_ACTION_NOT_ALLOWED`.
- `allowedActions[]` (owner) is a subset of `edit`, `close`. While moderation bans the owner, it is only `close` on an open request (#1006).
- There is no reopen: the customer posts a new request.

## 3. Shapes

### 3.1 `FeedType`

```json
{
  "id": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
  "code": "alfalfa",
  "name": { "ar": "برسيم", "en": "Alfalfa" },
  "sortOrder": 1
}
```

`AdminFeedType`:

```json
{
  "id": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
  "code": "alfalfa",
  "name": { "ar": "برسيم", "en": "Alfalfa" },
  "sortOrder": 1,
  "isHidden": false,
  "activeListingsCount": 12,
  "createdAt": "2026-12-26T00:01:00.000Z",
  "updatedAt": "2026-12-26T00:01:00.000Z"
}
```

The migration seeds these types:

| code          | AR       | EN               | sortOrder |
| ------------- | -------- | ---------------- | --------- |
| `alfalfa`     | برسيم    | Alfalfa          | 1         |
| `barley`      | شعير     | Barley           | 2         |
| `concentrate` | علف مركز | Concentrate feed | 3         |
| `straw`       | تبن      | Straw            | 4         |
| `corn`        | ذرة      | Corn             | 5         |

An unknown type id (no such row) in a new listing, request, application or edit answers `400 VALIDATION_FAILED` on the type field (constraint `isFeedType`, O-2).

A hidden type:

- leaves `GET /public/feed/types`, so no chip or filter shows it;
- can't be used in a new listing, request or application (`422 FEED_TYPE_HIDDEN`), or in an edit that changes the type;
- keeps its existing listings and requests readable and in browse, with its name.

### 3.2 `FeedListing` (public browse and public detail)

```json
{
  "id": "6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21",
  "type": {
    "id": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
    "code": "alfalfa",
    "name": { "ar": "برسيم", "en": "Alfalfa" }
  },
  "title": "برسيم حجازي درجة أولى",
  "description": "برسيم نظيف محصود هذا الأسبوع، مكبوس ومحفوظ في مستودع مظلل.",
  "quantity": 120,
  "minOrderQuantity": 10,
  "unit": "bale",
  "unitWeightKg": 20,
  "priceHalalasPerUnit": 3800,
  "pricePerKgHalalas": 190,
  "city": "الخرج",
  "location": { "latitude": 24.16, "longitude": 47.33 },
  "distanceKm": 12.4,
  "images": [
    {
      "mediaId": "9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51",
      "url": "https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp"
    }
  ],
  "deliveryAvailable": true,
  "deliveryNotes": "داخل الخرج والرياض",
  "status": "active",
  "expiresAt": "2027-01-24T09:00:00.000Z",
  "seller": {
    "id": "3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01",
    "name": "مؤسسة الواحة للأعلاف",
    "city": "الخرج",
    "sellerSince": "2026-03-14T10:12:00.000Z"
  },
  "createdAt": "2026-12-25T09:00:00.000Z",
  "updatedAt": "2026-12-25T09:00:00.000Z"
}
```

- **The card** uses `title`, `distanceKm`, `priceHalalasPerUnit`, `unit` and `unitWeightKg`, `city`, `images[0]`, `type`, `deliveryAvailable` and `createdAt`.
- `pricePerKgHalalas` = round half up of `priceHalalasPerUnit / weightKg`. `weightKg` is `unitWeightKg` for bale and bag, 1000 for `ton` and 1 for `kg`. It is null for a bale or bag with no weight.
- `location` is rounded to 2 decimals (D-5). `distanceKm` is the PostGIS distance from `near` to the rounded point (D-5), rounded to 0.1 km. It is null without `near`.
- `images` holds 1–5 items in the seller's order; the first is the cover.
- `seller.name` is the approved application's `businessName`, and `seller.city` is its city. `sellerSince` is the approval time; the client shows «عضو منذ مارس 2026».

### 3.3 `FeedListingDetail` (signed-in viewer)

This is `FeedListing` plus:

```json
{
  "seller": {
    "id": "3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01",
    "name": "مؤسسة الواحة للأعلاف",
    "city": "الخرج",
    "sellerSince": "2026-03-14T10:12:00.000Z",
    "phone": "+966501234567"
  },
  "isMine": false,
  "canChat": true,
  "blockedByMe": false,
  "blockedMe": false
}
```

- `seller.phone` is the seller's account phone (E.164), behind «اتصال». Calling is allowed (playbook §3).
- `canChat` = not `isMine`, the listing is `active`, the caller is not banned from the feed (opening a chat answers `FEED_BANNED`; #993), and neither block flag is set. The client shows «ابدأ محادثة» only when it is true.
- `blockedByMe` and `blockedMe` come from chat's `UserBlockReader` (chat.md §4). With `blockedByMe`, the client shows the Figma blocked state with «إلغاء الحظر».

### 3.4 `MyFeedListing` (owner)

This is `FeedListing` with the exact `location`, `distanceKm: null`, and:

```json
{
  "viewsCount": 42,
  "conversationsCount": 6,
  "allowedActions": ["edit", "pause", "renew", "delete"],
  "removedReasonCode": null,
  "removedNote": null
}
```

- `viewsCount` counts the reads of the public detail and the signed-in detail. The owner's own reads aren't counted on the signed-in route. The count is approximate.
- `conversationsCount` is the number of conversations on the listing that have at least one message (an empty opened conversation is in no chat list, chat.md §5.2; blocked ones count), from `ConversationCountReader.countByContexts` in one batch per page. It is 0 with no provider. The client shows «محادثة واحدة» / «6 محادثات» (Arabic plurals).
- `removedReasonCode` and `removedNote` are set when the listing is `removed`. The labels are in moderation.md §3.5.
- The owner card shows the city only, since there is no distance.

### 3.5 `FeedBuyRequest` (public board and public detail)

```json
{
  "id": "b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01",
  "type": {
    "id": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
    "code": "alfalfa",
    "name": { "ar": "برسيم", "en": "Alfalfa" }
  },
  "quantity": 5,
  "unit": "ton",
  "unitWeightKg": null,
  "budgetHalalasPerUnit": 185000,
  "city": "الرياض",
  "location": null,
  "distanceKm": null,
  "neededBy": "2027-01-05",
  "notes": "برسيم حجازي نظيف، الاستلام من المزرعة",
  "status": "open",
  "expiresAt": "2027-01-05T20:59:59.000Z",
  "responsesCount": 3,
  "requester": { "firstName": "منصور" },
  "createdAt": "2026-12-25T07:00:00.000Z"
}
```

- The client builds the card title: «مطلوب {quantity} {unit} {type}» / "Wanted: {quantity} {unit} of {type}" (e.g. «5 طن», «200 كيس», "5 tons of alfalfa").
- `responsesCount` counts distinct responding sellers: «رد واحد» / «3 ردود» / «7 ردود».
- `budgetHalalasPerUnit`, `location` (rounded as in D-5), `neededBy` and `notes` are optional.

### 3.6 `FeedBuyRequestDetail` (signed-in viewer)

This is `FeedBuyRequest` plus `"isMine": false, "canRespond": true, "blockedByMe": false, "blockedMe": false`. `canRespond` = the caller is an approved seller not banned from the feed (#993), not `isMine`, the request is `open`, and neither block flag is set.

### 3.7 `MyFeedBuyRequest` (owner)

This is `FeedBuyRequest` with the exact `location`, `distanceKm: null`, and `"allowedActions": ["edit", "close"], "removedReasonCode": null, "removedNote": null`.

### 3.8 `FeedSellerApplication` (customer)

```json
{
  "id": "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51",
  "businessName": "مؤسسة الواحة للأعلاف",
  "crNumber": "1010123456",
  "city": "الخرج",
  "types": [
    {
      "id": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
      "code": "alfalfa",
      "name": { "ar": "برسيم", "en": "Alfalfa" }
    }
  ],
  "documentMediaId": "4b5c6d7e-8f9a-4b1c-9d2e-3f4a5b6c7d81",
  "notes": null,
  "status": "rejected",
  "rejectionReasonCode": "invalid_registration",
  "rejectionNote": "رقم السجل لا يطابق اسم النشاط",
  "createdAt": "2026-12-25T08:00:00.000Z",
  "decidedAt": "2026-12-25T11:30:00.000Z"
}
```

The admin shape (list, detail with the document's signed URL, approve, reject) is in moderation.md.

## 4. Endpoints

### 4.1 Public (guest OK)

**`GET /v1/public/feed/types`** → 200 `{ "items": [FeedType] }`

- Visible types, by `sortOrder` and then the AR name.
- Not paged: n/a, a bounded lookup (the admin keeps it short, like the categories).

**`GET /v1/public/feed/cities`** → 200

```json
{ "cities": ["الرياض", "جدة", "الدمام", "بريدة", "الخرج", "حائل"] }
```

- The coverage cities (`GET /public/coverage/cities`) come first, in their order.
- Then the other distinct cities of active listings and open requests, by AR name.
- Cached 60 s. Not paged: a bounded lookup.

**`GET /v1/public/feed/listings?typeId&city&priceMin&priceMax&deliveryAvailable&q&near&sort&cursor&limit`** → 200

```json
{ "items": [FeedListing], "nextCursor": "WyIyMDI2LTEyLTI1VDA5OjAwOjAwLjAwMFoiLCI2YzFlMmY0MCJd", "totalCount": 24 }
```

- Filters:
  - `typeId`: uuid.
  - `city`: exact.
  - `priceMin` and `priceMax`: halalas per unit, inclusive.
  - `deliveryAvailable=true`.
  - `q` (2–50 characters): matches the title, description, seller name, or type name (AR or EN), case-insensitive.
  - `near=lat,lng` (e.g. `near=24.7136,46.6753`): inside Saudi Arabia (lat 16–33, lng 34–56).
- `sort`:
  - `newest` (default): by `createdAt`, newest first.
  - `nearest`: needs `near`.
  - `price_asc` or `price_desc`: by price.
  - Ties break by `id`.
- Only `active` listings that are not expired appear (D-7), whose seller is not deactivated (O-6: `users.disabled_at` and `deleted_at` null). #150 adds "seller not banned".
- `totalCount` counts every match of the filters, ignoring the cursor. It feeds «عرض 24 إعلانًا».
- «إعلانات قريبة منك» is `sort=nearest&limit=3`. The home screen's «طلبات شراء» is the board with `limit=2`.
- Errors:
  - `400 VALIDATION_FAILED`: a bad filter, `priceMin > priceMax`, `nearest` without `near`, or a foreign cursor.
  - `404 FEATURE_DISABLED`.

**`GET /v1/public/feed/listings/:id?near`** → 200 `FeedListing`

- Only `active` listings that are not expired.
- Anything else answers `404 FEED_LISTING_NOT_FOUND` with `details: {reason}`, where `reason` is `expired`, `paused`, `removed` or `deleted`. An unknown id, or a listing of a deactivated seller (O-6), gets `reason: null`.
  - The client shows the Figma state, never an error screen: «تفاصيل الإعلان · محذوف» for `removed`/`deleted`, and «الإعلان غير متاح» for `expired`/`paused`.
  - #150 adds `reason: "seller_banned"` («محظور»).
- Each 200 adds 1 to `viewsCount`, best-effort, after the response.
- Errors: `404 FEED_LISTING_NOT_FOUND`, `404 FEATURE_DISABLED`, `400 VALIDATION_FAILED` (`near`).

**`GET /v1/public/feed/buy-requests?typeId&city&near&sort&cursor&limit`** → 200 `{ "items": [FeedBuyRequest], "nextCursor": null, "totalCount": 2 }`

- `sort` is `newest` (default) or `nearest` (needs `near`). Requests without a location sort last.
- Only `open` requests that are not expired appear, whose requester is not deactivated (O-6). #150 adds "requester not banned". A deactivated requester's request detail answers `404 FEED_BUY_REQUEST_NOT_FOUND` with `reason: null`.
- Errors: `400 VALIDATION_FAILED`, `404 FEATURE_DISABLED`.

**`GET /v1/public/feed/buy-requests/:id`** → 200 `FeedBuyRequest`

- Only `open` requests that are not expired.
- Anything else answers `404 FEED_BUY_REQUEST_NOT_FOUND` with `details: {reason}`: `closed`, `expired`, `removed` or null.
- Errors: `404 FEED_BUY_REQUEST_NOT_FOUND`, `404 FEATURE_DISABLED`.

### 4.2 Customer: viewer detail

**`GET /v1/customer/feed/listings/:id?near`** → 200 `FeedListingDetail`

- It follows the public visibility rule. The owner also gets 200 in any status except `deleted`, with `isMine: true`.
- Errors: `404 FEED_LISTING_NOT_FOUND`, `404 FEATURE_DISABLED`.

**`GET /v1/customer/feed/buy-requests/:id`** → 200 `FeedBuyRequestDetail`. The same rule, with `404 FEED_BUY_REQUEST_NOT_FOUND`.

**`GET /v1/customer/feed/listings?…`** and **`GET /v1/customer/feed/buy-requests?…`** (#998) → 200, the same query, page, item shape and errors as the public list and board (§4.1), plus `401`.

- They leave out the posts of users the caller blocked, and `totalCount` leaves them out too. Only the caller's own blocks count: a user who blocked the caller still shows.
- The app calls these when signed in and the public ones for a guest. A detail of a blocked user's post still answers 200 with its block flags.

### 4.3 Customer: seller status and application

**`GET /v1/customer/feed/me`** → 200

```json
{
  "sellerStatus": "approved",
  "isSeller": true,
  "application": {
    "id": "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51",
    "businessName": "مؤسسة الواحة للأعلاف",
    "crNumber": null,
    "city": "الخرج",
    "types": [
      {
        "id": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
        "code": "alfalfa",
        "name": { "ar": "برسيم", "en": "Alfalfa" }
      }
    ],
    "documentMediaId": null,
    "notes": null,
    "status": "approved",
    "rejectionReasonCode": null,
    "rejectionNote": null,
    "createdAt": "2026-12-25T08:00:00.000Z",
    "decidedAt": "2026-12-25T09:00:00.000Z"
  },
  "listingCounts": { "active": 3, "paused": 1, "expired": 0, "removed": 0 },
  "maxActiveListings": 20
}
```

- `application` is the latest one, or null.
- `listingCounts` feeds the «إعلاناتي» tab counts. It is all zeros for a user who isn't a seller.
- #150 adds `feedBanned: boolean` (moderation.md) to this shape and makes `sellerStatus` read `banned` while it is true (K-1).
- `isSeller` (#998) says whether the user is an approved seller, banned or not. A banned seller (`sellerStatus: banned`, `isSeller: true`) keeps «إعلاناتي» read-only: the list, the removed tab with its reason, pause and delete answer; posting, editing and renewing answer `FEED_BANNED`. A banned requester can still read and close their buy requests.
- Errors: `404 FEATURE_DISABLED`.

**`POST /v1/customer/feed/seller-applications`** → 201 for a new application, or 200 with the pending one

```json
{
  "businessName": "مؤسسة الواحة للأعلاف",
  "crNumber": "1010123456",
  "city": "الخرج",
  "typeIds": ["0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61"],
  "documentMediaId": "4b5c6d7e-8f9a-4b1c-9d2e-3f4a5b6c7d81",
  "notes": null
}
```

- Fields:
  - `businessName`: 2–100 characters.
  - `crNumber`: optional, exactly 10 digits.
  - `city`: 2–50 characters.
  - `typeIds`: 1–10 unique visible types.
  - `documentMediaId`: optional. A ready `feed.seller-document` that the caller uploaded.
  - `notes`: optional, ≤ 500 characters.
- The answer is `FeedSellerApplication`. While one is `pending`, the POST returns it (200) and changes nothing.
- Errors:
  - `400 VALIDATION_FAILED`.
  - `409 FEED_ALREADY_SELLER`.
  - `422 FEED_TYPE_HIDDEN` with `details: {typeId}`.
  - `404 MEDIA_NOT_FOUND`: not yours, or another purpose.
  - `409 MEDIA_NOT_READY`.
  - `404 FEATURE_DISABLED`.
  - `403 FEED_BANNED` (#150).

### 4.4 Customer: my listings (approved sellers)

Every route here first runs `FeedEligibility.assertSeller` (`403 FEED_SELLER_REQUIRED`).

**Bans (K-11).** `FeedEligibility.assertNotBanned` (`403 FEED_BANNED`, filled by #150) runs only on the writes that show content to others: apply, create, edit, renew and resume a listing, create and edit a buy request, respond, and opening a chat. A banned user may still pause and delete listings and close buy requests (taking content down), and every `GET` answers 200.

**`POST /v1/customer/feed/my/listings`**, header `Idempotency-Key: <uuid>` → 201 `MyFeedListing`

```json
{
  "typeId": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
  "title": "برسيم حجازي درجة أولى",
  "description": "برسيم نظيف محصود هذا الأسبوع.",
  "quantity": 120,
  "minOrderQuantity": 10,
  "unit": "bale",
  "unitWeightKg": 20,
  "priceHalalasPerUnit": 3800,
  "city": "الخرج",
  "location": { "latitude": 24.1556, "longitude": 47.3346 },
  "imageMediaIds": ["9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51"],
  "deliveryAvailable": true,
  "deliveryNotes": "داخل الخرج والرياض"
}
```

- Fields:
  - `title`: 3–80 characters.
  - `description`: optional, ≤ 1000 characters.
  - `quantity`: integer, 1–1,000,000.
  - `minOrderQuantity`: optional, 1 to `quantity`.
  - `unitWeightKg`: D-2.
  - `priceHalalasPerUnit`: 1–100,000,000.
  - `location`: required, inside Saudi Arabia. The post form adds a map picker (#152).
  - `imageMediaIds`: 1–5 unique ready `feed.listing-image` files that the caller uploaded.
  - `deliveryNotes`: optional, ≤ 200 characters, only with `deliveryAvailable`.
- The same key with the same body answers **200** with the stored listing (O-1; the first call answers 201). A different body answers `422 IDEMPOTENCY_KEY_REUSED`. A missing key or one that isn't a uuid answers `VALIDATION_FAILED` on `Idempotency-Key` (the complaints pattern).
- A seller has at most `maxActiveListings` listings that are `active` or `paused`.
- Errors:
  - `400 VALIDATION_FAILED`.
  - `403 FEED_SELLER_REQUIRED`.
  - `422 FEED_TYPE_HIDDEN`.
  - `404 MEDIA_NOT_FOUND`.
  - `409 MEDIA_NOT_READY`.
  - `409 FEED_LISTING_LIMIT`.
  - `422 IDEMPOTENCY_KEY_REUSED`.
  - `404 FEATURE_DISABLED`.

**`GET /v1/customer/feed/my/listings?status&cursor&limit`** → 200 `{items: MyFeedListing[], nextCursor}`

- `status` is one of `active`, `paused`, `expired`, `removed`. Without it, the list shows everything except `deleted`, newest first.
- Errors: `400 VALIDATION_FAILED`, `403 FEED_SELLER_REQUIRED`, `404 FEATURE_DISABLED`.

**`GET /v1/customer/feed/my/listings/:id`** → 200 `MyFeedListing`, `deleted` included. Another user's listing gets `404 NOT_FOUND`.

**`PATCH /v1/customer/feed/my/listings/:id`** → 200 `MyFeedListing`

- It takes any subset of the POST fields; `imageMediaIds` replaces the gallery.
- A field left out keeps its value. `description`, `minOrderQuantity`, `unitWeightKg` and `deliveryNotes` sent as an explicit `null` clear it (docs/frontend/conventions.md, "null clears it"). Null on any other field is `400 VALIDATION_FAILED`. The generated Dart client leaves out a null optional field, so the app sends these clears in the request body itself (MOB, manager 2026-12-26).
- Errors: those of the POST without the idempotency codes, plus `404 NOT_FOUND` and `409 FEED_LISTING_ACTION_NOT_ALLOWED`.

**`POST /v1/customer/feed/my/listings/:id/pause`**, **`/resume`**, **`/renew`**, and **`DELETE /v1/customer/feed/my/listings/:id`** → 200 `MyFeedListing` (§2.2)

- `renew` sets `expiresAt = now + listingDays`, so the expiring-soon push warns again.
- Errors: `404 NOT_FOUND`, `409 FEED_LISTING_ACTION_NOT_ALLOWED`, `409 FEED_LISTING_LIMIT` (resume, renew from expired), `403 FEED_SELLER_REQUIRED`, `404 FEATURE_DISABLED`.

### 4.5 Customer: buy requests

Posting and editing run `FeedEligibility.assertMember` and `assertNotBanned` (K-11); close runs neither.

**`POST /v1/customer/feed/my/buy-requests`**, header `Idempotency-Key: <uuid>` → 201 `MyFeedBuyRequest`

```json
{
  "typeId": "0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61",
  "quantity": 5,
  "unit": "ton",
  "unitWeightKg": null,
  "budgetHalalasPerUnit": 185000,
  "city": "الرياض",
  "location": null,
  "neededBy": "2027-01-05",
  "notes": "برسيم حجازي نظيف، الاستلام من المزرعة"
}
```

- Fields:
  - `quantity`: 1–1,000,000.
  - `unit`: required. The form adds unit chips like the post form; Figma's free-text quantity becomes a number plus a unit.
  - `unitWeightKg`: optional (D-2).
  - `budgetHalalasPerUnit`: optional, 1–100,000,000.
  - `location`: optional, inside Saudi Arabia.
  - `neededBy`: optional, from today to today + 60 days (Riyadh).
  - `notes`: optional, ≤ 500 characters.
- A customer has at most 10 `open` requests.
- Idempotency works as for listings.
- Errors:
  - `400 VALIDATION_FAILED`.
  - `422 FEED_TYPE_HIDDEN`.
  - `409 FEED_BUY_REQUEST_LIMIT` with `details: {max: 10}`.
  - `422 IDEMPOTENCY_KEY_REUSED`.
  - `404 FEATURE_DISABLED`.
  - `403 FEED_BANNED` (#150).

**`GET /v1/customer/feed/my/buy-requests?status&cursor&limit`** → page of `MyFeedBuyRequest`. `status` is one of `open`, `closed`, `expired`, `removed`; without it, all, newest first.

**`GET /v1/customer/feed/my/buy-requests/:id`**, **`PATCH …/:id`** (any subset of the POST fields), **`POST …/:id/close`** → 200 `MyFeedBuyRequest` (§2.3)

- Errors: `404 NOT_FOUND` (another user's request), `409 FEED_BUY_REQUEST_ACTION_NOT_ALLOWED`, `400 VALIDATION_FAILED`, `422 FEED_TYPE_HIDDEN`, `404 FEATURE_DISABLED`.

**`POST /v1/customer/feed/buy-requests/:id/respond`** (no body) → 200 the conversation, chat's `ConversationResponseDto` (chat.md §3.1)

```json
{
  "id": "6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11",
  "context": {
    "type": "feed_buy_request",
    "id": "b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01",
    "title": null,
    "imageUrl": null,
    "status": "open",
    "available": true,
    "priceHalalasPerUnit": 185000,
    "unit": "ton",
    "unitWeightKg": null,
    "typeName": { "ar": "برسيم", "en": "Alfalfa" },
    "quantity": 5
  },
  "myRole": "seller",
  "counterpart": {
    "userId": "9b2e7c4a-6d1f-4e3b-a5c8-7f0d1e2a3b4c",
    "name": "منصور العتيبي"
  },
  "lastMessage": null,
  "unreadCount": 0,
  "counterpartReadUpToMessageId": null,
  "blockedByMe": false,
  "blockedMe": false,
  "canSend": true,
  "readOnlyReason": null,
  "lastMessageAt": "2026-12-27T09:13:40.002Z",
  "createdAt": "2026-12-27T09:13:40.002Z"
}
```

The JSON is chat.md's. If chat.md §3.1 changes, chat.md wins.

1. Flags: `feed` (route), then `chat` (use case).
2. `FeedEligibility.assertSeller`.
3. If this seller already has a conversation on this request, it is returned with 200, whatever the request's status (chat returns an existing pair without calling `resolver.open`).
4. Otherwise:
   - The request must be visible and `open`, and not the caller's own (`CONVERSATION_SELF`).
   - Then `OpenConversationUseCase.execute({contextType: "feed_buy_request", contextId, initiatorId})` runs.
5. After it succeeds, feed records `(requestId, sellerId)` with `ON CONFLICT DO NOTHING`. Only a new row raises `responsesCount` and writes the `feed_buy_request_responded` outbox event. So a double tap gives one conversation, one count and one push.
   - ASSUMPTION (review L-2, manager): the "already responded" shortcut reads feed's row. If the conversation opens and recording the row then fails, and the owner closes the request, the seller's retry answers `409 FEED_BUY_REQUEST_CLOSED`, not the existing conversation. It is fixed once the `ConversationOpener` port says whether it created the conversation (a port change agreed with chat; #155 is merged without it).

Errors:

- `403 FEED_SELLER_REQUIRED`.
- `409 FEED_BUY_REQUEST_CLOSED` with `details: {status}`: `closed` or `expired`.
- `404 FEED_BUY_REQUEST_NOT_FOUND`: removed or unknown.
- `409 CONVERSATION_SELF`.
- `403 USER_BLOCKED` (chat).
- `404 FEATURE_DISABLED`.

### 4.6 Chat hand-off (agreed with JAZ-API-1)

- **«ابدأ محادثة» on a listing:** the app calls chat's `POST /v1/customer/conversations {contextType: "feed_listing", contextId}`. Feed adds no endpoint.
- **«أرسل عرضك»:** respond (§4.5).
- The shared ports are copied byte for byte from chat.md §4:
  - `src/common/conversation-context/conversation-context.port.ts` (`CONVERSATION_CONTEXT_RESOLVER`, `ConversationContextResolver`, `ConversationContextType`, `ConversationContextRef`, `ConversationContextPreview`)
  - `src/common/conversation-context/user-block-reader.port.ts` (`USER_BLOCK_READER`, `UserBlockReader`)
  - `src/common/conversation-context/conversation-count-reader.port.ts` (`CONVERSATION_COUNT_READER`, `ConversationCountReader`)
  - All three go in `.claude/REGISTRY.md`.
- Feed **provides** `ConversationContextResolver`:
  - `open(ref, callerId)` → `{counterpartUserId, preview}`, only for a new conversation:
    - `feed_listing`:
      - The counterpart is the seller. Any signed-in customer may open it (`assertMember`).
      - The listing must be `active` and not expired, else `409 FEED_LISTING_NOT_AVAILABLE`.
      - An invisible listing (removed, deleted, unknown) gets `404 FEED_LISTING_NOT_FOUND`.
    - `feed_buy_request`:
      - The counterpart is the requester. The caller must be a seller (`assertSeller`).
      - The request must be `open`, else `FEED_BUY_REQUEST_CLOSED`; an invisible one gets `FEED_BUY_REQUEST_NOT_FOUND`.
  - `previews(refs)`: a batch read with no rule checks, covering every status. A missing row is left out of the map.
  - The preview fields:
    - `title`: the listing's title, or null for a buy request (the client builds the title).
    - `imageUrl`: the listing cover, or null for a buy request.
    - `status`: §2.2 or §2.3.
    - `available`: `active` and not expired, or `open` and not expired.
    - `priceHalalasPerUnit`: the listing price or the request's budget.
    - `unit`: the unit code.
    - `typeName` (`{ar, en}`), `quantity` and `unitWeightKg`: so the client builds a buy request's title («مطلوب {quantity} {unit} {type}») in AR and EN (chat.md §4).
- Feed **consumes** `UserBlockReader` with `@Optional()` for the block flags in §3.3 and §3.6. With no provider, both are false.
- Feed **consumes** `ConversationCountReader` with `@Optional()` for `conversationsCount` (§3.4). With no provider, it is 0.
- An existing conversation stays readable whatever its context's status. Sending in it while the context is unavailable is chat's rule: `409 CONVERSATION_READ_ONLY` (chat.md §2.1, K-8). Only a new conversation needs `open`.

### 4.7 Admin

**`GET /v1/admin/feed/types?includeHidden=true`** → 200 `{ "items": [AdminFeedType] }`

- By `sortOrder`. Not paged: n/a, a bounded lookup.
- Errors: `403 PERMISSION_DENIED`.

**`POST /v1/admin/feed/types`** → 201 `AdminFeedType`

```json
{
  "code": "wheat-straw",
  "name": { "ar": "تبن قمح", "en": "Wheat straw" },
  "sortOrder": 6
}
```

- `code` is 2–40 characters of `[a-z0-9-]`, unique, and never changes.
- Each name is 2–40 characters. `sortOrder` is 0–999.
- Errors: `400 VALIDATION_FAILED`, `409 FEED_TYPE_CODE_TAKEN`, `403 PERMISSION_DENIED`.

**`PATCH /v1/admin/feed/types/:id`** → 200 `AdminFeedType`

- It accepts `name`, `sortOrder` and `isHidden`.
- Errors: `400 VALIDATION_FAILED`, `404 NOT_FOUND`, `403 PERMISSION_DENIED`.

**`GET /v1/admin/feed/settings`** → 200 `FeedSettings`. **`PUT /v1/admin/feed/settings`** takes the same body and answers the same.

```json
{
  "listingDays": 30,
  "expiringSoonHours": 48,
  "buyRequestDays": 14,
  "maxActiveListings": 20
}
```

- Errors: `400 VALIDATION_FAILED` (§6), `403 PERMISSION_DENIED`.
- Permissions: area `feed` (D-9) for types, and `settings` for settings.
- Audit: every write goes to the audit log with before and after values: `feed.type.created`, `feed.type.updated`, `feed.settings.updated`. Each needs a dashboard audit label.
- Applications, listings, buy requests, reports and bans are in moderation.md (#150).

## 5. Media

| Purpose                | Bucket  | Types                             | Max size | Who uploads | Who reads                                 |
| ---------------------- | ------- | --------------------------------- | -------- | ----------- | ----------------------------------------- |
| `feed.listing-image`   | public  | image/jpeg, image/png, image/webp | 5 MB     | customer    | anyone (stable URL in `images[].url`)     |
| `feed.seller-document` | private | image/jpeg, image/png, image/webp | 10 MB    | customer    | admin only, by signed URL (moderation.md) |

- Both are added to `UPLOAD_PURPOSES` and to the customer audience list, and use the existing flow: `POST /customer/media/uploads`, the storage POST, then `confirm`.
- A file attaches only if the caller uploaded it, it has the right purpose and it is ready (the vendors pattern: `MEDIA_NOT_FOUND` / `MEDIA_NOT_READY`).

## 6. Settings (`feed_settings`, one row)

| Key                 | Default | Range                                   | Meaning                                              |
| ------------------- | ------- | --------------------------------------- | ---------------------------------------------------- |
| `listingDays`       | 30      | 7–90                                    | Life of a new or renewed listing                     |
| `expiringSoonHours` | 48      | 6–168, and less than `listingDays × 24` | When the expiring-soon push goes, before `expiresAt` |
| `buyRequestDays`    | 14      | 1–60                                    | The longest life of a buy request                    |
| `maxActiveListings` | 20      | 1–200                                   | Active plus paused listings per seller               |

- Out of range answers `400 VALIDATION_FAILED`.
- A change applies to new and renewed listings, and existing `expiresAt` values stay.

## 7. Notifications and jobs

Delivery is push plus inbox, with no SMS. Templates have a title and a body in AR and EN, and `{expiresAt}` is formatted the way the existing templates format it (Riyadh).

| Kind                         | To        | When                                                  | AR title / body                                                          | EN title / body                                                               | Route              |
| ---------------------------- | --------- | ----------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ------------------ |
| `feed_listing_expiring`      | seller    | `expiresAt − expiringSoonHours`, listing `active`     | إعلانك قارب على الانتهاء / «{title}» ينتهي {expiresAt}، جدّده ليبقى ظاهرًا | Your listing ends soon / "{title}" ends {expiresAt}. Renew it to keep it live | `feed_listing`     |
| `feed_listing_expired`       | seller    | the expiry job moves an `active` listing to `expired` | انتهى إعلانك / «{title}» لم يعد ظاهرًا، تقدر تجدّده من إعلاناتي            | Your listing ended / "{title}" is no longer live. Renew it from My listings   | `feed_listing`     |
| `feed_buy_request_responded` | requester | a seller's first respond to the request               | رد جديد على طلبك / بائع رد على طلبك «{titleAr}»، افتح المحادثة           | New reply to your request / A seller replied to "{titleEn}". Open the chat    | `feed_buy_request` |

- **Parameters:**
  - `{title}` is the listing title as written (≤ 80 characters).
  - `{titleAr}` and `{titleEn}` are built by the server for the stored AR and EN texts, e.g. «مطلوب 5 طن برسيم» / "Wanted: 5 tons of alfalfa" (plural unit, lower-case type, as the app's card).
  - These are new template parameters in the notification payload.
- **Routes:**
  - `feed_listing` (id = listing): the app opens the owner listing in «إعلاناتي».
  - `feed_buy_request` (id = request): the app opens «طلباتي» › the request.
  - `feed_buy_request_responded` also carries `conversationId` (#998), the responding seller's conversation: in the inbox `data` and as the push data key `conversationId`. The app opens that conversation («افتح المحادثة»). It is absent on notices from before #998 or once the conversation is gone; then open the request.
  - #150 adds `feed_seller` and `feed` (moderation.md).
- **Jobs** (BullMQ schedulers, the occasions pattern):
  - `feed-expiry` runs every 5 minutes, batch 200. It expires `active`/`paused` listings and `open` requests past `expiresAt`, with `FOR UPDATE SKIP LOCKED`, and sends `feed_listing_expired` for listings that were `active`.
  - `feed-expiring-soon` runs every 15 minutes. It picks `active` listings with `expiresAt − expiringSoonHours ≤ now < expiresAt` and `expiring_notice_for ≠ expiresAt`, sends the push, and sets `expiring_notice_for = expiresAt`.
- Outbox keys make each push idempotent: `feed-listing-expiring:<id>:<expiresAt>`, `feed-listing-expired:<id>:<expiresAt>`, `feed-buy-request-responded:<requestId>:<sellerId>`. A renewed listing has a new `expiresAt`, so it warns again.
- No push is sent while the flag is off (§1).

## 8. Error codes (new)

| Code                                  | HTTP | When                                                                                        |
| ------------------------------------- | ---- | ------------------------------------------------------------------------------------------- |
| `FEED_SELLER_REQUIRED`                | 403  | Seller-only actions without approval                                                        |
| `FEED_ALREADY_SELLER`                 | 409  | Applying when already a seller                                                              |
| `FEED_TYPE_HIDDEN`                    | 422  | A hidden type in a new listing, request or application, or a type change (`details.typeId`) |
| `FEED_TYPE_CODE_TAKEN`                | 409  | Admin: the code exists                                                                      |
| `FEED_LISTING_NOT_FOUND`              | 404  | The listing isn't visible to the caller (`details.reason`)                                  |
| `FEED_LISTING_ACTION_NOT_ALLOWED`     | 409  | §2.2 (`details.status`, `details.action`)                                                   |
| `FEED_LISTING_NOT_AVAILABLE`          | 409  | New chat on a listing that isn't active (owner-visible states)                              |
| `FEED_LISTING_LIMIT`                  | 409  | Over `maxActiveListings` (`details.max`)                                                    |
| `FEED_BUY_REQUEST_NOT_FOUND`          | 404  | The request isn't visible (`details.reason`)                                                |
| `FEED_BUY_REQUEST_ACTION_NOT_ALLOWED` | 409  | §2.3                                                                                        |
| `FEED_BUY_REQUEST_CLOSED`             | 409  | Respond to a closed or expired request (`details.status`)                                   |
| `FEED_BUY_REQUEST_LIMIT`              | 409  | More than 10 open requests                                                                  |

- Reused codes:
  - Chat: `CONVERSATION_SELF`, `USER_BLOCKED`.
  - #150: `FEED_BANNED`.
  - Existing: `MEDIA_NOT_FOUND`, `MEDIA_NOT_READY`, `IDEMPOTENCY_KEY_REUSED` (422), `NOT_FOUND`, `FEATURE_DISABLED`, `PERMISSION_DENIED`, `VALIDATION_FAILED`, `UNAUTHORIZED`, `ACCESS_TOKEN_EXPIRED`, `ACCOUNT_DISABLED`, `RATE_LIMITED`.
- The AR and EN messages go in `error-messages.constants.ts`, and every code goes in `docs/frontend/errors.md`.

## 9. Migration `20261226000100_feed_marketplace`

Additive only.

- Enums:
  - `feed_unit` (`bale`, `ton`, `kg`, `bag`)
  - `feed_seller_application_status`
  - `feed_listing_status` (`active`, `paused`, `expired`, `removed`, `deleted`)
  - `feed_buy_request_status` (`open`, `closed`, `expired`, `removed`)
  - `feed_rejection_reason` and `feed_removal_reason` (the codes of moderation.md §3.5)
- `users.is_feed_seller boolean NOT NULL DEFAULT false`.
- `feed_types`:
  - `id`, `code` (unique), `name_ar`, `name_en`, `sort_order`, `is_hidden`, timestamps.
  - Seeded with §3.1.
- `feed_seller_applications`:
  - Columns: `id`, `user_id` (FK users), `business_name`, `cr_number` (null, `CHECK (cr_number ~ '^[0-9]{10}$')`), `city`, `document_media_id` (FK media, null), `notes`, `status`, `rejection_reason_code`, `rejection_note`, `decided_at`, `decided_by` (FK users, null), `created_at`.
  - A partial unique index on `(user_id) WHERE status = 'pending'`.
  - A check: the note is required when the code is `other`.
- `feed_seller_application_types (application_id, type_id)`: primary key on both, two FKs.
- `feed_listings`:
  - Columns:
    - `id`, `seller_id` (FK users), `type_id` (FK feed_types), `title`, `description`, `quantity`, `min_order_quantity`, `unit`, `unit_weight_kg`, `price_halalas_per_unit`, `city`
    - `latitude`, `longitude` (NOT NULL, with bounds checks)
    - `point geography(Point,4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED`, with a GiST index
    - `delivery_available`, `delivery_notes`, `status`, `expires_at`, `expiring_notice_for`, `views_count`
    - `removed_at`, `removed_reason_code`, `removed_note`, `removed_by` (FK users)
    - `deleted_at`, timestamps
  - Checks: quantity, price, the D-2 weight rule (null for ton and kg), and the note required with `other`.
  - Indexes: `(status, expires_at)`, `(type_id, status, created_at DESC)`, `(seller_id, status)`, `(status, price_halalas_per_unit)`.
- `feed_listing_images (listing_id, media_id unique, position)`.
- `feed_buy_requests`:
  - The same pattern: `requester_id`, `type_id`, `quantity`, `unit`, `unit_weight_kg`, `budget_halalas_per_unit`, `city`, and nullable `latitude`/`longitude` with a generated nullable `point` (GiST).
  - Also `needed_by date`, `notes`, `status`, `expires_at`, `removed_at`, `removed_reason_code`, `removed_note`, `removed_by`, timestamps.
  - Index `(status, expires_at)`.
- `feed_buy_request_responses (request_id, seller_id, created_at)`: primary key on both.
- `feed_settings`: a singleton row with the §6 defaults and range checks.
- Notifications:
  - New columns `notifications.feed_listing_id` and `notifications.feed_buy_request_id`, nullable FKs with `ON DELETE CASCADE`, as `campaign_id` has. Rows are never deleted anyway (D-6).
  - `notifications_one_target_check` is recreated over `order_id, charity_sacrifice_id, campaign_id, occasion_request_id, feed_listing_id, feed_buy_request_id`.
  - Chat (000200) and moderation (000300) each recreate the check with every column before their own.
- Prisma maps `point` as `Unsupported("geography(Point, 4326)")?`, which keeps `create()` usable. Distance, the `near` sort and the cursor queries use `$queryRaw` (the coverage geo helpers pattern). The PostGIS extension is already installed.
- Nothing is dropped or renamed. The `removed_*` and reason columns are here, so #150 (000300) only adds reports, `feed_banned` and moderation actions.

## 10. 1.0 impact

An unchanged 1.0 app, with `feed` off in production:

- **New endpoints:** never called. They answer `404 FEATURE_DISABLED`.
- **`GET /v1/public/settings/client`:** `features` gains `feed` (false), and 1.0 ignores unknown keys.
- **Users and profile:** `is_feed_seller` is not in any 1.0 response.
- **Media:** the new purposes are request values that only the new app sends.
- **Notifications:** the new kinds and routes go only to sellers and requesters, which takes the new app. Even so, a 1.0 app parses them (O-7, checked on tag `v1.0.0`): `NotificationResponseDto.type` is a plain string, `route` is an enum with `unknownDefaultOpenApi`, and the inbox and push taps open only `route == order` (`notifications_screen.dart`, `push_routing.dart`), so a feed row shows its text and opens nothing.
- **Admin:** the area `feed` appears only in the dashboard's staff-role editor.

## 11. Out of scope (goes in `docs/frontend/not-built-yet.md`)

- Pre-moderation of listings (D-1).
- A seller avatar (D-11).
- Payments, orders, delivery booking and commission (FTX #194).
- Saved searches, new-listing alerts, and featured listings.
- A radius or map-area filter. `near` sorts by distance only.

## 12. Acceptance tests (CI)

- e2e:
  - A non-approved user gets `FEED_SELLER_REQUIRED` on post, renew and respond; after approval, posting works.
  - `sort=nearest` returns listings with `distanceKm` ascending.
  - A listing past `expiresAt` leaves browse at once (D-7), and its public detail answers `404 FEED_LISTING_NOT_FOUND` with reason `expired`. The job then writes `expired` and sends one `feed_listing_expired`.
- e2e, flags: with `feed` off, every customer and public route answers `FEATURE_DISABLED` and the admin types stay open. With `chat` off, respond answers `FEATURE_DISABLED` with `feature = chat`.
- e2e, ownership:
  - Another seller's listing or request answers 404 on the `my` routes and every action.
  - A guest gets `401` on customer routes.
  - A deactivated customer gets `ACCOUNT_DISABLED`.
- e2e, idempotency:
  - A double apply gives one application.
  - A double post with the same key gives one listing, and the same key with another body gets `IDEMPOTENCY_KEY_REUSED`.
  - A double respond gives one conversation, `responsesCount` 1 and one push.
- e2e: every POST, PATCH and DELETE answer equals the next GET (owner view). `conversationsCount` is 1 after a buyer opens a chat on the listing and sends a message. The signed-in detail has `phone`, `isMine` and `canChat`; the public one has no `phone`.
- e2e: the expiring-soon push is sent once, and again after a renew.
- Unit: the §2 transitions and no-ops, `pricePerKgHalalas`, the cursor of each sort, the expiry boundaries (the Riyadh end of `neededBy`), and the settings cross-check.

## 13. Manager decisions (2026-12-25 review)

- Q-2 yes: the admin area `feed` (D-9).
- Q-3 yes: first name only on the public board (D-4).
- Q-5 yes: 4 units and an optional `unitWeightKg`, «بالة 20 كجم» (D-2).
- D-5 rounding: yes.
- D-10 changed: «N محادثات» is built through `ConversationCountReader`.
