# Feed moderation contract (#150 FED-API-2)

The API contract for keeping the feed marketplace clean:

- customer reports;
- feed bans;
- the admin moderation desk: seller applications, listings and buy requests, reports, and the audited chat transcript.

The dashboard (#151), mobile (#152, #156) and the test plan build against this file. Rules: `docs/delivery/v11-part4-playbook.md`. After this file merges, a change needs the manager's OK and an edit to this file in the API PR.

Related contracts:

- `docs/contracts/v11-part4/chat.md` (#155, PR #932) owns `UserBlock`; the block, unblock and blocks-list endpoints; and conversations and messages. This file reuses them and does not define them again.
- `docs/contracts/v11-part4/feed.md` (#149) owns:
  - feed types;
  - the customer side of seller applications (`GET /v1/customer/feed/me`);
  - listings (`active | paused | expired | removed | deleted`);
  - buy requests (`open | closed | expired | removed`);
  - the `removed_*` columns.

  This file adds the admin side and the ban.

Conventions, as in the rest of the API:

- Money is integer halalas. Listing prices are what the seller enters, with no VAT math (playbook §3).
- Timestamps are UTC ISO strings. Clients format them in Riyadh time (`2:00 م`, never ISO) and as relative times («منذ 5 دقائق») from the shared formatter.
- Errors are `{ code, message, details?, requestId }`, with the message in the caller's language. Validation errors are `400 VALIDATION_FAILED` with `details: [{ field, constraints }]`, one entry per bad field.
- Every action answers the full detail: the same body as the next `GET` for that audience.
- Lists are cursor pages: `{ items, nextCursor }`, `?cursor&limit` (default 20, max 50). `nextCursor` is null on the last page.
- Every admin endpoint can also answer `404 FEATURE_DISABLED` (§2) and `403 PERMISSION_DENIED`. The error lists below leave those two out.

## 1. The pieces

| Piece             | What it is                                                                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Report            | `#2041`: a signed-in customer's report of a listing, a buy request or a conversation, with one reason. It has its own status (§3).                                                            |
| Moderation action | One step an admin took: approve or reject a seller, remove or restore a post, warn, ban, unban, close or dismiss a report. Each one is a `feed_moderation_actions` row and an audit row (§7). |
| Feed ban          | `user.feedBanned`. A banned user keeps the app and can still browse and read their chats. They can't post, answer or send messages, and their listings and buy requests leave browse at once. |
| Block             | `UserBlock` from chat.md: one user hides another in chat. It is personal and is not a moderation action.                                                                                      |
| Transcript        | The messages of a reported conversation up to the moment of the report. An admin can read it only through a report, and every view writes an audit row.                                       |

## 2. Flags and permissions

- **Customer reports** (§5.1) are gated by `feed` for listings and buy requests, and by `chat` for a conversation (that entry point is in the chat screen). A flag that is off → `404 FEATURE_DISABLED` with `details.feature`.
- **Admin endpoints** (§5.2–§5.5) are gated by `feed`.
  - They need the staff area **`feed`**, which #149 adds to `ADMIN_PERMISSIONS`.
  - The playbook calls it `feed.moderate`. The code's areas are single words (`orders`, `settings`…), so the area is `feed`, and like every area it covers both viewing and acting.
  - A staff member without the area gets `403 PERMISSION_DENIED` with `details.permission: "feed"`.
- **The transcript** also needs `chat`: with `chat` off it answers `404 FEATURE_DISABLED` (`details.feature: "chat"`). The reports queue still lists conversation reports made before, so the admin can close them.
- **Clients hide every entry point while its flag is off:**
  - the report sheets: listing and request follow `feed`, conversation follows `chat`;
  - the dashboard nav items «إشراف الإعلانات» and «بلاغات المحادثات» (`feed`), with their counts and badges.
- **Customer visibility:** customers get only what they may see. A listing or buy request that isn't in browse for the caller, or a conversation the caller isn't in → `404 NOT_FOUND`.
- **Deactivated customers** get `403 ACCOUNT_DISABLED` everywhere, as today.

## 3. Statuses

### 3.1 Report status

| Status      | AR (tab and badge) | EN          | Meaning                                                         |
| ----------- | ------------------ | ----------- | --------------------------------------------------------------- |
| `open`      | جديد               | New         | Not handled yet                                                 |
| `in_review` | قيد المعالجة       | In progress | An admin removed the content or warned the user; not closed yet |
| `actioned`  | مغلق               | Closed      | Closed after an action                                          |
| `dismissed` | مغلق               | Closed      | Closed with no action                                           |

Dashboard tabs (131-46679):

| Tab          | Query                                                    |
| ------------ | -------------------------------------------------------- |
| جديدة        | `status=open`                                            |
| قيد المعالجة | `status=in_review`                                       |
| مغلقة        | `status=closed`, which covers `actioned` and `dismissed` |

### 3.2 Report transitions

| From                | Action           | To                                                | Who                         |
| ------------------- | ---------------- | ------------------------------------------------- | --------------------------- |
| —                   | report           | `open`                                            | A signed-in customer        |
| `open`, `in_review` | `remove_content` | `in_review`                                       | Admin                       |
| `open`, `in_review` | `warn`           | `in_review`                                       | Admin                       |
| `open`, `in_review` | `ban`            | `actioned`                                        | Admin                       |
| `open`              | `dismiss`        | `dismissed`                                       | Admin                       |
| `in_review`         | `close`          | `actioned`                                        | Admin                       |
| `open`, `in_review` | (cascade)        | `actioned`, with a `closed_by_cascade` action row | The system, after an action |

- `allowedActions` on the admin detail lists only the actions that are valid now. Any other action → `409 REPORT_ACTION_NOT_ALLOWED` with `details: { status, action }`.
- `remove_content` removes the listing or buy request:
  - for a listing or buy-request report, that is the target;
  - for a conversation report, it is the listing or request the chat is about (`context`), as «إزالة الإعلان» does in 131-48056.

  It is offered only while that post is not `removed` or `deleted`, and, on a conversation report, only when the post's owner is the reported user (a seller who reports a buyer in a chat about the seller's own listing gets no «إزالة الإعلان»). Chat messages are never removed. Conversations about a removed listing keep its title, but their card's `imageUrl` turns `null` (chat.md §3), because the photo may be why the listing was removed.

- `warn` is offered once per report. `ban` is not offered while the reported user is banned.
- **The fourth Figma button:**
  - while `open`, «تجاهل البلاغ» sends `dismiss`;
  - while `in_review`, the same button reads «إغلاق البلاغ» (Close report) and sends `close`.

  `allowedActions` tells the dashboard which one to show, so no report is ever left without a way out.

- **Cascade:**
  - A ban, from a report or from §5.5, closes every other `open` or `in_review` report whose `reportedUser` is that user.
  - A removal, from a report or from §5.3, closes every other `open` or `in_review` report about that post (the target, or the `context` of a conversation report) whose `reportedUser` is the post's owner. A report against someone else, such as a harassment report against a buyer in a chat about the post, stays open.

  Each closed report gets a `closed_by_cascade` action row pointing at the action that caused it. No notification goes out for a cascade.

- Concurrency: every report action is one conditional update on the status the admin saw. If two admins act at once, the second gets `409 REPORT_ACTION_NOT_ALLOWED`. A unique index on (`report_id`, `action`) where the action is `warn` stops a double warning.
- Closed reports (`actioned`, `dismissed`) are final. Unbanning (§5.5) and restoring (§5.3) don't reopen them.

### 3.3 Reasons (one enum for every target)

These come from the Figma sheets «الإبلاغ عن الإعلان» (131-44591) and «الإبلاغ عن المحادثة» (131-44053), which have the same four rows in the same order:

| Reason              | AR                  | EN                              |
| ------------------- | ------------------- | ------------------------------- |
| `offensive_content` | محتوى مخالف أو مسيء | Offensive or prohibited content |
| `fraud`             | احتيال أو سعر مضلل  | Fraud or misleading price       |
| `harassment`        | إزعاج أو تحرش       | Harassment or spam              |
| `other`             | سبب آخر             | Other reason                    |

`note` is optional for every reason: 0–500 characters, trimmed, and empty becomes null. This follows the manager's decision, even though neither sheet has a note field today. The dashboard shows it in the report detail when it isn't null.

### 3.4 Listing and buy-request states on the admin screen (131-44649)

Listings go live as soon as an approved seller posts them, and an admin removes them afterwards (playbook §3; feed.md has no review status). The Figma tabs and badges map like this:

| Figma                      | AR / EN                             | Query / state                                                                       |
| -------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------- |
| Tab «بانتظار المراجعة (n)» | بانتظار المراجعة / Needs review     | `reported=true` (the post has an open or in-review report); `n` = `counts.reported` |
| Tab «منشورة»               | منشورة / Published                  | `status=active,paused,expired`                                                      |
| Tab «مرفوضة ومحظورة»       | مرفوضة ومحظورة / Removed and banned | `status=removed` or `sellerBanned=true` (`group=removed_or_banned`)                 |
| Badge منشور                | منشور / Published                   | `status: active`                                                                    |
| Badge موقوف                | موقوف / Paused                      | `status: paused`                                                                    |
| Badge منتهي                | منتهي / Expired                     | `status: expired`                                                                   |
| Badge مُبلّغ عنه             | مُبلّغ عنه / Reported                 | `openReports > 0` (shown before the status badge)                                   |
| Badge مرفوض                | محذوف / Removed                     | `status: removed`                                                                   |
| Badge محظور                | محظور / Seller banned               | `seller.feedBanned: true`                                                           |
| Badge قيد المراجعة         | —                                   | Not used: there is no review before publishing. Listed in not-built-yet.            |

Buy requests use the same badges, with `open` = منشور, `closed` = مغلق / Closed, and `expired` and `removed` as above.

### 3.5 Decision reasons (what the user is told)

A seller rejection and a post removal each carry a reason code and an optional note (0–500 characters, trimmed, empty → null). The note is required with `other`. The app shows the label in the user's language, then the note when there is one.

Seller rejection (`rejectionReasonCode`):

| Code                   | AR                            | EN                                            |
| ---------------------- | ----------------------------- | --------------------------------------------- |
| `incomplete_info`      | البيانات ناقصة أو غير واضحة   | The details are missing or unclear            |
| `invalid_registration` | السجل التجاري غير صحيح        | The commercial registration isn't valid       |
| `not_feed_business`    | النشاط غير مناسب لسوق الأعلاف | The business doesn't fit the feed marketplace |
| `other`                | سبب آخر                       | Other reason                                  |

Post removal (`removedReasonCode`, listings and buy requests):

| Code                | AR                  | EN                          |
| ------------------- | ------------------- | --------------------------- |
| `prohibited_item`   | منتج غير مسموح      | Item not allowed            |
| `misleading`        | سعر أو وصف مضلل     | Misleading price or details |
| `offensive_content` | محتوى مخالف أو مسيء | Offensive content           |
| `fraud`             | احتيال              | Fraud                       |
| `duplicate`         | إعلان مكرر          | Duplicate post              |
| `other`             | سبب آخر             | Other reason                |

The columns are feed.md's (its `20261226000100`): `feed_seller_applications.rejection_reason_code` + `rejection_note`, and `removed_reason_code` + `removed_note` on listings and buy requests. The customer-side responses in feed.md (`/feed/me`, «إعلاناتي») show the same two fields.

## 4. Who is reported

`reportedUser` is worked out when the report is made and stored, so it doesn't change later:

- `listing`: the listing's seller.
- `buy_request`: the buy request's owner.
- `conversation`: the other participant (not the reporter).

## 5. Endpoints

**Names, phones and cities that can be null.** A person's `name` is null when they have no profile name. This applies to `applicant`, `owner`, the listing's `seller`, `reporter`, `reportedUser`, the transcript's participants, and `decidedBy` / `removedBy` / `bannedBy` / `by`. A `phone` is null when the account behind it is gone (deleted): `applicant.phone`, `owner.phone` and the listing detail's `seller.phone`. A listing's `seller.city` is null when the seller has no approved application left. The ban state (§5.5) is the exception: its `phone` is never null, because a deleted account has no ban state (`404 NOT_FOUND`). The examples below show the usual non-null values.

### 5.1 Customer

**`POST /v1/customer/reports`** (`feed`, or `chat` for a conversation) → 201, or 200 when it already exists.

```json
{
  "targetType": "conversation",
  "targetId": "5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
  "reason": "fraud",
  "note": null
}
```

- `targetType`: `listing` | `buy_request` | `conversation`.
- **One open report per reporter and target.** A second `POST` while the first is `open` or `in_review` returns that report again with 200, so a double-tap is safe.
  - The partial unique index decides. A conflict from two parallel `POST`s is caught, and the existing report is returned with 200.
  - After the first report is closed, a new `POST` makes a new report.
- A banned reporter can still report.
- Errors:
  - `404 FEATURE_DISABLED`;
  - `404 NOT_FOUND`: the target isn't visible to the caller, or the caller isn't in the conversation;
  - `409 REPORT_OWN_CONTENT`: your own listing or request;
  - `400 VALIDATION_FAILED`;
  - `403 ACCOUNT_DISABLED`.

The answer is the reporter's view. There is no customer list or detail of reports.

```json
{
  "id": "c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f",
  "number": 2041,
  "targetType": "conversation",
  "targetId": "5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
  "reason": "fraud",
  "status": "open",
  "createdAt": "2026-12-27T06:18:00.000Z"
}
```

The app then shows the «تم الإرسال» state (131-44435). It doesn't show `status` anywhere.

**Block and unblock:** `POST /v1/customer/users/:id/block`, `POST /v1/customer/users/:id/unblock` and `GET /v1/customer/blocks` are defined in chat.md. «حظر المستخدم» in the chat menu (131-43965) is that block. It is neither a report nor a feed ban.

**The ban state in the app:** `GET /v1/customer/feed/me` keeps feed.md's §4.3 shape (`sellerStatus`, `application`, `listingCounts`, `maxActiveListings`), and #150 adds `"feedBanned": true | false` at its top level. While `feedBanned` is true, `sellerStatus` reads `banned`, which wins over every other value. The app uses it to show «طلب التسجيل كبائع · محظور» (131-51961) and to hide the post and respond buttons. Feed and chat writes answer `403 FEED_BANNED` (§5.5).

### 5.2 Admin: seller applications

Figma has no frame for this screen. JAZ-DSH builds it from the existing dashboard list and detail patterns (manager decision).

**`GET /v1/admin/feed/seller-applications?status&q&cursor&limit`** → 200.

- `status`: `pending` | `approved` | `rejected`.
- Without `status`, `pending` comes first (oldest first), then the rest newest first. The cursor carries the position.
- `q` (1–100 characters) matches the applicant name, the mobile number or the business name.
- An item carries feed.md's §3.8 application fields under the same names (`businessName`, `crNumber`, `city` as free text, `types`, `notes`, `status`, `rejectionReasonCode`, `rejectionNote`, `createdAt`, `decidedAt`). On top of them come `applicant`, `decidedBy`, `document` and `allowedActions`. `documentMediaId` is replaced by `document`.
- `document` is the CR document as a short-lived signed URL from the private bucket (feed.md §5, `feed.seller-document`), or null when the applicant uploaded none. A new one is signed on every read.
- A list item is the same object as the detail.

```json
{
  "items": [
    {
      "id": "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51",
      "status": "pending",
      "applicant": {
        "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
        "name": "سلطان القحطاني",
        "phone": "+966500000001",
        "isFeedSeller": false,
        "feedBanned": false
      },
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
      "notes": null,
      "document": {
        "url": "https://storage.jazla-sa.com/feed/seller-document/4b5c6d7e.jpg?X-Amz-Expires=300&X-Amz-Signature=…",
        "expiresAt": "2026-12-26T09:05:00.000Z",
        "contentType": "image/jpeg"
      },
      "createdAt": "2026-12-26T08:00:00.000Z",
      "decidedAt": null,
      "decidedBy": null,
      "rejectionReasonCode": null,
      "rejectionNote": null,
      "allowedActions": ["approve", "reject"]
    }
  ],
  "nextCursor": null
}
```

**`GET /v1/admin/feed/seller-applications/counts`** → 200, `{ "pending": 3, "approved": 12, "rejected": 4 }`: per status, whatever the filters, for the status tabs and the «طلبات البائعين» nav badge.

**`GET /v1/admin/feed/seller-applications/:id`** → 200, the object above. Errors: `404 NOT_FOUND`.

**`POST /v1/admin/feed/seller-applications/:id/approve`** → 200, the detail. No request body. In one transaction it sets the application to `approved` and `user.isFeedSeller = true`. Notification `feed_seller_approved`.

**`POST /v1/admin/feed/seller-applications/:id/reject`** → 200, the detail. The body is `{ "reasonCode": "incomplete_info", "note": "صورة السجل غير واضحة" }` (§3.5). Notification `feed_seller_rejected`.

After reject, the detail reads:

```json
{
  "id": "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51",
  "status": "rejected",
  "applicant": {
    "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
    "name": "سلطان القحطاني",
    "phone": "+966500000001",
    "isFeedSeller": false,
    "feedBanned": false
  },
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
  "notes": null,
  "document": null,
  "createdAt": "2026-12-26T08:00:00.000Z",
  "decidedAt": "2026-12-26T11:00:00.000Z",
  "decidedBy": {
    "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b",
    "name": "عبدالرحمن"
  },
  "rejectionReasonCode": "incomplete_info",
  "rejectionNote": "صورة السجل غير واضحة",
  "allowedActions": []
}
```

- Errors for both:
  - `404 NOT_FOUND`;
  - `409 SELLER_APPLICATION_NOT_PENDING` (`details.status`), including a repeated approve;
  - `400 VALIDATION_FAILED` on reject.
- Approving a banned applicant is allowed. They stay banned, and can't post until they are unbanned.

### 5.3 Admin: listings and buy requests («إشراف الإعلانات», 131-44649)

**`GET /v1/admin/feed/listings?status&group&typeId&city&q&from&to&reported&sellerBanned&cursor&limit`** → 200, newest first.

- **`status`:** one or more of `active,paused,expired,removed`, comma-separated. `deleted` listings are never listed.
- **`group=removed_or_banned`:** `removed`, or a banned seller (the third tab).
- **`reported=true`:** the listing has an `open` or `in_review` report.
- **`sellerBanned=true`:** the seller is banned.
- **`city`:** an exact free-text city, as in feed.md's browse.
- **`q`** (1–100 characters) matches the title or the seller name.
- **`from`/`to`** (Riyadh days) filter on `createdAt`.
- An item is feed.md's §3.2 `FeedListing` without `location` and `distanceKm`. Its `seller` gains `feedBanned`, and the item gains `openReports`, `removedAt`, `removedReasonCode` and `removedNote`.

```json
{
  "items": [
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
        "sellerSince": "2026-03-14T10:12:00.000Z",
        "feedBanned": false
      },
      "openReports": 1,
      "removedAt": null,
      "removedReasonCode": null,
      "removedNote": null,
      "createdAt": "2026-12-25T09:00:00.000Z",
      "updatedAt": "2026-12-25T09:00:00.000Z"
    }
  ],
  "nextCursor": null
}
```

**`GET /v1/admin/feed/listings/counts`** → 200, counted whatever the filters, so the tab counts are fixed:

```json
{
  "reported": 14,
  "published": 120,
  "removedOrBanned": 9,
  "active": 101,
  "paused": 7,
  "expired": 12,
  "removed": 6
}
```

**`GET /v1/admin/feed/listings/:id`** → 200: the list item, plus `seller.phone`, `removedBy`, `reports` and `allowedActions`. After a removal it reads:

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
  "images": [
    {
      "mediaId": "9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51",
      "url": "https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp"
    }
  ],
  "deliveryAvailable": true,
  "deliveryNotes": "داخل الخرج والرياض",
  "status": "removed",
  "expiresAt": "2027-01-24T09:00:00.000Z",
  "seller": {
    "id": "3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01",
    "name": "مؤسسة الواحة للأعلاف",
    "city": "الخرج",
    "sellerSince": "2026-03-14T10:12:00.000Z",
    "feedBanned": false,
    "phone": "+966501234567"
  },
  "openReports": 0,
  "removedAt": "2026-12-27T07:00:00.000Z",
  "removedReasonCode": "misleading",
  "removedNote": "السعر لا يطابق الوصف",
  "removedBy": {
    "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b",
    "name": "عبدالرحمن"
  },
  "reports": [
    {
      "id": "c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f",
      "number": 2041,
      "targetType": "listing",
      "reason": "fraud",
      "status": "actioned",
      "createdAt": "2026-12-27T06:18:00.000Z"
    }
  ],
  "allowedActions": ["restore"],
  "createdAt": "2026-12-25T09:00:00.000Z",
  "updatedAt": "2026-12-27T07:00:00.000Z"
}
```

- `reports` holds the newest 20 reports on the listing, including conversation reports whose `context` is this listing.

**`POST /v1/admin/feed/listings/:id/remove`** → 200, the detail. The body is `{ "reasonCode": "misleading", "note": "السعر لا يطابق الوصف" }` (§3.5). The listing leaves browse at once, the cascade runs (§3.2), and the notification `feed_listing_removed` goes out.

**`POST /v1/admin/feed/listings/:id/restore`** → 200, the detail. No request body.

- The listing goes back to `active` if its `expiresAt` is still ahead; otherwise it goes to `expired`, which the seller can renew (feed.md's rule).
- A listing paused before the removal also comes back as `active`, and the seller can pause it again.
- The `removed_*` columns are cleared. The closed reports stay closed.
- Notification: `feed_listing_restored`.

- Errors for both:
  - `404 NOT_FOUND`, which includes `deleted`;
  - `409 LISTING_ACTION_NOT_ALLOWED` (`details: { status, action }`): remove when already `removed`, or restore when not `removed`;
  - `400 VALIDATION_FAILED`.

**Buy requests:**

Figma has no frame for these screens. JAZ-DSH builds a list and a detail from the existing dashboard patterns (manager decision).

- **Endpoints:**
  - `GET /v1/admin/feed/buy-requests?status&typeId&city&q&from&to&reported&ownerBanned&cursor&limit`;
  - `GET /v1/admin/feed/buy-requests/counts`;
  - `GET /v1/admin/feed/buy-requests/:id`;
  - `POST /v1/admin/feed/buy-requests/:id/remove`;
  - `POST /v1/admin/feed/buy-requests/:id/restore`.
- **Rules:** the same as for listings. A restored request goes back to `open` if `expiresAt` is still ahead, else to `expired`.
- **The list** is newest first.
  - `status`: one or more of `open,closed,expired,removed`, comma-separated.
  - `reported=true`: the request has an `open` or `in_review` report.
  - `ownerBanned=true`: the owner is banned.
  - `q` (1–100 characters) matches the notes or the owner's name.
  - `from`/`to` (Riyadh days) filter on `createdAt`.
- **An item** is feed.md's §3.5 `FeedBuyRequest` without `location` and `distanceKm`. `requester` is replaced by `owner` (`id`, full `name`, `phone`, `feedBanned`), and the item gains `openReports`, `removedAt`, `removedReasonCode` and `removedNote`. The dashboard builds the title as the app does: «مطلوب {quantity} {unit} {type}».

```json
{
  "items": [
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
      "neededBy": null,
      "notes": "برسيم حجازي نظيف، الاستلام من المزرعة",
      "status": "open",
      "expiresAt": "2027-01-08T07:00:00.000Z",
      "responsesCount": 3,
      "owner": {
        "id": "4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b",
        "name": "منصور الحربي",
        "phone": "+966500000002",
        "feedBanned": false
      },
      "openReports": 0,
      "removedAt": null,
      "removedReasonCode": null,
      "removedNote": null,
      "createdAt": "2026-12-25T07:00:00.000Z"
    }
  ],
  "nextCursor": null
}
```

- **Counts**, whatever the filters:

```json
{ "reported": 1, "open": 34, "closed": 10, "expired": 6, "removed": 2 }
```

- **The detail** is the list item, plus `removedBy`, `reports` (the newest 20, as on a listing) and `allowedActions`:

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
  "neededBy": null,
  "notes": "برسيم حجازي نظيف، الاستلام من المزرعة",
  "status": "open",
  "expiresAt": "2027-01-08T07:00:00.000Z",
  "responsesCount": 3,
  "owner": {
    "id": "4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b",
    "name": "منصور الحربي",
    "phone": "+966500000002",
    "feedBanned": false
  },
  "openReports": 0,
  "removedAt": null,
  "removedReasonCode": null,
  "removedNote": null,
  "removedBy": null,
  "reports": [],
  "allowedActions": ["remove"],
  "createdAt": "2026-12-25T07:00:00.000Z"
}
```

### 5.4 Admin: reports («بلاغات المحادثات», 131-46679; «تفاصيل البلاغ», 131-48056)

**`GET /v1/admin/feed/reports?status&targetType&reason&city&q&from&to&cursor&limit`** → 200, newest first.

- **`status`:** `open` | `in_review` | `closed`.
- **`targetType`:** «بلاغات المحادثات» sends `conversation`. Listing and request reports show on the listings screen (`reported=true`) and open the same report detail.
- **`q`** (1–100 characters) matches the report number (`2041` or `#2041`) or the reporter's or reported user's name.
- **`city`:** the free-text city of the post the report is about.
- **`from`/`to`:** Riyadh days on `createdAt`.

```json
{
  "items": [
    {
      "id": "c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f",
      "number": 2041,
      "status": "open",
      "targetType": "conversation",
      "reason": "fraud",
      "reporter": {
        "id": "4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b",
        "name": "سلطان القحطاني"
      },
      "reportedUser": {
        "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
        "name": "مؤسسة السهل للأعلاف",
        "feedBanned": false
      },
      "context": {
        "type": "feed_listing",
        "id": "9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b",
        "title": "علف ماشية حلّاب"
      },
      "createdAt": "2026-11-11T06:18:00.000Z"
    }
  ],
  "nextCursor": null
}
```

- `context` is the post the report is about, `feed_listing` | `feed_buy_request`:
  - for a listing or buy-request report, the post itself;
  - for a conversation report, the post the chat is about (chat.md).

  `title` is a snapshot taken when the report was made: a listing's `title`, or for a buy request the Arabic card title «مطلوب {quantity} {unit} {type}» (feed.md §3.5).

- The «المحادثة» column («A مع B») is `reporter.name` with `reportedUser.name`.

**`GET /v1/admin/feed/reports/counts`** → 200, counted whatever the filters, per `targetType`:

```json
{
  "conversation": { "open": 6, "in_review": 1, "closed": 40 },
  "listing": { "open": 3, "in_review": 0, "closed": 12 },
  "buy_request": { "open": 0, "in_review": 0, "closed": 1 }
}
```

**`GET /v1/admin/feed/reports/:id`** → 200, the detail. Errors: `404 NOT_FOUND`.

```json
{
  "id": "c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f",
  "number": 2041,
  "status": "in_review",
  "targetType": "conversation",
  "targetId": "5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
  "reason": "fraud",
  "note": null,
  "reporter": {
    "id": "4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b",
    "name": "سلطان القحطاني"
  },
  "reportedUser": {
    "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
    "name": "مؤسسة السهل للأعلاف",
    "feedBanned": false
  },
  "context": {
    "type": "feed_listing",
    "id": "9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b",
    "title": "علف ماشية حلّاب",
    "status": "active"
  },
  "previousReports": 2,
  "actions": [
    {
      "action": "warn",
      "note": null,
      "at": "2026-11-11T07:00:00.000Z",
      "by": {
        "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b",
        "name": "عبدالرحمن"
      }
    }
  ],
  "allowedActions": ["remove_content", "ban", "close"],
  "createdAt": "2026-11-11T06:18:00.000Z",
  "closedAt": null
}
```

- **`previousReports`** («بلاغات سابقة») counts the reports against the same `reportedUser` made before this one, whatever their status.
- **`context.status`** is the post's status now, so the dashboard shows «الإعلان محذوف» after a removal. It is null when the post is gone (no row).
- **`actions`** are listed oldest first:
  - `action` is `remove_content` | `warn` | `ban` | `close` | `dismiss` | `closed_by_cascade`;
  - `by` is null for `closed_by_cascade`;
  - the note of `closed_by_cascade` is the action that caused it (`ban #2050`, `remove #2041`; plain `ban` or `remove` when it came from §5.3 or §5.5).

**`POST /v1/admin/feed/reports/:id/actions`** → 200, the detail.

```json
{ "action": "remove_content", "reasonCode": "fraud", "note": null }
```

- **`action`:** `remove_content` | `warn` | `ban` | `close` | `dismiss` (§3.2).
- **`note`:**
  - `reasonCode` (§3.5 removal codes) is required for `remove_content` and not allowed with the other actions;
  - `note` is required (1–500 characters) for `ban`, where it becomes the ban reason the user is told, and for `remove_content` with `other`;
  - optional (0–500 characters) for the other actions.
- **What each action does:**
  - `remove_content` does the §5.3 removal of the context post.
  - `warn` sends `feed_warning` to the reported user.
  - `ban` does the §5.5 ban, with this report as its `reportId`.
- **Errors:**
  - `404 NOT_FOUND`;
  - `409 REPORT_ACTION_NOT_ALLOWED`;
  - `409 LISTING_ACTION_NOT_ALLOWED`: the post was removed elsewhere since the GET;
  - `400 VALIDATION_FAILED`.

**`GET /v1/admin/feed/reports/:id/transcript?cursor&limit`** (`feed` and `chat`) → 200, oldest first.

- **Scope:** only for `targetType: conversation`; any other target → `404 NOT_FOUND`.
- **Which messages:** only those sent up to the report's `createdAt`. Messages sent after the report are not readable.

```json
{
  "conversationId": "5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
  "participants": [
    { "id": "4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b", "name": "سلطان القحطاني" },
    {
      "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
      "name": "مؤسسة السهل للأعلاف"
    }
  ],
  "items": [
    {
      "id": "8a9b0c1d-2e3f-4a5b-9c6d-7e8f9a0b1c2d",
      "senderId": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
      "type": "text",
      "body": "السعر 148.00 ﷼ للكيس، حوّل عربونًا 500.00 ﷼ على الحساب قبل الشحن.",
      "image": null,
      "readAt": "2026-11-11T06:03:00.000Z",
      "createdAt": "2026-11-11T06:02:00.000Z"
    },
    {
      "id": "9b0c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e",
      "senderId": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
      "type": "image",
      "body": "التحويل أولًا ثم نرسل الصورة.",
      "image": {
        "url": "https://storage.jazla-sa.com/chat/c1/m2.jpg?X-Amz-Expires=300&X-Amz-Signature=…",
        "expiresAt": "2026-12-27T06:23:00.000Z",
        "contentType": "image/jpeg"
      },
      "readAt": null,
      "createdAt": "2026-11-11T06:06:00.000Z"
    }
  ],
  "nextCursor": null
}
```

- Each item is chat.md's message shape (§9 there): `{ id, senderId, type, body, image { url, expiresAt, contentType } | null, readAt, createdAt }`. `image.url` is a private-bucket signed URL with chat.md's lifetime. Chat's `ReadConversationTranscriptUseCase.execute({ conversationId, cursor, limit, until })` reads the messages (`until` = the report's `createdAt`). Moderation checks the report and writes the audit row first.
- **Every call writes an audit row**, including every later page: `feed.conversation.transcript_viewed`, entity `conversation`, metadata `{ reportId, reportNumber, cursor }`. The dashboard shows «الرسائل ظاهرة لك لأن المحادثة مُبلّغ عنها، ويُسجل هذا الاطلاع».
- A conversation's transcript can be read only through one of its reports, whatever that report's status. There is no other admin path to chat messages.
- Errors: `404 NOT_FOUND`, `404 FEATURE_DISABLED` (`chat`).

### 5.5 Admin: feed bans

**`GET /v1/admin/feed/users/:id/ban`** → 200, a user's ban state, the same body the ban and unban actions return:

```json
{
  "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
  "name": "مؤسسة السهل للأعلاف",
  "phone": "+966500000001",
  "isFeedSeller": true,
  "feedBanned": true,
  "feedBannedAt": "2026-11-11T07:10:00.000Z",
  "feedBanReason": "احتيال متكرر",
  "bannedBy": {
    "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b",
    "name": "عبدالرحمن"
  },
  "reportId": "c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f"
}
```

When the user isn't banned, `feedBanned` is false and `feedBannedAt`, `feedBanReason`, `bannedBy` and `reportId` are null.

**`GET /v1/admin/feed/banned-users?q&cursor&limit`** → 200, newest ban first. Figma has no frame for this screen. JAZ-DSH builds it from the existing dashboard list pattern, with an «رفع الإيقاف» (Unban) action per row (manager decision). `q` (1–100 characters) matches the name or the mobile number. Each item is the ban state above:

```json
{
  "items": [
    {
      "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091",
      "name": "مؤسسة السهل للأعلاف",
      "phone": "+966500000001",
      "isFeedSeller": true,
      "feedBanned": true,
      "feedBannedAt": "2026-11-11T07:10:00.000Z",
      "feedBanReason": "احتيال متكرر",
      "bannedBy": {
        "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b",
        "name": "عبدالرحمن"
      },
      "reportId": "c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f"
    }
  ],
  "nextCursor": null
}
```

**`POST /v1/admin/feed/users/:id/ban`** → 200, the ban state. The body is `{ "reason": "احتيال متكرر" }`, 1–500 characters. This is a ban without a report, so `reportId` is null. Notification `feed_banned`.

**`POST /v1/admin/feed/users/:id/unban`** → 200, the ban state, now not banned. No request body. Notification `feed_unbanned`.

- **After an unban:** the user's posts come back to browse if they are still `active` (listings) or `open` (requests). Posts that were removed one by one stay removed.
- **Errors:**
  - `404 NOT_FOUND`: an unknown user, or a user who isn't a customer;
  - `409 FEED_BAN_UNCHANGED` (`details.feedBanned`): banning a banned user, or unbanning a user who isn't banned;
  - `400 VALIDATION_FAILED`.

**What a ban does**, in one transaction and at once:

- **The user row:** `feed_banned = true`, plus `feed_banned_at`, `feed_ban_reason`, `feed_banned_by` and `feed_ban_report_id`.
- **The cascade** (§3.2).
- **Browse:** browse, search, "near me" and the buy-request board skip every listing and buy request of a banned user. This is a read-time join filter in feed.md's repository, so an unban restores the posts without touching their status.
- **Writes:** a banned user gets `403 FEED_BANNED` on every write that puts content in front of others:
  - applying as a seller;
  - creating, editing, renewing and resuming a listing;
  - creating and editing a buy request;
  - responding to a buy request;
  - opening a conversation;
  - sending a message.

  Writes that only hide their own content stay allowed: pausing or deleting a listing, closing a buy request, and marking messages read.

  The check sits in feed.md's `FeedEligibility.assertSeller` / `assertMember` and in chat.md's `assertCanChat`, and it runs before `FEED_SELLER_REQUIRED`.

- **Reads:** every `GET` answers 200 as for anyone else: browse, `/me`, their own listings and buy requests, their conversations and messages. `FEED_BANNED` is never returned on a `GET`.
- **The other side:** conversations with a banned user stay readable for the other participant, and that participant can still send to them. Only the banned user can't send.

## 6. Error codes (new)

Each code goes in `src/common/errors/` (`error-code.enum.ts`, `error-messages.constants.ts`, `error-statuses.constants.ts`) and in `docs/frontend/errors.md`.

| Code                             | HTTP | When                                                     | AR                                | EN                                              |
| -------------------------------- | ---- | -------------------------------------------------------- | --------------------------------- | ----------------------------------------------- |
| `FEED_BANNED`                    | 403  | A banned user writes to the feed or chat (§5.5)          | تم إيقافك من سوق الأعلاف          | You've been suspended from the feed marketplace |
| `REPORT_OWN_CONTENT`             | 409  | Reporting your own listing or request                    | ما تقدر تبلّغ عن إعلانك            | You can't report your own post                  |
| `REPORT_ACTION_NOT_ALLOWED`      | 409  | An action not in `allowedActions`                        | هذا الإجراء غير متاح لهذا البلاغ  | This action isn't available for this report     |
| `SELLER_APPLICATION_NOT_PENDING` | 409  | Approve or reject after a decision                       | تمت مراجعة الطلب مسبقًا            | This application was already decided            |
| `LISTING_ACTION_NOT_ALLOWED`     | 409  | Remove a removed post, or restore one that isn't removed | هذا الإجراء غير متاح لهذا الإعلان | This action isn't available for this post       |
| `FEED_BAN_UNCHANGED`             | 409  | Ban a banned user, or unban one who isn't banned         | حالة الإيقاف لم تتغير             | The suspension is already in that state         |

`USER_BLOCKED` (403) belongs to chat.md, and `FEED_SELLER_REQUIRED` (403) to feed.md.

## 7. Audit

Every admin action writes one `AuditLogWriter` row, with the staff member as actor:

| Action                                          | Entity                    | Entity id       | Label          | Metadata                             |
| ----------------------------------------------- | ------------------------- | --------------- | -------------- | ------------------------------------ |
| `feed.seller_application.approved`              | `feed_seller_application` | application id  | applicant name | `{ userId }`                         |
| `feed.seller_application.rejected`              | `feed_seller_application` | application id  | applicant name | `{ userId, reason }`                 |
| `feed.listing.removed` / `.restored`            | `feed_listing`            | listing id      | title          | `{ reason?, reportId?, from, to }`   |
| `feed.buy_request.removed` / `.restored`        | `feed_buy_request`        | request id      | title          | `{ reason?, reportId?, from, to }`   |
| `feed.report.warned` / `.closed` / `.dismissed` | `feed_report`             | report id       | `#2041`        | `{ note? }`                          |
| `feed.user.banned` / `.unbanned`                | `user`                    | user id         | user name      | `{ reason?, reportId? }`             |
| `feed.conversation.transcript_viewed`           | `conversation`            | conversation id | `#2041`        | `{ reportId, reportNumber, cursor }` |

- A report's `remove_content` writes `feed.listing.removed` (or `.buy_request.`) with `reportId`.
- A report's `ban` writes `feed.user.banned` with `reportId`.
- Cascades write no audit row of their own. Their action rows point at the audited action.
- Every row has the admin's `ip` (#992). `GET /v1/admin/audit-log/{id}` shows a snapshot (`before`/`after`, labelled, values as text; `reportNumber` is `#2041`, never the report id):
  - report warn/close/dismiss: before `{ status }`, after `{ status, note }`;
  - remove: before `{ status }`, after `{ status, reason, note, reportNumber? }`; restore: before `{ status }`, after `{ status }`;
  - approve: before `{ status: pending }`, after `{ status: approved }`; reject: after `{ status: rejected, reason, note }`;
  - ban: after `{ reason, reportNumber? }`; unban: before `{ reason }` (the lifted ban's), after `{ reason: null }`;
  - transcript view: after `{ reportNumber }`.
  - Rows written before #992 have no snapshot and `ip` null.

## 8. Migration `20261226000300_feed_moderation` (#150)

It goes on top of `20261226000100` (feed) and `20261226000200` (chat).

- **`users`:**
  - `feed_banned boolean not null default false`;
  - `feed_banned_at timestamptz null`, `feed_ban_reason text null`;
  - `feed_banned_by uuid null` (FK → users);
  - `feed_ban_report_id uuid null` (FK → feed_reports).
- **`feed_reports`:**
  - **Columns:**
    - `id`;
    - `number`: from its own sequence starting at 2001, unique;
    - `reporter_id` (FK → users);
    - `target_type`: enum `feed_report_target` (`listing`, `buy_request`, `conversation`);
    - `target_id uuid`;
    - `reported_user_id` (FK → users);
    - `reason`: enum `feed_report_reason`;
    - `note text null`;
    - `status`: enum `feed_report_status` (`open`, `in_review`, `actioned`, `dismissed`);
    - `context_type`, `context_id` and `context_title`: the snapshot;
    - `closed_at null`, `created_at`, `updated_at`.
  - **Checks:** `note` is at most 500 characters; `closed_at` is set exactly when the report is closed.
  - **Unique:** a partial unique index on (`reporter_id`, `target_type`, `target_id`) where the status is `open` or `in_review`.
  - **Indexes:**
    - (`status`, `created_at desc`, `id desc`);
    - (`target_type`, `status`, `created_at desc`);
    - (`reported_user_id`, `created_at`);
    - (`target_type`, `target_id`);
    - (`context_type`, `context_id`).
- **`feed_moderation_actions`:**
  - **Columns:**
    - `id`;
    - `action`: enum `feed_moderation_action` (`seller_approved`, `seller_rejected`, `post_removed`, `post_restored`, `report_warned`, `report_closed`, `report_dismissed`, `user_banned`, `user_unbanned`, `closed_by_cascade`);
    - `report_id null` (FK);
    - `subject_type` and `subject_id`: the application, listing, buy request or user;
    - `caused_by_id null` (FK → self, for cascades);
    - `actor_id null` (null only for cascades);
    - `note null`;
    - `created_at`.
  - **Unique:** on (`report_id`) where `action = 'report_warned'`.
  - Report `actions` in §5.4 are this table's rows for the report.
- **`notifications`:**
  - add `feed_seller_application_id uuid null` (FK) and `feed_user_id uuid null` (FK → users);
  - re-create `notifications_one_target_check` as `num_nonnulls(…)` = 1 over every target column, including feed.md's `feed_listing_id` and `feed_buy_request_id`, the way the occasions migration did.
- Listing and buy-request removal (`removed_at`, `removed_reason_code`, `removed_note`, `removed_by` and the `removed` status) and the seller rejection columns are in feed.md's `20261226000100`. This migration doesn't touch those tables.

The migration adds tables and nullable or defaulted columns. The only constraint change widens `notifications_one_target_check`, which every existing row still passes. Nothing is dropped, and no existing row changes meaning.

## 9. Notifications

These go out as push + inbox through the notifications module. SMS stays `log` and is not sent for these kinds. Each one is written to the outbox with a key, so a retry sends nothing twice.

| Kind                    | When                 | To            | Title AR / EN                        | Body AR                                                           | Body EN                                                                                          | Opens                                |
| ----------------------- | -------------------- | ------------- | ------------------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------ |
| `feed_seller_approved`  | Application approved | Applicant     | تم قبولك كبائع / You're a seller now | تمت الموافقة على طلبك كبائع، تقدر تنشر إعلاناتك الآن              | Your seller application is approved. You can post listings now                                   | `feed_seller`                        |
| `feed_seller_rejected`  | Application rejected | Applicant     | طلب البائع / Seller application      | تعذّر قبول طلبك كبائع، افتح الطلب لمعرفة السبب                     | We couldn't approve your seller application. Open it to see why                                  | `feed_seller`                        |
| `feed_listing_removed`  | A post removed       | Owner         | تم حذف إعلان / Post removed          | تم حذف إعلانك «{title}»، افتحه لمعرفة السبب                       | Your post "{title}" was removed. Open it to see why                                              | `feed_listing` or `feed_buy_request` |
| `feed_listing_restored` | A post restored      | Owner         | رجع إعلانك / Post restored           | رجع إعلانك «{title}» للظهور                                       | Your post "{title}" is visible again                                                             | `feed_listing` or `feed_buy_request` |
| `feed_warning`          | Report action `warn` | Reported user | تنبيه / Warning                      | وصلنا بلاغ عن نشاطك في سوق الأعلاف، نرجو الالتزام بشروط الاستخدام | We received a report about your activity in the feed marketplace. Please follow the terms of use | `feed`                               |
| `feed_banned`           | Ban                  | The user      | تم إيقافك / Suspended                | تم إيقافك من سوق الأعلاف: {reason}                                | You've been suspended from the feed marketplace: {reason}                                        | `feed`                               |
| `feed_unbanned`         | Unban                | The user      | تم رفع الإيقاف / Suspension lifted   | تم رفع الإيقاف، تقدر تستخدم سوق الأعلاف من جديد                   | Your suspension was lifted. You can use the feed marketplace again                               | `feed`                               |

- **Keys:** `feed-moderation:<feed_moderation_actions.id>`, one row per action, so every key is stored and stable.
- **Routes:**
  - feed.md owns `feed_listing` (id = listing) and `feed_buy_request` (id = buy request), with their columns.
  - This file adds `feed_seller` (id = the application id, column `feed_seller_application_id`).
  - It also adds `feed` (id = the recipient's own user id, column `feed_user_id`, so the id is never empty). The app opens the feed home.
- **Template values:** the new one is `title`; `reason` already exists.
- **No notification:**
  - the reporter is not told the outcome (Figma has no state for it);
  - cascades notify no one.
- With `feed` off nothing here can happen, because every trigger is a gated admin action.

## 10. Settings, jobs, media

- **Settings:** none. A ban lasts until an admin unbans, and reports never close by themselves.
- **Jobs:** none.
- **Media:** no uploads. Transcript images are chat.md's private-bucket files, served as signed URLs with chat.md's lifetime.

## 11. 1.0 impact

An unchanged 1.0 app, with the flags off:

- **New endpoints:** never called. They answer `404 FEATURE_DISABLED`.
- **Users:** the new columns are in no 1.0 response.
- **Notifications:** the new kinds and routes go only to users who used the feed, which needs the new app. No 1.0 field gets a new enum value.
- **Feed and chat writes:** the `FEED_BANNED` check runs only on endpoints 1.0 never calls.

## 12. Out of scope

These go to `docs/frontend/not-built-yet.md` (DSH/MOB):

- the «قيد المراجعة» listing badge (review before publishing; listings go live at once)
- reporting a single chat message, and the «الرسالة المُبلّغ عنها» mark in the transcript: the app reports a whole conversation from the chat menu
- reporting a user directly (a user is reported through their listing, request or conversation)
- a timed ban (a ban lasts until an unban)
- telling the reporter the outcome
- deleting chat messages (`remove_content` never touches chat)

## 13. Notes for the test plan

- A double-tap on «إرسال البلاغ», or two parallel `POST`s, makes one report: one 201 and one 200.
- Ban: the banned user's posts vanish at once from another user's browse, and every other open report on that user closes as `actioned`. After an unban they are back, except a post removed one by one.
- Every transcript page adds one audit row. A message sent after the report is not in the transcript. A listing report has no transcript (404).
- `FEED_BANNED` comes back on every write in §5.5, for a banned seller and a banned buyer. Reads still work.
- No report can be stuck: every `open` or `in_review` report has `dismiss` or `close` in `allowedActions`.
- Flag off: every §5 endpoint answers `FEATURE_DISABLED`. The conversation report and the transcript follow `chat`.
