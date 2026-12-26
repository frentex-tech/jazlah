# Feed marketplace and chat test plan (Part 4)

The journeys for v1.1 Part 4 are the feed (animal fodder) marketplace, epic #147 (#149 FED-API-1, #150 FED-API-2, #151 FED-DSH-1, #152 FED-MOB-1), and in-app 1:1 chat, epic #154 (#155 CHT-API-1, #156 CHT-MOB-1). Each row gives the expected HTTP status and the resulting entity status after the step. Each API row will be one automated test in `services/api/test/journeys/`, named by its id. Rows in the UI sections are checks on staging. The working rules and the Definition of Done are in the Part 4 playbook (`docs/delivery/v11-part4-playbook.md`, §3 decisions, §5 DoD).

**Status:** this plan is filled from the three merged contracts: `docs/contracts/v11-part4/feed.md` (#934), `moderation.md` (#931) and `chat.md` (#932). Paths, codes, fields, settings, jobs and texts below are the contracts' values. The manager decided the open questions and the contract conflicts on 2026-12-25 (end section); the rows expect those decisions. No cell is open.

## How to read this plan

- **Source of truth.** Playbook §3 ("Decisions already made") and §5 (DoD) are binding. The issue bodies give the scope and the acceptance criteria (AC). The three contracts give paths, codes and payloads; if a row and a contract disagree, the contract wins, except for the manager's decisions of 2026-12-25 (end section), which the rows follow.
- **Names fixed by the playbook and the contracts:** flags `feed` and `chat`; error codes `FEATURE_DISABLED` (404, `details.feature`), `USER_BLOCKED` (403, `details.blockedBy`); fields `user.isFeedSeller` (`users.is_feed_seller`), `feedBanned`, `priceHalalasPerUnit`; the playbook's permission `feed.moderate` is the staff area **`feed`** (feed.md D-9; moderation.md §2), and feed settings need the area `settings`; setting `chat.allowPhoneNumbers = true` (code constant `CHAT_SETTINGS`); entities `FeedSellerApplication`, `FeedType`, `FeedListing`, `FeedBuyRequest`, `Conversation`, `ChatMessage`, `UserBlock`, feed report (`feed_reports`).
- **Statuses (contracts):**
  - `FeedSellerApplication.status`: `pending | approved | rejected`. `GET /v1/customer/feed/me` → `sellerStatus`: `none | pending | rejected | approved | banned` (`banned` wins).
  - `FeedListing.status`: `active | paused | expired | removed | deleted`; `expiresAt` = now + `listingDays` (30), renewable. Status is read as of now (feed.md D-7).
  - `FeedBuyRequest.status`: `open | closed | expired | removed`.
  - Report `status`: `open | in_review | actioned | dismissed`; `targetType` `listing | buy_request | conversation`; `reason` `offensive_content | fraud | harassment | other`.
  - `Conversation` context `type`: `feed_listing | feed_buy_request`; `readOnlyReason`: `null | blocked_by_me | blocked_me | counterpart_deactivated | context_unavailable`. Message `type`: `text | image`; `readAt` null until read.
  - Any transition not in a contract table → 409 `…_ACTION_NOT_ALLOWED` with `details: {status, action}`; for the owner actions of feed.md §2, repeating a done action → 200, same body, no change. Repeated admin moderation actions answer 409 instead (`SELLER_APPLICATION_NOT_PENDING`, `LISTING_ACTION_NOT_ALLOWED`, `REPORT_ACTION_NOT_ALLOWED`, `FEED_BAN_UNCHANGED`; moderation.md).
- **Paths (all under `/v1`):**
  - Public (no sign-in): `GET /public/feed/types`, `GET /public/feed/cities`, `GET /public/feed/listings?typeId&city&priceMin&priceMax&deliveryAvailable&q&near=lat,lng&sort=newest|nearest|price_asc|price_desc&cursor&limit`, `GET /public/feed/listings/:id?near`, `GET /public/feed/buy-requests?typeId&city&near&sort=newest|nearest&cursor&limit`, `GET /public/feed/buy-requests/:id`.
  - Customer feed: `GET /customer/feed/me`; `POST /customer/feed/seller-applications`; `GET /customer/feed/listings/:id`, `GET /customer/feed/buy-requests/:id` (signed-in detail); `POST|GET /customer/feed/my/listings`, `GET|PATCH|DELETE /customer/feed/my/listings/:id`, `POST /customer/feed/my/listings/:id/pause|resume|renew`; `POST|GET /customer/feed/my/buy-requests`, `GET|PATCH /customer/feed/my/buy-requests/:id`, `POST /customer/feed/my/buy-requests/:id/close`; `POST /customer/feed/buy-requests/:id/respond` (no body).
  - Chat: `POST /customer/conversations {contextType, contextId}`; `GET /customer/conversations`, `GET /customer/conversations/:id`; `GET /customer/chat/unread`; `GET /customer/conversations/:id/messages?cursor` (back-scroll) or `?after=<messageId>` (resync); `GET /customer/conversations/:id/messages/:messageId`; `POST /customer/conversations/:id/messages {clientMessageId, type, body, mediaId?}`; `POST /customer/conversations/:id/read {upToMessageId}`; `POST /customer/users/:id/block|unblock`; `GET /customer/blocks`.
  - Moderation: `POST /customer/reports`; admin `GET /admin/feed/seller-applications`, `GET …/:id`, `POST …/:id/approve|reject`; `GET /admin/feed/listings`, `…/counts`, `…/:id`, `POST …/:id/remove|restore` (same set for `/admin/feed/buy-requests`); `GET /admin/feed/reports`, `…/counts`, `…/:id`, `POST …/:id/actions`, `GET …/:id/transcript`; `GET|POST /admin/feed/users/:id/ban`, `POST …/:id/unban`, `GET /admin/feed/banned-users`.
  - Admin feed setup: `GET /admin/feed/types?includeHidden=true`, `POST /admin/feed/types`, `PATCH /admin/feed/types/:id`, `GET|PUT /admin/feed/settings`.
  - Socket: namespace `/rt`, the existing per-user room `user:{userId}` (no `chat:{id}` room, chat.md D5); events `chat.message`, `chat.read`, `chat.conversation`, server → client only.
- **HTTP status shorthand.** `201` = a create (application, listing, buy request, report, feed type); `200` = any other success, including the idempotent chat open, send and feed respond (always 200), and a replayed application or report (200). Existing codes reused: 400 `VALIDATION_FAILED` (`details: [{field, constraints}]`), 401 `UNAUTHORIZED`, 401 `ACCESS_TOKEN_EXPIRED`, 403 `FORBIDDEN` (wrong audience), 403 `PERMISSION_DENIED` (staff without the area; `details.permission`), 403 `ACCOUNT_DISABLED` (deactivated customer), 404 `NOT_FOUND`, 404 `FEATURE_DISABLED`, 422 `IDEMPOTENCY_KEY_REUSED`, 429 `RATE_LIMITED`.
- **No payments (playbook §3).** Nothing in this plan creates an order, payment, commission, ledger row or wallet movement. NOP rows assert this. The price is the seller's `priceHalalasPerUnit` (integer halalas), shown as entered: no VAT math, no fee.
- **Action answer = GET (DoD 1).** After every POST/PATCH/PUT/DELETE in this plan, the next GET (for every audience that can read it) returns the same body. This is checked on every row; it is not repeated in each cell.
- **Frozen time.** Same `FixedClock` on `CLOCK` as `docs/qa/scheduling-test-plan.md`. D0 = **2027-03-10 09:00** Riyadh (UTC+3) = `2027-03-10T06:00:00.000Z`. Jobs run by calling their use case at the frozen time. They are BullMQ schedulers (feed.md §7): `feed-expiry` every 5 minutes (batch 200: expires `active`/`paused` listings and `open` requests past `expiresAt`, sends `feed_listing_expired` for listings that were `active`) and `feed-expiring-soon` every 15 minutes (`active` listings with `expiresAt − expiringSoonHours ≤ now < expiresAt`, once per `expiresAt`). Chat and moderation have no jobs.
- **Browse is public (manager, 2026-12-25, Q-1; feed.md §0).** `/v1/public/feed/*` (types, cities, listings, listing detail, buy-request board and detail) needs no sign-in, like the 1.0 catalog. Every `/v1/customer/*` route needs a customer token (401 `UNAUTHORIZED` without one): apply, post a listing, post a buy request, respond, chat, report and block. The playbook line "anyone signed in can browse" means signed-in users can do everything else. BRW-10 tests it.

## Environments and flags

| Environment | `feed` | `chat` | Notes |
|---|---|---|---|
| CI e2e | on (FLG rows turn it off) | on (FLG rows turn it off) | at least 2 API instances for the realtime rows (CHT-20…24; chat.md §6 and CHT-1 name two), Redis pub/sub as `infra/realtime` |
| Staging | on | on | UI rows, #152 AC journey |
| Production | **off** | **off** | stays off until the manager's release step (playbook §3, §6) |

Baseline settings (written before each case, restored after the suite):

| Setting | Value |
|---|---|
| flags | `feed` on, `chat` on |
| `chat.allowPhoneNumbers` | `true` (code constant `CHAT_SETTINGS`, not an admin setting; nothing is stripped) |
| chat rate limit | `chat.messagesPerMinute` = 30 (code constant): more than 30 messages in 60 s **by one sender across all conversations** → 429 `RATE_LIMITED` with `Retry-After`; a repeated `clientMessageId` is not counted |
| chat body length | `chat.maxBodyLength` = 2000 (code constant) |
| feed settings | `PUT /v1/admin/feed/settings` (`feed_settings`, one row): `listingDays` 30 (7–90), `expiringSoonHours` 48 (6–168, and < `listingDays × 24`), `buyRequestDays` 14 (1–60), `maxActiveListings` 20 (1–200) |
| expiring-soon push | `feed-expiring-soon` every 15 min; sent at `expiresAt − 48 h` to `active` listings only |
| buy request expiry rule | `expiresAt` = the earlier of the end of `neededBy` (Riyadh 23:59:59) and `createdAt + buyRequestDays` (14 days); `feed-expiry` writes `expired` every 5 min, and reads show `expired` at once (D-7) |
| chat images | purpose `chat.image`, private bucket, `image/jpeg`, `image/png`, `image/webp`, max 10 MB; signed GET URL for `STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS` (default 300 s), `image.expiresAt` |
| feed media | `feed.listing-image` (public bucket, jpeg/png/webp, 5 MB, stable URL); `feed.seller-document` (private, jpeg/png/webp, 10 MB, admin only by signed URL) |
| push provider | `fake`; SMS `log` (playbook §3); no feed, moderation or chat notification sends SMS |

## Test data: the suite creates it

Everything below is test data that the suite (or the tester, on staging) creates before the cases run. Do not rely on the dev seed for anything except the feed types, and check those too.

**Feed types** (seeded by the migration `20261226000100_feed_marketplace`, feed.md §3.1):

| Key | `code` | AR | EN | `sortOrder` | Hidden |
|---|---|---|---|---|---|
| T1 | `alfalfa` | برسيم | Alfalfa | 1 | no |
| T2 | `barley` | شعير | Barley | 2 | no |
| T3 | `concentrate` | علف مركز | Concentrate feed | 3 | no |
| T4 | `straw` | تبن | Straw | 4 | no |
| T5 | `corn` | ذرة | Corn | 5 | no; BRW-08 hides it |

**Actors:**

| Actor | Who | State |
|---|---|---|
| B1, B2 | customers (buyers) | signed in, never applied; `sellerStatus` `none` |
| B4 | customer, never applied | used only by SEL-04 |
| S1 | customer, approved feed seller | `isFeedSeller` true, `feedBanned` false; `sellerStatus` `approved` |
| S2 | customer applicant | rejected once, then re-applies (SEL rows) |
| S3 | customer applicant | `pending` (SEL-02) until SEL-07, then approved seller |
| X | customer, approved seller, later banned | `feedBanned` true from BAN-01 (`sellerStatus` `banned`) |
| D | customer, approved seller, deactivated after setup | 403 `ACCOUNT_DISABLED` |
| B3 | customer (buyer), applies in setup, then banned from the feed before BAN-13; M approves its application after BAN-13 (BAN-14) | `feedBanned` true, `sellerStatus` `banned` |
| B5 | customer, never applied, banned from the feed in setup | used only by BAN-15 |
| M | admin staff with the areas `feed` and `settings` | — |
| N | staff without the areas `feed` and `settings` | 403 `PERMISSION_DENIED`, `details.permission: "feed"` |
| V | vendor user | wrong audience for every customer feed route |
| C10 | the 1.0 app build (unchanged) | — |

**Listings** (seller-entered prices in halalas; a buyer location P0 in Riyadh; posted in key order one minute apart from D0, so L1 `createdAt` = D0):

| Key | Seller | Type | Unit | `unitWeightKg` | `priceHalalasPerUnit` | `pricePerKgHalalas` | City | `deliveryAvailable` | Distance from P0 | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| L1 | S1 | T1 برسيم | `bale` | 20 | 2,500 | 125 | الرياض | true | 2 km | `active` |
| L2 | S1 | T2 شعير | `bag` | null | 6,000 | null | الرياض | false | 15 km | `active` |
| L3 | S1 | T5 ذرة | `ton` | null | 120,000 | 120 | الخرج | false | 40 km | `active` |
| L4 | X | T1 برسيم | `bale` | null | 2,200 | null | الرياض | false | 5 km | `active` (until BAN-01) |
| L5 | S1 | T4 تبن | `kg` | null | 150 | 150 | الرياض | false | 8 km | `paused` |
| L6 | D | T2 شعير | `bag` | null | 6,000 | null | الرياض | false | — | `active`; posted after the BRW rows, so BRW counts and orders leave it out |

Units `bale | ton | kg | bag` (feed.md D-2); `unitWeightKg` only for `bale` and `bag`. City is free text, 2–50 characters (D-3); the filter list comes from `GET /v1/public/feed/cities`. There is no radius or zone filter: `near` only sorts by distance (feed.md §11).

Setup: B1 opens L6 and sends 1 message before D is deactivated (used by CHT-28, ROL-07, ROL-10).

**Buy requests** (all by B1, type T1):

| Key | Owner | Type | Quantity | `neededBy` | Status | Used by |
|---|---|---|---|---|---|---|
| R1 | B1 | T1 برسيم | 5 `ton` | `2027-03-15` | `open` | BRQ-04, BRQ-10, BRQ-11 |
| R2 | B1 | T1 برسيم | 5 `ton` | none | `open` | BRQ-09 (PATCH, close) |
| R3 | B1 | T1 برسيم | 5 `ton` | none | `open`, no responses | BLK-07 |
| R4 | B1 | T1 برسيم | 5 `ton` | none | `closed`, no responses | CHT-32 |
| R5 | B1 | T1 برسيم | 5 `ton` | none | `open` | LST-21 (remove, restore) |

R1 and R2 are the two posts of BRQ-01; R3 and R4 are created in setup.

## Seller application (SEL)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| SEL-01 | `POST /v1/customer/feed/seller-applications` with `businessName`, `city`, `typeIds` [T1], `notes`, no `crNumber`, no `documentMediaId` | S2 | 201 `FeedSellerApplication`; `status` `pending`, `crNumber` null; `/feed/me` `sellerStatus` `pending`; `users.is_feed_seller` false | FR-FED-01; P§3 "CR optional" |
| SEL-02 | apply with `crNumber` `1010123456` and a ready `feed.seller-document` image of S3 as `documentMediaId` | S3 | 201; `pending`; `crNumber` and `documentMediaId` stored and returned; `city` free text (no `cityId`) | FR-FED-01; K-3 |
| SEL-03 | apply again while `pending` (same body; and a second time with a different body) | S3 | 200 with the same pending application, unchanged (the second body is ignored); still exactly one `pending` application | DoD 5 (double-submit apply) |
| SEL-04 | two parallel apply calls | B4 | one application row only (partial unique index on `user_id` where `pending`); one 201, the other 200 with the same application | DoD 5 |
| SEL-05 | missing `businessName` / `city` / `typeIds`; `crNumber` not exactly 10 digits; `notes` > 500 characters; a hidden type in `typeIds` | B1 | 400 `VALIDATION_FAILED` (hidden type: 422 `FEED_TYPE_HIDDEN`, `details.typeId`); no row | DoD 12 |
| SEL-06 | try to post a listing while `pending` | S3 | 403 `FEED_SELLER_REQUIRED`; no listing | #149 AC1; DoD 4 |
| SEL-07 | `POST /v1/admin/feed/seller-applications/:id/approve` with `{}` | M | 200 admin detail; `status` `approved`, `applicant.isFeedSeller` true, `decidedBy` M, `allowedActions` []; S3's `/feed/me` `sellerStatus` `approved`; 1 push + inbox `feed_seller_approved` («تم قبولك كبائع» / "You're a seller now", route `feed_seller`); 1 audit row `feed.seller_application.approved` | FR-ADM-11; #151 AC1; #150 AC1 (audit) |
| SEL-08 | the approved user posts a listing | S3 | 201; listing `active` | #149 AC1 (positive side) |
| SEL-09 | `POST /v1/admin/feed/seller-applications/:id/reject` with `{reasonCode: "incomplete_info", note: "صورة السجل غير واضحة"}`; then `reasonCode: "other"` with no note on another application | M | 200; `rejected`; S2's `/feed/me` shows `sellerStatus` `rejected`, `rejectionReasonCode`, `rejectionNote`; `isFeedSeller` false; 1 push + inbox `feed_seller_rejected` («طلب البائع» / "Seller application"); 1 audit row `feed.seller_application.rejected`. `other` without a note → 400 `VALIDATION_FAILED` | FR-ADM-11; #151 AC1 |
| SEL-10 | the rejected user tries to post | S2 | 403 `FEED_SELLER_REQUIRED`; no listing | #149 AC1 |
| SEL-11 | re-apply after reject | S2 | 201; a new `pending` application row; `/feed/me` `application` is the new one (latest only); the rejected one keeps its reason in `GET /v1/admin/feed/seller-applications?status=rejected` | P§3; feed.md §2.1 |
| SEL-12 | approve or reject an already decided application, including a repeated approve | M | 409 `SELLER_APPLICATION_NOT_PENDING` (`details.status`); status unchanged | state machine; moderation.md §5.2; K-2 |
| SEL-13 | `GET /v1/customer/feed/me` | B1, S2, S3, S1 | 200; `sellerStatus` `none` (B1, `application` null) / `pending` (S2, after SEL-11) / `approved` (S3, after SEL-07) / `approved` (S1); `listingCounts` {active, paused, expired, removed} (zeros for a non-seller); `maxActiveListings` 20; `feedBanned` false | FED-MOB-1 "application status"; K-1 |
| SEL-14 | apply when already an approved seller | S1 | 409 `FEED_ALREADY_SELLER`; no row | feed.md §4.3 |
| SEL-15 | apply with someone else's `documentMediaId`, a `feed.listing-image` file, or an unconfirmed upload | B2 | 404 `MEDIA_NOT_FOUND` (not yours / other purpose); 409 `MEDIA_NOT_READY` (unconfirmed); no row | feed.md §4.3, §5 |
| SEL-16 | `GET /v1/admin/feed/seller-applications` (no `status`), then `?status=pending`, `?q=` business name | M; N | M: 200, `pending` first (oldest first), then the rest newest first; N: 403 `PERMISSION_DENIED`, `details.permission: "feed"` | #151; moderation.md §2, §5.2 |

## Listing life (LST)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| LST-01 | `POST /v1/customer/feed/my/listings`, header `Idempotency-Key: <uuid>`, body L1 (`typeId`, `title`, `description`, `quantity`, `minOrderQuantity`, `unit`, `unitWeightKg`, `priceHalalasPerUnit`, `city`, `location`, `imageMediaIds`[1–5 ready `feed.listing-image`], `deliveryAvailable`, `deliveryNotes`) at D0 | S1 | 201 `MyFeedListing`; `active`; `expiresAt` = D0 + 30 days = `2027-04-09T06:00:00.000Z`; exact `location`; `allowedActions` [`edit`, `pause`, `renew`, `delete`]; `pricePerKgHalalas` 125 | FR-FED-02; P§3 listing life |
| LST-02 | double-submit the same post with the same `Idempotency-Key` and body; then the same key with another body; then no key | S1 | one listing only; the first call 201, the second 200 with the stored listing (same body); other body → 422 `IDEMPOTENCY_KEY_REUSED`; missing or non-uuid key → 400 `VALIDATION_FAILED` on `Idempotency-Key` | DoD 5; O-1 |
| LST-03 | post with: a hidden type (T5 after BRW-08); price 0, not an integer or > 100,000,000; an unknown unit; `unitWeightKg` with `ton`/`kg`; `minOrderQuantity` > `quantity`; 0 or 6 images; `deliveryNotes` without `deliveryAvailable`; a `location` outside Saudi Arabia; an unknown `typeId` | S1 | hidden type → 422 `FEED_TYPE_HIDDEN` (`details.typeId`); the others → 400 `VALIDATION_FAILED`; unknown `typeId` → 400 `VALIDATION_FAILED` on `typeId`; no listing | P§3 types; DoD 12; O-2 |
| LST-04 | `PATCH /v1/customer/feed/my/listings/:id` (price, quantity); then a `typeId` change to hidden T5 | S1 | 200; still `active`; `expiresAt` unchanged; type change to a hidden type → 422 `FEED_TYPE_HIDDEN` | #149 CRUD |
| LST-05 | `POST /v1/customer/feed/my/listings/:id/pause`; pause again | S1 | 200; `paused`; gone from browse at once (BRW-01 no longer lists it); public detail → 404 `FEED_LISTING_NOT_FOUND` `reason: "paused"`; second pause → 200, no change | #149 pause |
| LST-06 | `POST /v1/customer/feed/my/listings/:id/resume` on a paused listing; resume again | S1 | 200; `active`; back in browse; `expiresAt` unchanged (the clock keeps running while paused); second resume → 200, no change | #152 my listings |
| LST-07 | run `feed-expiring-soon` at L1 `expiresAt − 48 h` = `2027-04-07T06:00:00.000Z` (09:00 Riyadh); once 1 ms earlier; run it again | job | 1 ms earlier: nothing. At the time: S1 gets 1 push + inbox `feed_listing_expiring` (AR «إعلانك قارب على الانتهاء» / ««{title}» ينتهي {expiresAt}، جدّده ليبقى ظاهرًا»; EN "Your listing ends soon" / "\"{title}\" ends {expiresAt}. Renew it to keep it live"; route `feed_listing`, id = L1); a rerun sends nothing (outbox key `feed-listing-expiring:<id>:<expiresAt>`); listing still `active`; paused L5 gets no push | P§3 expiring-soon push |
| LST-08 | `POST /v1/customer/feed/my/listings/:id/renew` on L2 at `2027-04-08T06:00:00.000Z`; run `feed-expiring-soon` at the new `expiresAt − 48 h` | S1 | 200; `active`; `expiresAt` = `2027-05-08T06:00:00.000Z`; `createdAt` unchanged, so L2 keeps its place in `sort=newest` (D-8); the expiring-soon push goes again at `2027-05-06T06:00:00.000Z` | P§3 renewable |
| LST-09 | clock at `2027-04-09T06:00:00.001Z` (L1 `expiresAt` + 1 ms), before the job runs: browse, public detail, owner detail | B1, S1 | browse 200 without L1; public detail 404 `FEED_LISTING_NOT_FOUND` `reason: "expired"`; owner `GET …/my/listings/:id` reads `expired` (D-7) | #149 AC2 |
| LST-10 | `feed-expiry` runs; run it again | job | L1 written `expired`; absent from browse, `q` search and `totalCount`; S1 gets 1 push + inbox `feed_listing_expired` (AR «انتهى إعلانك» / ««{title}» لم يعد ظاهرًا، تقدر تجدّده من إعلاناتي»; EN "Your listing ended" / "\"{title}\" is no longer live. Renew it from My listings"); a rerun sends nothing; a paused listing past `expiresAt` turns `expired` with no push | #149 AC2 |
| LST-11 | renew the expired L1 at `2027-04-10T06:00:00.000Z` | S1 | 200; `active`; `expiresAt` = `2027-05-10T06:00:00.000Z`; back in browse (at its old `createdAt` place) | P§3 renewable |
| LST-12 | `DELETE /v1/customer/feed/my/listings/:id`; DELETE again; then pause it | S1 | 200 `MyFeedListing` with `status` `deleted` (not a row delete, D-6); absent from browse and the owner list at once; owner `GET …/my/listings/:id` still 200 `deleted`; public detail 404 `FEED_LISTING_NOT_FOUND` `reason: "deleted"`; second DELETE → 200, no change; pause → 409 `FEED_LISTING_ACTION_NOT_ALLOWED` (`details: {status: "deleted", action: "pause"}`) | P§3; DoD 9 |
| LST-13 | conversations on a paused / expired / removed / deleted listing: read the old one, open it again, open a new one | B1, B2 | old conversation: 200, readable, `context.available` false, `canSend` false, `readOnlyReason` `context_unavailable`; `POST /v1/customer/conversations` by B1 (has one) → 200 the same conversation; a new one by B2 → 409 `FEED_LISTING_NOT_AVAILABLE` (paused, expired); removed / deleted → 404 `FEED_LISTING_NOT_FOUND`; the card of a deleted listing shows `context.status` `removed` (the "removed" card); send in the old one → 409 `CONVERSATION_READ_ONLY` | DoD 9; K-6; K-8; K-10 |
| LST-14 | `POST /v1/admin/feed/listings/:id/remove` with `{reasonCode: "misleading", note: "السعر لا يطابق الوصف"}`, then `POST …/restore` with `{}`; remove twice; restore an active one | M | remove: 200, `removed`, out of browse at once, owner view shows `removedReasonCode` / `removedNote`, S1 gets `feed_listing_removed` («تم حذف إعلان» / "Post removed"), audit `feed.listing.removed`; restore: 200, `active` if `expiresAt > now`, else `expired`; a listing paused before the removal comes back `active`; `removed_*` cleared; S1 gets `feed_listing_restored` («رجع إعلانك» / "Post restored"); audit `feed.listing.restored`; remove twice / restore when not removed → 409 `LISTING_ACTION_NOT_ALLOWED`; the admin detail uses feed's names: `quantity`, `images` `{mediaId, url}`, `unit` code | #150 output; #151 AC1; #150 AC1; K-4 |
| LST-15 | with `maxActiveListings` = 4 (S1 has L1, L2, L3, L5 active or paused): post a 5th; then, after L1 expires (LST-10) and S1 posts one more (back at 4), renew the expired L1 | S1 | both → 409 `FEED_LISTING_LIMIT` (`details.max: 4`); no change. Admin restore does not check the limit | feed.md §2.2, §6 |
| LST-16 | post with another user's image, a `feed.seller-document` file, or an unconfirmed upload | S1 | 404 `MEDIA_NOT_FOUND` / 409 `MEDIA_NOT_READY`; no listing | feed.md §5 |
| LST-17 | another seller reads, edits, pauses, renews or deletes S1's listing on the `my` routes | S3 (approved) | 404 `NOT_FOUND`; no change | DoD 4; feed.md §12 |
| LST-18 | the owner acts on a `removed` listing (edit, pause, renew, delete) | S1 | 409 `FEED_LISTING_ACTION_NOT_ALLOWED`; `allowedActions` on a removed listing is empty | feed.md §2.2 |
| LST-19 | `GET /v1/customer/feed/my/listings?status=` each of `active`, `paused`, `expired`, `removed`, then none | S1 | 200 `{items, nextCursor}`; each tab only that status; without `status`, all but `deleted`, newest first; counts match `/feed/me` `listingCounts`; `viewsCount` and `conversationsCount` (conversations with ≥ 1 message) present; `allowedActions` per §2.2 without the no-ops | #152 «إعلاناتي»; D-10 |
| LST-20 | `PUT /v1/admin/feed/settings` with `listingDays` 7, then out of range (`listingDays` 6, `expiringSoonHours` 168 with `listingDays` 7, `maxActiveListings` 0) | M; N | M: 200, same body as GET; audit `feed.settings.updated`; existing `expiresAt` values stay, the next post/renew gets 7 days; out of range → 400 `VALIDATION_FAILED`. Staff without `settings` → 403 `PERMISSION_DENIED` | feed.md §4.7, §6 |
| LST-21 | buy-request moderation on R5: `GET /v1/admin/feed/buy-requests?status=open`, then `?reported=true` after B2 reports R5, `…/counts`, `…/:id`; `POST …/:id/remove` with `{reasonCode: "misleading"}`; remove again; `POST …/:id/restore` with `{}`; restore again; then remove and restore one whose `expiresAt` has passed | M | list newest first, filters hold; counts `{reported, open, closed, expired, removed}` whatever the filters; remove → 200 `removed`, off the board at once, public detail 404 `FEED_BUY_REQUEST_NOT_FOUND` `reason: "removed"`, B1 gets `feed_listing_removed`, audit `feed.buy_request.removed`; restore → 200 `open` (or `expired` when `expiresAt` passed), closed reports stay closed, B1 gets `feed_listing_restored`, audit `feed.buy_request.restored`; remove twice / restore when not removed → 409 `LISTING_ACTION_NOT_ALLOWED` (`details: {status, action}`) | #150; moderation.md §5.3 "Buy requests" |

## Browse and filters (BRW)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BRW-01 | `GET /v1/public/feed/listings` with no filter | B1 | 200 `{items, nextCursor, totalCount}`; `active`, not expired listings only: L4, L3, L2, L1 (default `sort=newest`), not paused L5; `totalCount` 4 | FR-FED-03; Q-1 browse is public |
| BRW-02 | `near=P0&sort=nearest` | B1 | 200; order L1 (2 km), L4 (5 km), L2 (15 km), L3 (40 km); `distanceKm` ascending, rounded to 0.1 km and measured from the listing's rounded point (2 decimals, D-5, #975), so it matches the public `location`; without `near`, `distanceKm` is null | **#149 AC1** "nearest sort returns by distance" |
| BRW-03 | `sort=newest`; `sort=price_asc`; `sort=price_desc` | B1 | 200; by `createdAt` desc (L4, L3, L2, L1); by `priceHalalasPerUnit` asc (L4 2,200, L1 2,500, L2 6,000, L3 120,000) and desc (reverse); ties by `id` | FR-FED-03 |
| BRW-04 | `typeId=<T1 id>` | B1 | 200; L4, L1 only | FR-FED-03 |
| BRW-05 | `priceMin=2300&priceMax=6000` | B1 | 200; L2 (6,000), L1 (2,500); bounds inclusive (L4 2,200 out) | FR-FED-03 |
| BRW-06 | `city=الخرج`; `deliveryAvailable=true`; `q=برسيم` and `q=alfalfa` | B1 | 200; city exact → L3 only; delivery → L1 only; `q` (2–50 characters, title, description, seller name or type name AR/EN, case-insensitive) → L4, L1 (default `sort=newest`, as BRW-01/04). No radius or zone parameter exists (feed.md §11) | FR-FED-03; task brief |
| BRW-07 | pagination: `limit=2`, follow `nextCursor` to the end; insert a new listing between pages; reuse a cursor with another filter or sort | B1 | 200; every listing exactly once, no gaps or duplicates; `totalCount` ignores the cursor; last page `nextCursor` null; a foreign cursor, or a forged `price_asc` / `price_desc` cursor whose price is not a safe integer or is outside the `int` range → 400 `VALIDATION_FAILED` on `cursor`, never 500 (#975) | P§2 cursor lists |
| BRW-08 | `PATCH /v1/admin/feed/types/:id` T5 `{isHidden: true}` | M | 200 `AdminFeedType` `isHidden` true; T5 gone from `GET /v1/public/feed/types` (still in `GET /v1/admin/feed/types?includeHidden=true`); L3 (T5) detail 200 with its name and still in browse; new listing / request / application with T5 → 422 `FEED_TYPE_HIDDEN`; audit `feed.type.updated` | P§3 "hidden type keeps old listings readable" |
| BRW-09 | `POST /v1/admin/feed/types` `{code: "wheat-straw", name, sortOrder: 6}`; `PATCH` a name and a `sortOrder`; POST the same `code` again; N tries both | M; N | 201 then 200; `GET /v1/public/feed/types` returns the new order (by `sortOrder`, then AR name) and AR/EN names; existing listings show the new name; duplicate code → 409 `FEED_TYPE_CODE_TAKEN`; audit `feed.type.created` / `feed.type.updated`; N → 403 `PERMISSION_DENIED` | P§3 types |
| BRW-10 | signed out: `GET /v1/public/feed/listings`, `…/listings/:id` (L1), `/public/feed/types`, `/public/feed/cities`, `/public/feed/buy-requests`; then apply, post a listing, post a buy request, respond, `POST /v1/customer/conversations`, `POST /v1/customer/reports`, block | — | public reads 200 (same list as BRW-01), no sign-in; every write → 401 `UNAUTHORIZED`, nothing created | Q-1 (manager): browse is public |
| BRW-11 | L1 detail: public `GET /v1/public/feed/listings/:id`, then signed-in `GET /v1/customer/feed/listings/:id` | B2 | public: 200 `FeedListing` (gallery `images` 1–5, `priceHalalasPerUnit`, `unit`, `unitWeightKg`, `pricePerKgHalalas` 125, `deliveryAvailable`, `deliveryNotes`, `seller` {id, name = `businessName`, city, `sellerSince`}), **no** `seller.phone`, `location` rounded to 2 decimals; signed-in: 200 `FeedListingDetail` adds `seller.phone` (E.164), `isMine` false, `canChat` true, `blockedByMe` / `blockedMe` false; the owner (S1) gets `isMine` true, `canChat` false | FR-FED-02; #152 detail; D-5 |
| BRW-12 | detail of an expired / paused / removed / deleted listing and an unknown id | B2; S1 (owner) | public and signed-in → 404 `FEED_LISTING_NOT_FOUND`, `details.reason` `expired` / `paused` / `removed` / `deleted` / null (and `seller_banned` after BAN-01); the owner on the customer route → 200 in every status except `deleted`, `isMine` true | DoD 9 |
| BRW-13 | invalid `near` (bad format, outside lat 16–33 / lng 34–56), unknown `sort`, `sort=nearest` without `near`, `priceMin > priceMax`, `limit` 0 or 51, `q` of 1 character | B1 | 400 `VALIDATION_FAILED` | DoD 12 |
| BRW-14 | `GET /v1/public/feed/cities` | — | 200 `{cities: [...]}`: the coverage cities first, in their order, then the other cities of active listings and open requests (e.g. الخرج) by AR name; not paged | feed.md D-3, §4.1 |
| BRW-15 | `pricePerKgHalalas` on L1–L5 | B1 | L1 125 (2,500 / 20), L2 null (bag, no weight), L3 120 (120,000 / 1000), L4 null, L5 150; round half up | feed.md D-2, §3.2 |
| BRW-16 | open L1's public detail twice, the signed-in detail once, and the owner's signed-in detail once | B1, B2, S1 | `viewsCount` on S1's `MyFeedListing` grows by 3 (the owner's read is not counted; best-effort, approximate) | feed.md §3.4, §4.1 |

## Buy requests (BRQ)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BRQ-01 | `POST /v1/customer/feed/my/buy-requests`, header `Idempotency-Key`, «أحتاج برسيم» (`typeId` T1, `quantity` 5, `unit` `ton`, `city` الرياض, `location` optional, `neededBy` `2027-03-15`, `budgetHalalasPerUnit` optional, `notes`) at D0; and one with no `neededBy` | B1 (not a seller) | 201 `MyFeedBuyRequest`; `open`; `expiresAt` `2027-03-15T20:59:59.000Z` (end of `neededBy`, Riyadh); without `neededBy`, `2027-03-24T06:00:00.000Z` (D0 + 14 days); `allowedActions` [`edit`, `close`] | FR-FED-05; P§3 "anyone signed in posts a buy request"; K-5 |
| BRQ-02 | double-submit the same post with the same key; then the same key with another body | B1 | one request only; another body → 422 `IDEMPOTENCY_KEY_REUSED` | DoD 5 |
| BRQ-03 | `GET /v1/public/feed/buy-requests` (public), `limit=1`, follow the cursor; `sort=nearest&near=P0` | S1; — (signed out) | 200 `{items, nextCursor, totalCount}`; `open`, not expired requests only; `requester` is `{firstName}` only (D-4); `responsesCount`; nearest measures from the rounded point (D-5, #975) and puts requests without a location last | #149 browse |
| BRQ-04 | `POST /v1/customer/feed/buy-requests/:id/respond` (no body) on R1 | S1 | 200 chat conversation (chat.md §3.1): `context.type` `feed_buy_request`, `context.id` = the request, `context.title` null, `myRole` `seller`, `counterpart.userId` B1, `lastMessage` null; request stays `open`; `responsesCount` 1; B1 gets 1 push + inbox `feed_buy_request_responded` (AR «رد جديد على طلبك» / «بائع رد على طلبك «مطلوب 5 طن برسيم»، افتح المحادثة»; EN "New reply to your request" / "A seller replied to \"Wanted: 5 ton Alfalfa\". Open the chat"; route `feed_buy_request`) | FR-FED-05; P§3 respond opens chat |
| BRQ-05 | respond again (same seller, same request), also two in parallel; then S3 (approved) opens a conversation on R1 straight through chat, `POST /v1/customer/conversations {contextType: "feed_buy_request", contextId}` (as #958 does after respond), twice and in parallel, then responds | S1, S3 | 200, the same conversation id; still one conversation per seller; S1 leaves `responsesCount` at 1 with one push only; S3's first open records the response (`responsesCount` +1, one `feed_buy_request_responded` push to B1), and the repeat, parallel loser and later respond add nothing (#975) | DoD 5 "opening twice → one"; chat.md §3.1 |
| BRQ-06 | respond as a non-seller / rejected applicant | B2 or B1 (never a seller), S2 — run between SEL-09 and SEL-11 on a buy request created in setup | 403 `FEED_SELLER_REQUIRED`; no conversation | P§3 "only approved non-banned sellers respond"; DoD 4 |
| BRQ-07 | respond while banned | X (after BAN-01) | 403 `FEED_BANNED` (checked before `FEED_SELLER_REQUIRED`); no conversation | #150 AC1; P§3; K-11 |
| BRQ-08 | S1 posts a request, then responds to it | S1 | 409 `CONVERSATION_SELF`; no conversation | ownership |
| BRQ-09 | on R2: `PATCH …/my/buy-requests/:id` (`neededBy` → `2027-03-20`), then `POST …/:id/close`, close again, then PATCH. There is no delete: the owner closes | B1 | PATCH 200, `open`, `expiresAt` → `2027-03-20T20:59:59.000Z` (recomputed from the original `createdAt`); close 200, `closed`, leaves the board; second close 200, no change; PATCH on closed → 409 `FEED_BUY_REQUEST_ACTION_NOT_ALLOWED`; existing conversations readable, read-only `context_unavailable` | #149 CRUD; K-8 |
| BRQ-10 | R1: clock at `2027-03-15T21:00:00.000Z` (00:00 Riyadh after `neededBy`); read before the job; run `feed-expiry` | B2, job | before the job: absent from the board, public detail 404 `FEED_BUY_REQUEST_NOT_FOUND` `reason: "expired"`, owner view reads `expired` (D-7); the job writes `expired` (no push for a request); a new seller's respond → 409 `FEED_BUY_REQUEST_CLOSED` `details.status: "expired"` | #149 status |
| BRQ-11 | respond to a `closed` / `expired` request (R1 after BRQ-10): a new seller, and S1 who already responded | S3 (approved), S1 | new seller → 409 `FEED_BUY_REQUEST_CLOSED` (`details.status`); S1 → 200 with the existing conversation (chat returns an existing pair whatever the status); removed or unknown request → 404 `FEED_BUY_REQUEST_NOT_FOUND` | state machine |
| BRQ-12 | an 11th `open` request | B1 (10 open) | 409 `FEED_BUY_REQUEST_LIMIT`, `details.max: 10`; no request | feed.md §4.5 |
| BRQ-13 | post with `neededBy` yesterday or after today + 60 days (Riyadh), `quantity` 0, no `unit`, `notes` > 500, a `location` outside Saudi Arabia; a hidden type | B1 | 400 `VALIDATION_FAILED`; hidden type → 422 `FEED_TYPE_HIDDEN`; no request | DoD 12 |
| BRQ-14 | signed-in `GET /v1/customer/feed/buy-requests/:id` | S1, B2, B1 | 200 `FeedBuyRequestDetail`: S1 `canRespond` true; B2 (not a seller) `canRespond` false; B1 `isMine` true, `canRespond` false | feed.md §3.6 |
| BRQ-15 | another user reads, edits or closes B1's request R1 on the `my` routes | B2 | 404 `NOT_FOUND`; no change | DoD 4 |
| BRQ-16 | signed out: `GET /v1/public/feed/buy-requests/:id` on an `open` request, on R2 after BRQ-09 (closed), and on an unknown id | — (signed out) | open → 200 `FeedBuyRequest` (first name only, location rounded); closed → 404 `FEED_BUY_REQUEST_NOT_FOUND` `details.reason: "closed"`; unknown id → same code, `reason: null`. Expired is BRQ-10; removed is RPT (#150) | feed.md §4.1 |
## Chat (CHT)

Contract: `chat.md`. Open and send answer **200** (not 201), also for a new conversation or message (chat.md §5.1, §5.7). Socket: namespace `/rt`, events go to each participant's room `user:{userId}`; there is no `chat:{id}` room and no client join (D3, D5).

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| CHT-01 | open `POST /v1/customer/conversations {contextType: "feed_listing", contextId: L1}` | B1 | 200; conversation §3.1: `myRole` buyer, `counterpart.userId` S1, `context` card of L1 (`available` true), `lastMessage` null, `lastMessageAt` = `createdAt`, `unreadCount` 0, `canSend` true, `readOnlyReason` null; not yet in either side's `GET /v1/customer/conversations` (no message) | FR-FED-04; P§3; chat §5.1, §5.2 |
| CHT-02 | open it again; and two parallel opens | B1 | 200 with the same id and the same body every time; exactly one row for (contextType, contextId, buyer, seller) | DoD 5 "opening twice → one"; chat D2, CHT-5 |
| CHT-03 | open for the same pair with another context (L2; and S1 responds to B1's buy request R1) | B1, S1 | a separate conversation per context; the buy-request one has `myRole` seller for S1 | P§3 "per pair + context"; chat D1 |
| CHT-04 | seller opens on own listing | S1 | 409 `CONVERSATION_SELF`; no row | ownership; chat §4, §5.1 |
| CHT-05 | bad `contextType`; non-UUID `contextId`; unknown `contextId` (`feed_listing`, then `feed_buy_request`) | B1 | 400 `VALIDATION_FAILED`; 400 `VALIDATION_FAILED`; 404 `FEED_LISTING_NOT_FOUND` / 404 `FEED_BUY_REQUEST_NOT_FOUND` (feed's codes, not `NOT_FOUND`) | DoD 12; chat §5.1; K-10 |
| CHT-06 | send text `POST /v1/customer/conversations/:id/messages {clientMessageId, type: "text", body}` | B1 | 200; message §3.2: `type` text, `sentByMe` true, `readAt` null, server `createdAt`; conversation `lastMessageAt` = message `createdAt`; now in both lists; S1 `unreadCount` 1 and `GET /v1/customer/chat/unread` `{conversations: 1, messages: 1}` | FR-FED-04; chat §5.7, §5.4 |
| CHT-07 | send a phone number «0551234567» and a link | B1 | 200; body stored and delivered unchanged (no stripping) | P§3; chat D7 (`CHAT_SETTINGS.allowPhoneNumbers = true`); #155 How |
| CHT-08 | same `clientMessageId` twice (second time with another body) | B1 | second call 200 with the first stored message (first write wins); one row; one `chat.message` event; one push | DoD 5; chat D4, §5.7, CHT-5 |
| CHT-09 | image: `POST /v1/customer/media/uploads {purpose: "chat.image", contentType}` → storage POST → `POST /v1/customer/media/:id/confirm`, then send `{type: "image", mediaId, body?}` | B1 | 200; file in the private bucket; `image {url, expiresAt, contentType}`, URL valid `STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS` (default 300 s); `GET …/:id/messages/:messageId` returns a fresh signed URL; empty caption → `body` null | P§2 media; chat §8, §5.6, CHT-11 |
| CHT-10 | read the image as a non-participant (`GET …/:id/messages/:messageId`); open the raw object URL without a signature; open a signed URL after `expiresAt` | B2 | 404 `NOT_FOUND`; storage refuses the unsigned and the expired URL (no public URL exists) | P§2 "private bucket + signed URL"; chat §8 |
| CHT-11 | upload a `chat.image` of another type (e.g. gif) / over 10 MB; a file whose real content is not the declared type | B1 | the media module's existing codes, no new code (`services/api/src/modules/media/media.service.ts`, `media-operation-descriptions.constants.ts`): wrong `contentType` at `POST /v1/customer/media/uploads` → 415 `MEDIA_CONTENT_TYPE_NOT_ALLOWED`, `details.allowed` [`image/jpeg`, `image/png`, `image/webp`], no ticket; over 10 MB → the storage refuses the upload (4xx, its own XML body, `content-length-range`), and a file that still reaches confirm → 422 `MEDIA_UPLOAD_REJECTED` `details.reason: "TOO_LARGE"`; wrong real content → 422 `MEDIA_UPLOAD_REJECTED` `reason` `TYPE_NOT_ALLOWED` / `CONTENT_TYPE_MISMATCH`; no message | P§2 media; chat §8; O-4 |
| CHT-12 | history `GET …/:id/messages?cursor&limit=5` | S1 | 200; newest first; walking `nextCursor` returns every message once; `nextCursor` null on the last page | #155 cursor; chat §5.5 |
| CHT-13 | conversation list `GET /v1/customer/conversations` | S1 | 200; only conversations with at least one message, newest `lastMessageAt` first; each with `context` (title, `imageUrl` of the listing, `typeName`, price, unit), `lastMessage`, `unreadCount`, `counterpart.name` | #155 list; #156 list; chat §5.2 |
| CHT-14 | read `POST …/:id/read {upToMessageId}` | S1 | 200 conversation; B1's messages up to it get `readAt`; S1 `unreadCount` 0, unread badge drops; both get `chat.read {conversationId, readerId, upToMessageId, readAt}`; B1's GET shows `counterpartReadUpToMessageId`; a repeat changes nothing and sends no event | FR-FED-04; read receipts; chat §5.8, CHT-9 |
| CHT-15 | 30 messages inside 60 s (spread over two conversations), then the 31st | B1 | 30 × 200; 31st → **429** `RATE_LIMITED` with `Retry-After` (seconds); nothing stored. Scope: per sender across all conversations (`chat.messagesPerMinute` = 30, code constant) | P§3 30/min; chat §5.7, §11, CHT-4 |
| CHT-16 | clock + 60 s after CHT-15, send again; and, inside the window, repeat a stored `clientMessageId` | B1 | 200; the repeat answers 200 with the stored message and is not counted | rate limit window; chat CHT-4 |
| CHT-17 | detail, messages, send, read on a conversation the user is not in | B2 | 404 `NOT_FOUND` on each | DoD 4 other's conversation; chat §5.3, CHT-7 |
| CHT-20 | realtime: B1 on instance 1, S1's socket on instance 2, B1 sends | B1 → S1 | S1 gets `chat.message {conversationId, message}` (full §3.2, `sentByMe` false) in **< 1 s** via Redis pub/sub; B1's other device gets it with `sentByMe` true; no push to S1 | **#155 AC1**; DoD 6; chat §6, CHT-1 |
| CHT-21 | offline: S1 has no socket on any instance, B1 sends | B1 → S1 | 200; exactly 1 push, kind `chat_message`, **no inbox row**; title B1's name (or «مستخدم جزلة» / "Jazlah user"), body the first 100 characters, in S1's app language; data `{route: "chat", id: <conversationId>}`; Android `tag` / iOS `thread-id` `chat:<conversationId>`; S1 then gets the message by resync (CHT-23) | **#155 AC1** offline → push; chat D9, §10, CHT-2; K-7 |
| CHT-22 | socket auth on `/rt`: no token; an invalid token; a token that expires while connected; B2 connected with a valid token | B2 | handshake refused for no/invalid token (no error code on the socket; errors are REST only); socket closed when the token expires; B2 receives no event of the B1–S1 conversation | P§2 socket auth; chat §6 |
| CHT-23 | reconnect resync: S1 disconnects, B1 sends 5, S1 reconnects and follows the rule: `GET /v1/customer/chat/unread` + first page of conversations, then `GET …/:id/messages?after=<newest id held>&limit` until a short page, then `GET …/conversations/:id`, then re-send its outbox with the same `clientMessageId`s | S1 | exactly the 5 messages, oldest first, no gap, no duplicate (client keys by `id`, ignores events for ids it holds); missed events are not replayed; read ticks restored from `counterpartReadUpToMessageId` | DoD 6; chat §6, §5.5, CHT-8 |
| CHT-24 | both participants send 20 messages each at once on different instances; page with `?after=` from the first id | B1, S1 | all 40 stored; `?after=` returns each once in `(createdAt, id)` order (server `createdAt`, set under `SELECT … FOR UPDATE`); both clients end with the same order | P§2 ordering; chat §3.2, CHT-8b |
| CHT-25 | image send with someone else's `mediaId`, an unconfirmed one, and one already used by another message | B1 | 400 `VALIDATION_FAILED` on `mediaId`; no message | chat §5.7, CHT-11 |
| CHT-26 | open a **new** conversation on paused L5 / an expired listing; B1 re-opens CHT-01's conversation after L1 expired | B2, B1 | 409 `FEED_LISTING_NOT_AVAILABLE`, no row; B1 gets 200 with the existing conversation (open rules skipped), read-only | chat §5.1 D2; feed §4.6 |
| CHT-27 | L1 expires (or is removed); read and send in the CHT-01 conversation | B1, S1 | 200 reads; `canSend` false, `readOnlyReason` `context_unavailable`, `context.available` false; send → 409 `CONVERSATION_READ_ONLY` `details.reason: "context_unavailable"` | chat D6, §2.1, CHT-10; K-8 |
| CHT-28 | the counterpart is deactivated (D); read and send | B1 | 200 reads; `readOnlyReason` `counterpart_deactivated`; send → 409 `CONVERSATION_READ_ONLY` `details.reason: "counterpart_deactivated"` | chat §2.1, §5.7 |
| CHT-29 | **app in background → push:** S1's app goes to the background (the app closes its socket), B1 sends; S1 taps the push; S1 brings the app back | B1 → S1 | 1 `chat_message` push with the CHT-21 title/body/data; tapping it opens that conversation (`route: "chat"`, `id`); on return, resync shows the message once, no second push, no inbox row, no duplicate bubble | **#155 AC1**; chat §10 (CHT-2), §6; K-7 |
| CHT-30 | push body variants: text over 100 characters; image without caption; image with caption | B1 → S1 (offline) | body = first 100 characters; «📷 صورة» / "📷 Photo"; «📷 {caption}» / "📷 {caption}"; repeated `clientMessageId` sends no second push | chat §10 |
| CHT-31 | validation: text `body` empty after trim / 2,001 characters; caption 2,001; `cursor` and `after` together; `after` or `upToMessageId` not in this conversation | B1 | 400 `VALIDATION_FAILED` (field named); nothing stored | chat §3.2, §5.5, §5.8 |
| CHT-32 | `POST /v1/customer/conversations {contextType: "feed_buy_request"}` directly: by B2 (not a seller); by S1 on the closed request R4 | B2, S1 | 403 `FEED_SELLER_REQUIRED`; 409 `FEED_BUY_REQUEST_CLOSED`; no row | chat §4, §5.1 |
| CHT-33 | outbox retry of a message stored before a block / an expiry / past the rate limit | B1 | 200 with the stored message; no new event or push | chat §5.7, CHT-5 |
| CHT-34 | banned X sends in an existing conversation; B1 sends to X; X lists and reads conversations, then marks read `POST …/:id/read` | X, B1 | X send: 403 `FEED_BANNED`; B1: 200; X's `GET` conversations / messages 200; X's mark-read 200 (allowed, as CHT-14) | chat §9; moderation §5.5; K-11 |
## Reports and transcript (RPT)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| RPT-01 | report listing L4 `POST /v1/customer/reports {targetType: listing, targetId: L4, reason: fraud, note}` | B1 | 201 `{id, number, targetType, targetId, reason, status, createdAt}`; report `open`; `number` from 2001 up; `reportedUser` = X (stored) | FR-FED-06; #152 AC1 (report) |
| RPT-02 | report a buy request (`buy_request`) and conversation CHT-01 (`conversation`); then `targetType: user` | B1 | 201 each, `open`; conversation `reportedUser` = S1 (the other participant), buy request `reportedUser` = its owner; `targetType: user` → 400 `VALIDATION_FAILED` (targets are `listing \| buy_request \| conversation` only) | FR-FED-06; moderation §4, §12 |
| RPT-03 | report the same target twice while the first is `open` / `in_review`; two parallel POSTs; again after the first is closed (RPT-11) | B1 | second call 200 with the same report (same `id`); parallel: one 201 + one 200, one row; after close: 201, a new report | DoD 5; moderation §5.1, §13 |
| RPT-04 | report a conversation the user is not in; an unknown or hidden listing; a bad reason; a 501-char note | B2 | 404 `NOT_FOUND`; 404 `NOT_FOUND`; 400 `VALIDATION_FAILED` (reasons `offensive_content \| fraud \| harassment \| other`); 400 `VALIDATION_FAILED` (note 0–500, empty → null) | DoD 4, 12 |
| RPT-05 | reports queue `GET /v1/admin/feed/reports?status=open&targetType=conversation`; listing reports via `GET /v1/admin/feed/listings?reported=true`; `GET /v1/admin/feed/reports/counts`; detail `GET /v1/admin/feed/reports/:id` | M | 200; RPT-02 conversation report listed `open` with `reporter`, `reportedUser`, `context {type, id, title}`; L4 listed with `openReports` ≥ 1; counts per `targetType` `{open, in_review, closed}`; detail has `note`, `previousReports`, `context.status`, `actions[]`, `allowedActions` `[remove_content, warn, ban, dismiss]` | #150; FR-ADM-11 |
| RPT-06 | transcript of RPT-02's conversation report `GET /v1/admin/feed/reports/:id/transcript`, twice | M | 200 each, oldest first; `{conversationId, participants, items, nextCursor}`; items in chat's message shape, images as private signed URLs (`image {url, expiresAt, contentType}`); **2** audit rows `feed.conversation.transcript_viewed`, entity `conversation`, label `#<number>`, metadata `{reportId, reportNumber, cursor}` | P§3 transcript; #150 AC1 |
| RPT-07 | transcript for a listing report (RPT-01); for an unknown report id | M | 404 `NOT_FOUND` each; no messages; no audit row (there is no admin path to chat messages except through a conversation report) | P§3 "only for a reported conversation"; moderation §13 |
| RPT-08 | transcript, queue, counts, detail or actions without the permission | N | 403 `PERMISSION_DENIED`, `details.permission` `feed` (the playbook's `feed.moderate` is the area `feed`) | P§3; DoD 4 |
| RPT-09 | action `POST /v1/admin/feed/reports/:id/actions {action: remove_content, reasonCode: fraud}` on RPT-01 | M | 200, the detail; report `in_review` (not closed); L4 `removed` with `removedReasonCode`, out of browse at once; X gets `feed_listing_removed` («تم حذف إعلانك «{title}»، افتحه لمعرفة السبب» / "Your post "{title}" was removed. Open it to see why"); reporter not notified; audit `feed.listing.removed` with `reportId`; `allowedActions` no longer has `remove_content`; other `open`/`in_review` reports about L4 whose `reportedUser` is L4's owner X (listing reports on L4, and conversation reports with context L4 against X) → `actioned` with a `closed_by_cascade` action row, no notification; a conversation report in a chat about L4 against someone else stays open (RPT-22) | #150; #151 AC1; #150 AC1 |
| RPT-10 | action `warn`; `warn` again on the same report | M | 200; report `in_review`; the reported user gets `feed_warning` (تنبيه / Warning: «وصلنا بلاغ عن نشاطك في سوق الأعلاف، نرجو الالتزام بشروط الاستخدام» / "We received a report about your activity in the feed marketplace. Please follow the terms of use"); audit `feed.report.warned`; second warn → 409 `REPORT_ACTION_NOT_ALLOWED`, one notification only | #150; #151 AC1 |
| RPT-11 | action `dismiss` on an `open` report; then the transcript of that (dismissed) conversation report | M | 200; report `dismissed`, `closedAt` set; target unchanged; audit `feed.report.dismissed`; transcript still 200 (readable through its report whatever the status) with a new audit row | #150 |
| RPT-12 | any action on an `actioned` / `dismissed` report; `dismiss` on an `in_review` report | M | 409 `REPORT_ACTION_NOT_ALLOWED`, `details {status, action}`; status unchanged | state machine |
| RPT-13 | report own listing L1 / own buy request | S1, B1 | 409 `REPORT_OWN_CONTENT`; no report | moderation §5.1 |
| RPT-14 | a participant sends a message after the report; transcript paged with `limit=1` to the end | M | the later message is absent (only messages up to the report's `createdAt`); one audit row per page, each with its `cursor` | moderation §5.4, §13 |
| RPT-15 | action `close` on the `in_review` report of RPT-09 | M | 200; report `actioned`, `closedAt` set; audit `feed.report.closed`; `allowedActions` empty | moderation §3.2 |
| RPT-16 | action `ban` on an open report about X: first without `note`, then with `note` | M | without note → 400 `VALIDATION_FAILED`, nothing changes; with note → 200; report `actioned`; X banned with `reportId` = this report (as BAN-01); audit `feed.user.banned` with `reportId` | moderation §5.4 |
| RPT-17 | `remove_content` without `reasonCode`; `reasonCode` with `warn`; `remove_content` with `other` and no note | M | 400 `VALIDATION_FAILED` each; nothing changes | DoD 12 |
| RPT-18 | two admins act on the same `open` report at once | M ×2 | one 200; the other 409 `REPORT_ACTION_NOT_ALLOWED` | moderation §3.2 concurrency |
| RPT-19 | `remove_content` when the post was removed via `POST /v1/admin/feed/listings/:id/remove` since the GET | M | 409 `LISTING_ACTION_NOT_ALLOWED` | moderation §5.4 |
| RPT-20 | every `open` / `in_review` report detail | M | `allowedActions` always has `dismiss` (open) or `close` (in_review) | moderation §13 "no report stuck" |
| RPT-21 | conversation report where the reported user is not the post's owner: S1 (owner of L1) reports B1 in their chat about L1; open the admin detail; send `remove_content` | M | detail 200, `allowedActions` has no `remove_content` (offered on a conversation report only when the context post's owner is the reported user); `remove_content` → 409 `REPORT_ACTION_NOT_ALLOWED`; L1 unchanged | moderation.md on #150 (manager-approved change) |
| RPT-22 | removal cascade scope (own setup: L4 `active`, X not banned): open a harassment report against B1 in B1's chat about L4 (reporter X) and a fraud report on L4 (reporter B2); then remove L4 through the fraud report | M | the other reports against X about L4 → `actioned` (`closed_by_cascade`); the harassment report against B1 stays `open`; no notification for the cascade | moderation.md on #150 (manager-approved change) |
## Block (BLK)

Contract: `chat.md` §7. A `UserBlock` (blocker, blocked) blocks the pair both ways, for every context. Block routes are gated by `chat`.

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BLK-01 | block `POST /v1/customer/users/S1/block` | B1 | 200 `{userId, name, blocked: true, blockedAt}`; one `UserBlock` (B1 → S1); both get `chat.conversation {conversationId}` once per conversation of the pair; B1 sees `blockedByMe` true, `readOnlyReason` `blocked_by_me`; S1 sees `blockedMe` true, `blocked_me` | P§3 `UserBlock` in chat; chat §7.1, §6 |
| BLK-02 | block again | B1 | 200 with the first `blockedAt`; still one row | DoD 5; chat §7.1 |
| BLK-03 | blocker sends to the blocked user | B1 | 403 `USER_BLOCKED`, `details.blockedBy: "me"`; no message, no event, no push | **#155 AC2**; chat CHT-3 |
| BLK-04 | blocked user sends to the blocker | S1 | 403 `USER_BLOCKED`, `details.blockedBy: "them"`; nothing stored, no push | **#155 AC2**; chat CHT-3 |
| BLK-05 | either side opens a **new** conversation (another context); B1 re-opens the existing L1 conversation | B1, S1 | new: 403 `USER_BLOCKED` with the right `blockedBy`; existing: 200 with `canSend` false (open rules are skipped for an existing conversation) | P§3 "blocked pair → USER_BLOCKED"; chat §5.1 |
| BLK-06 | read the old history while blocked; `POST …/read` | B1, S1 | 200; messages readable; `canSend` false; B1 `blocked_by_me` («قمت بحظر هذا المستخدم، ولا يمكنك مراسلته.» + «إلغاء الحظر»), S1 `blocked_me` («لا يمكنك إرسال رسائل في هذه المحادثة», blocker not named); read allowed; the conversation stays in both lists | DoD 9; chat §2.1, §5.8, §7 |
| BLK-07 | S1 responds to R3 while blocked (no conversation on it yet) | S1 | 403 `USER_BLOCKED`; signed-in request detail has `canRespond` false and `blockedMe` true | P§3; feed §4.5, §3.6 |
| BLK-08 | unblock `POST /v1/customer/users/S1/unblock`, then send both ways; unblock again | B1 | 200 `{blocked: false, blockedAt: null}`; row gone; `chat.conversation` to both; sends 200 both ways; second unblock 200, no change | P§3; chat §7.2 |
| BLK-09 | block self; block an unknown user | B1 | 409 `CONVERSATION_SELF`; 404 `NOT_FOUND` | DoD 12; chat §7.1 |
| BLK-10 | blocked user's listings in the blocker's browse and detail | B1 | shown in browse (browse filters are only active, not expired, seller not banned and not deactivated); signed-in detail `GET /v1/customer/feed/listings/:id` has `blockedByMe` true, `canChat` false, the Figma blocked state with «إلغاء الحظر» | feed §4.1, §3.3 |
| BLK-11 | mutual block: S1 also blocks B1, then B1 unblocks | B1, S1 | pair stays blocked: B1 sees `blockedMe` true, `readOnlyReason` `blocked_me`; send → 403 `USER_BLOCKED` `blockedBy: "them"` | chat §7.2, §2.1 order |
| BLK-12 | blocks list `GET /v1/customer/blocks` | B1, S1 | 200 page of the users **I** blocked, newest first, each `blocked: true`; S1's list doesn't show B1 (unless BLK-11) | chat §7.3 |
| BLK-13 | S1 offline while blocked, B1's outbox retries a message stored before the block | B1 | 200 stored message; no push to S1 | chat §5.7, §10 |
## Ban (BAN)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BAN-01 | ban X: `POST /v1/admin/feed/users/:id/ban {reason}` (1–500 chars), or report action `ban` (RPT-16). L4 must be `active` (restore it after RPT-09). Setup: B1 opens L4 and sends 1 message before RPT-09 (used by CHT-34, BAN-04, BAN-11) | M | 200, the ban state `{id, name, phone, isFeedSeller, feedBanned: true, feedBannedAt, feedBanReason, bannedBy, reportId}` (`reportId` null on the direct path); L4 status stays `active` but leaves browse, search, near-me at once; L4 public detail → 404 `FEED_LISTING_NOT_FOUND` `details.reason` `seller_banned`; X's buy requests leave the board; X gets `feed_banned` (تم إيقافك / Suspended: «تم إيقافك من سوق الأعلاف: {reason}» / "You've been suspended from the feed marketplace: {reason}"); every other `open`/`in_review` report on X → `actioned` (`closed_by_cascade`, no notification); audit `feed.user.banned`; X's `GET /v1/customer/feed/me` has `feedBanned: true`, seller status `banned` | #150; #151 AC1; **#150 AC1** (audit) |
| BAN-02 | X posts a listing | X | 403 `FEED_BANNED` (before `FEED_SELLER_REQUIRED`); no listing | **#150 AC1** "can't post" |
| BAN-03 | X responds to a buy request | X | 403 `FEED_BANNED`; no conversation | P§3 "can't answer" |
| BAN-04 | X sends a message in an existing conversation; opens a new one | X | 403 `FEED_BANNED` on send and on open; nothing stored; X can still list and read the conversation (200) | **#150 AC1** "can't message"; K-11 |
| BAN-05 | X renews, edits and resumes a listing; then pauses one and deletes one | X | renew / edit / resume → 403 `FEED_BANNED`, no change; pause → 200 `paused`, delete → 200 `deleted` (normal answers, as LST-05 / LST-12) | P§3; K-11 |
| BAN-06 | X browses listings and the board; reads own listings (`GET /my/listings*`), own buy requests (`GET /my/buy-requests*`) and `/feed/me`; posts and edits a buy request; closes one | X | every GET 200; post / edit buy request → 403 `FEED_BANNED`, no request; close → 200 `closed` (normal answer, as BRQ-09) | moderation §5.5; K-11 |
| BAN-07 | banned users list `GET /v1/admin/feed/banned-users?q`; `GET /v1/admin/feed/users/:id/ban` | M | 200; X listed, newest ban first, items = the ban state; `q` matches name or mobile; the user state endpoint returns the same body | #151 |
| BAN-08 | unban `POST /v1/admin/feed/users/:id/unban {}` | M | 200; `feedBanned` false, `feedBannedAt`/`feedBanReason`/`bannedBy`/`reportId` null; X can post and send again; L4 back in browse if still `active`; a post removed one by one stays `removed`; closed reports stay closed; X gets `feed_unbanned` («تم رفع الإيقاف، تقدر تستخدم سوق الأعلاف من جديد» / "Your suspension was lifted. You can use the feed marketplace again"); audit `feed.user.unbanned` | #150; #151 AC1 |
| BAN-09 | ban X again while banned; unban a user who isn't banned | M | 409 `FEED_BAN_UNCHANGED`, `details.feedBanned`; no notification | moderation §5.5 |
| BAN-10 | ban an unknown user, a vendor user (V); ban with an empty or 501-char reason | M | 404 `NOT_FOUND`; 404 `NOT_FOUND`; 400 `VALIDATION_FAILED` | moderation §5.5 |
| BAN-11 | while X is banned, B1 reads and sends in B1's conversation with X | B1 | 200 on reads and on send (chat send is always 200); only X can't send | moderation §5.5 "the other side" |
| BAN-12 | while banned, X reports a listing | X | 201; report `open` (a banned reporter can still report; a report is not on the K-11 list) | moderation §5.1; K-11 |
| BAN-13 | a banned buyer (not a seller) posts a buy request and opens a conversation | B3 | 403 `FEED_BANNED` each; B3's GETs (own requests, conversations, browse) 200 | moderation §13 "banned seller and banned buyer"; K-11 |
| BAN-14 | approve a pending application of a banned user (B3 applies in setup before its ban; M approves after BAN-13) | M | 200; `approved`, `isFeedSeller` true, still `feedBanned`; posting → 403 `FEED_BANNED` until unban | moderation §5.2; K-11 |
| BAN-15 | banned B5 applies to sell | B5 | 403 `FEED_BANNED`; no application; `/feed/me` 200 with `sellerStatus` `banned` | feed.md §4.3; K-11 |
## Flags off (FLG)

Every off answer is **404** `FEATURE_DISABLED` with `details.feature` naming the flag that is off (feed §1, chat §1, moderation §2).

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| FLG-01 | `feed` off: every `/v1/public/feed/*` and `/v1/customer/feed/*` route (types, cities, browse, detail, board, `me`, apply, my listings CRUD, renew, pause, my buy requests, close, respond); listing/buy-request reports `POST /v1/customer/reports`; upload tickets `POST /v1/customer/media/uploads` with purpose `feed.listing-image` or `feed.seller-document` | B1, S1 | 404 `FEATURE_DISABLED`, `details.feature: "feed"`, before body validation; no state change (no media row, no storage call for the uploads, #975) | DoD 3; feed §1; moderation §2 |
| FLG-02 | `feed` off: admin applications, listings, buy requests, reports, transcript, bans (moderation §5.2–§5.5); admin `/v1/admin/feed/types*` and `/v1/admin/feed/settings` | M | moderation routes 404 `FEATURE_DISABLED` `feed`; types and settings stay open (200) | DoD 3; feed §1; moderation §2 |
| FLG-03 | `feed` off, `chat` on: open a new conversation; respond; read, send, read receipt and list in an existing feed conversation | B1, S1 | open 404 `FEATURE_DISABLED` `feature: "feed"`; respond 404 `FEATURE_DISABLED` `feed` (route); existing conversations still read and send (200) | DoD 3; chat §1, CHT-6 |
| FLG-04 | `chat` off: open, list, detail, messages (both modes), one message, send, read, `GET /v1/customer/chat/unread`, block, unblock, blocks list, `chat.image` upload | B1 | 404 `FEATURE_DISABLED`, `details.feature: "chat"` on each; no state change | DoD 3; chat §1, §8 |
| FLG-05 | `chat` off: socket on `/rt` while the other side's messages are seeded / a read happens | S1 | no `chat.message`, `chat.read` or `chat.conversation` event; no `chat_message` push. The contract gates events, not the connection (the shared gateway keeps order events) | DoD 3 "no socket events"; chat §1, §6, §14 |
| FLG-06 | `chat` off, `feed` on: respond to a buy request; "Chat with seller" (`POST /v1/customer/conversations`) | S1, B1 | respond 404 `FEATURE_DISABLED` `feature: "chat"`; open 404 `FEATURE_DISABLED` `chat`; no conversation, no `responsesCount` change, no push | DoD 3; feed §1, §12 |
| FLG-07 | `chat` off: block/unblock; report a conversation; admin transcript | B1, M | block/unblock 404 `FEATURE_DISABLED` `chat`; conversation report 404 `FEATURE_DISABLED` `chat`; transcript 404 `FEATURE_DISABLED` `chat`; the admin reports queue still lists older conversation reports and can close them | DoD 3; chat §7; moderation §2 |
| FLG-08 | both off: every route of FLG-01 and FLG-04 | B1 | 404 `FEATURE_DISABLED` on each; open names `chat` (checked first); respond names `feed` (route flag first) | DoD 3; chat §1; feed §4.5 |
| FLG-09 | `GET /v1/public/settings/client` per combination | — | 200; `features.feed` / `features.chat` match the flags; no other new key | DoD 3; chat §1, §14; feed §10 |
| FLG-10 | jobs with `feed` off: `feed-expiry` (every 5 min) and `feed-expiring-soon` (every 15 min) | job | expiry still runs and writes `expired`; no `feed_listing_expired` / `feed_listing_expiring` push while off; `feed-expiring-soon` claims nothing while off, so a listing still inside its 48 h window gets its one warning after the flag goes back on (#975) | DoD 3; feed §1, §7 |
| FLG-11 | flags back on | B1 | all data back unchanged (listings, conversations, unread counts) | the flag hides, it doesn't delete |
## Roles and ownership (ROL)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| ROL-01 | get / edit / pause / resume / renew / delete S1's listing on `/v1/customer/feed/my/listings/:id*` | X (approved seller, before BAN-01) | 404 `NOT_FOUND`; listing unchanged | DoD 4 |
| ROL-02 | get / edit / close B1's buy request R1 on `/v1/customer/feed/my/buy-requests/:id*` | S1 | 404 `NOT_FOUND`; request unchanged | DoD 4 |
| ROL-03 | another user's conversation (see CHT-17) | B2 | 404 `NOT_FOUND` | DoD 4 |
| ROL-04 | customer feed routes as a vendor | V | 403 `FORBIDDEN` | DoD 4 wrong role |
| ROL-05 | admin feed routes as a customer | B1 | 403 `FORBIDDEN` | DoD 4 |
| ROL-06 | admin feed routes as staff without the area `feed` | N | 403 `PERMISSION_DENIED`, `details.permission` `feed` | DoD 4 |
| ROL-07 | deactivated D: post, renew, respond, open, send, report, block; then browse, the board and the public details of D's listing L6 and of a buy request of D; then reactivate D and read them again | D; B1 | 403 `ACCOUNT_DISABLED`; while deactivated, L6 and D's buy requests are not in browse or the board, public detail → 404 `FEED_LISTING_NOT_FOUND` / 404 `FEED_BUY_REQUEST_NOT_FOUND`; status unchanged; after reactivation they are back in browse and the board and the details answer 200 | DoD 4; O-6 |
| ROL-08 | non-approved user posts a listing (SEL-06, SEL-10 for the e2e) | B1 | 403 `FEED_SELLER_REQUIRED`; no listing | **#149 AC1** |
| ROL-09 | any `/v1/customer/feed/my/listings*` route as a non-seller, including S1's listing id | B2 | 403 `FEED_SELLER_REQUIRED` (runs before the ownership check) | feed §4.4 |
| ROL-10 | B1's conversation with D after D is deactivated | B1 | 200; `canSend` false, `readOnlyReason` `counterpart_deactivated` («هذا الحساب غير متاح»); send → 409 `CONVERSATION_READ_ONLY` | chat D6; DoD 4 |
## No payments (NOP)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| NOP-01 | count `orders`, `payments`, ledger rows, wallet movements, commission/finance rows before and after the whole suite | suite | unchanged counts | P§3 no payments |
| NOP-02 | listing, detail, owner, buy-request and conversation `context` responses | B1 | `priceHalalasPerUnit` as entered (2,500 for L1); buy requests carry only the optional `budgetHalalasPerUnit`; `pricePerKgHalalas` is the only derived price (D-2); no VAT, fee, total or commission field | P§3 prices |
| NOP-03 | no "buy", cart or checkout entry on feed screens (mobile) | B1 | none; L1 shown as «25.00 ر.س / بالة 20 كجم» with «السعر حسب البائع» / "Price set by the seller" and no VAT line; the post form's price helper reads «السعر الذي تبيع به الوحدة» / "Your price per unit" (not Figma's «بدون ضريبة») | P§3; feed.md D-12 |
## 1.0 compatibility (CMP)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| CMP-01 | every endpoint 1.0 calls (`part-1-contract.e2e-spec.ts`), flags off | C10 | identical to develop before Part 4, apart from `features.feed` and `features.chat` (false) in `GET /v1/public/settings/client`; `isFeedSeller` / `feedBanned` are in **no** 1.0 response (profile unchanged) | DoD 10; chat §14; feed §10; moderation §11 |
| CMP-02 | same with flags on | C10 | no new enum value in any field 1.0 parses; nothing new to see; 1.0 socket on `/rt` keeps getting order events, `chat.*` events (customer rooms only) are ignored | DoD 10; chat §14 |
| CMP-03 | the same account used on 1.1 (seller/requester/chat) also signed in on a 1.0 device: gets a chat message, a `feed_buy_request_responded`, a `feed_banned` | C10 | chat: push only (route `chat`), no inbox row; 1.0 ignores the unknown route (no crash, opens nothing). Feed/moderation kinds: inbox row with a new route (`feed_listing`, `feed_buy_request`, `feed_seller`, `feed`), which 1.0 maps to "no link" (`unknownDefaultOpenApi`); the inbox list renders. The kind parses too: in 1.0 `NotificationResponseDto.type` is a `String` and `NotificationDataDto.route` has `unknownEnumValue`. On 1.0 the row text shows, a tap opens nothing (only `order` navigates; `push_routing` returns null otherwise), and nothing crashes (O-7) | DoD 10 (risk: new inbox types); chat §14; feed §10; moderation §11 |
## Dashboard `/admin/feed` (DSH, FED-DSH-1, staging)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| DSH-01 | seller applications (no Figma frame; existing list/detail pattern): filter by status, search `q` (name, mobile, business name), detail, approve, reject with a reason code | M | rows show applicant name, phone, business name, CR number (`crNumber`, optional), city (free text), created time, status, decided by; `pending` first; reject offers the 4 codes (`incomplete_info`, `invalid_registration`, `not_feed_business`, `other`; note required with `other`) in AR/EN; statuses as SEL-07/09; buttons follow `allowedActions`; 409 `SELLER_APPLICATION_NOT_PENDING` shows its message; the page re-reads after each action | #151; #151 AC1; DoD 8; K-2; K-3 |
| DSH-02 | «إشراف الإعلانات» (131-44649): tabs «بانتظار المراجعة (n)» (built: listings with `reported=true`, `n` = `counts.reported`) / «منشورة» / «مرفوضة ومحظورة», filters type, city, `q`, dates; detail, remove with a reason code, restore | M | tab counts from `/listings/counts` (fixed whatever the filters); cards show title, type, seller, price per unit, unit, city, image, published / expires; badges منشور / موقوف / منتهي / مُبلّغ عنه (before the status badge) / محذوف / محظور; detail shows description, images (`{mediaId, url}`), `quantity`, the unit label from the unit code («بالة»), removed by, reason and note, newest 20 reports; removal offers the 6 codes; actions as LST-14; no «قيد المراجعة» badge | #151; DoD 9; K-4; K-9 |
| DSH-03 | «بلاغات المحادثات» (131-46679) tabs جديدة / قيد المعالجة / مغلقة; «تفاصيل البلاغ» (131-48056): context, transcript, remove / warn / ban / dismiss-or-close | M | as RPT-05…20; rows show number, reason, «A مع B» (reporter with reported user), context title, time; detail shows note (when set), «بلاغات سابقة» (`previousReports`), «الإعلان محذوف» from `context.status`, actions history oldest first; buttons only from `allowedActions`; the 4th button reads «تجاهل البلاغ» while `open` and «إغلاق البلاغ» while `in_review`; ban asks for a note; transcript only on conversation reports, with the notice «الرسائل ظاهرة لك لأن المحادثة مُبلّغ عنها، ويُسجل هذا الاطلاع»; images open via signed URL | #151; P§3 |
| DSH-04 | banned users list (no Figma frame; existing list pattern), search by name or mobile, «رفع الإيقاف» per row | M | rows show name, phone, ban time, reason, banned by; as BAN-07/08 | #151 |
| DSH-05 | feed types: add, rename (AR/EN), reorder, hide | M | as BRW-08/09; pages stay open with `feed` off | #151; P§3 |
| DSH-06 | AR and EN, RTL | M | every string in both languages (statuses, reasons, codes per moderation §3); RTL layout, nothing clipped; Arabic plurals | DoD 7 |
| DSH-07 | times | M | Riyadh time as «2:00 م» (never ISO); relative «منذ 5 دقائق» from the one shared formatter; date filters are Riyadh days | DoD 7 |
| DSH-08 | loading, empty, error, offline states on each tab | M | each state shown, as in Figma | DoD 8 |
| DSH-09 | staff without the area `feed`; `feed` off | N, M | no area: `/admin/feed` nav and counts hidden, direct URL shows the no-access state; `feed` off: «إشراف الإعلانات» and «بلاغات المحادثات» with counts and badges hidden, only the types and settings pages remain; the staff-role editor shows the area as «سوق الأعلاف / Feed marketplace» | DoD 3, 4 |
| DSH-10 | dashboard e2e | CI | uses `follow()` | DoD 12 |
| DSH-11 | buy requests list and detail (no Figma frame; existing patterns): filters, remove with a reason code, restore | M | counts `{reported, open, closed, expired, removed}`; rows show type, owner, quantity, unit, city, times; detail shows `notes` (no `title` / `description` fields) and `expiresAt` within 14 days (`buyRequestDays`); badges as listings (`open` = منشور, `closed` = مغلق); buttons from `allowedActions` | #151; moderation §5.3; K-5 |
## Mobile feed (MOB, FED-MOB-1, staging)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| MOB-01 | full seller + buyer journey: apply → admin approves → post L1 with photos and a map point → B1 finds it nearby → «ابدأ محادثة» (`POST /v1/customer/conversations {contextType: "feed_listing", contextId}`) → chat → B1 reports the listing → admin acts | S2, B1, M | each step's status as SEL/LST/CHT/RPT rows | **#152 AC1** |
| MOB-02 | feed home: type chips (`GET /v1/public/feed/types`), «إعلانات قريبة منك» (`sort=nearest&limit=3`), newest, «طلبات شراء» (board `limit=2`); filters type, city (from `GET /v1/public/feed/cities`), price, delivery; «عرض 24 إعلانًا» from `totalCount` | B1 | results match BRW rows; pagination loads more | #152; FR-FED-03 |
| MOB-03 | listing detail: gallery, price per unit and per kg («1.90 ﷼ للكجم» when `pricePerKgHalalas` is set), delivery availability, seller card (initials, no avatar; «بائع معتمد» badge always; «عضو منذ مارس 2026» from `sellerSince`), «اتصال» (signed in only, `seller.phone`), «ابدأ محادثة» only when `canChat`, report | B1 | as BRW-11, NOP-03 | #152; feed.md D-11 |
| MOB-04 | seller tools: application status, «إعلاناتي» tabs «منشورة / متوقفة / منتهية / محذوفة من الإدارة» with `listingCounts`; buttons only from `allowedActions` (pause, resume, renew, delete, edit); «N مشاهدة» and «محادثة واحدة» / «6 محادثات»; a removed listing shows the reason label and note | S1 | as LST rows; the screen re-reads after each action; the `feed_listing_expiring` / `feed_listing_expired` push (route `feed_listing`) opens the owner listing in «إعلاناتي» | #152; DoD 8; D-1, D-10 |
| MOB-05 | buy requests: post (number + unit chips), «طلباتي», the board card «مطلوب 5 طن برسيم» with the first name or «عميل جزلة», «رد واحد / 3 ردود»; «أرسل عرضك» as a seller (respond, then `openConversation(contextType, contextId)`); the `feed_buy_request_responded` push opens «طلباتي» › the request | B1, S1 | as BRQ rows | #152; P§1; D-4 |
| MOB-06 | removed / deleted / expired / paused listing opened from a chat or a push | B1 | «تفاصيل الإعلان · محذوف» for `removed`/`deleted`, «الإعلان غير متاح» for `expired`/`paused` (from `details.reason`), never an error screen | DoD 9 |
| MOB-07 | `sellerStatus` `none`, `pending`, `rejected`, `banned` user taps «انشر إعلانك» | B2, S3, S2, X | «طلب التسجيل كبائع» form / «… · قيد المراجعة» / «… · مرفوض» with the reason label, the note and «قدّم مرة أخرى» / «… · محظور» (post and respond hidden); not an error | DoD 4, 9 |
| MOB-08 | AR/EN, RTL, «2:00 م», «منذ 5 دقائق», plurals (units «بالة 20 كجم», «5 طن», «200 كيس»; listing, conversation and response counts) | B1 | DoD 7 rules hold | DoD 7 |
| MOB-09 | loading, empty, error, offline states | B1 | each state shown | DoD 8 |
| MOB-10 | `feed` off | B1 | no «سوق الأعلاف» tile or tab, no «إعلاناتي», no «طلبات الشراء», no badge or count; a feed deep link opens the home screen | DoD 3; feed.md §1 |
| MOB-11 | a signed-out user browses, opens a listing and a request, then taps «ابدأ محادثة», «أرسل عرضك» or «انشر إعلانك» | — | browse and detail work with no sign-in (no «اتصال»); each tap goes to sign-in, no error | Q-1; feed.md conventions |
| MOB-12 | listing detail of a seller I blocked (`blockedByMe`) and of one who blocked me (`blockedMe`) | B1 | the Figma blocked state with «إلغاء الحظر» when `blockedByMe`; no «ابدأ محادثة» in either case (`canChat` false) | DoD 9; feed.md §3.3 |
| MOB-13 | Figma states not built: «إعلاناتي» tabs «قيد المراجعة / مرفوضة» | — | absent from the app and listed in `docs/frontend/not-built-yet.md` | DoD 8; feed.md D-1 |

### Staging results (MOB-01, #152 AC1)

Run on 2026-12-27 against the staging API at develop `3d6e2848`, the last commit that touches `services/api`. The later commits up to `3089eda8` change no API code. Result: **PASS**. All 8 steps passed, with 18 of 18 checks. The test accounts were the staging review accounts: the customer account as the seller, and the vendor account signed in to the customer app as the buyer. A feed ban applies only to customers without staff access (moderation contract §5.5).

| Step | What ran | Result |
|---|---|---|
| 1 | Turn `feed` and `chat` on for the run (both were off) | PASS |
| 2 | The seller applies and the admin approves (SEL rows) | PASS |
| 3 | The seller posts a listing. Owner actions are edit, pause, renew and delete. The buyer finds the listing and `canChat` is true (LST, BRW rows) | PASS |
| 4 | The buyer and the seller chat. Both see the conversation and its messages (CHT rows) | PASS |
| 5 | The buyer posts a buy request and the seller responds. The context filter returns the response chat (BRQ rows) | PASS |
| 6 | The buyer reports the listing. The admin removes it and bans the seller (RPT, LST-14, BAN-01) | PASS |
| 7 | Removed and banned states: the owner sees the removal reason. The banned seller can't post (`FEED_BANNED`), can't send, can't respond, and sees the chat read-only (`feed_banned`). The seller is still a seller, is in the banned list, and the report is `actioned` (BAN rows) | PASS |
| 8 | Cleanup: the seller is unbanned and the buy request is closed. Both flags are back off (checked) | PASS |

Not checked on staging:
- **The "seller responded" push and inbox notice.** Staging runs with `QUEUE_WORKERS_ENABLED=false`, so no notices are sent there. The e2e journey BRQ-04 and the #1012 unit tests cover it.
- **The dashboard screen.** Moderation went through the admin API, not the browser. The `/admin/feed` screen was checked in local QA rounds r1 to r3 (DSH rows).
## Mobile chat (CMB, CHT-MOB-1, staging)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| CMB-01 | conversations list: context thumbnail, last message (an image without caption shows «📷 صورة» / "📷 Photo"), unread badge | S1 | matches CHT-13; badge from `GET /v1/customer/chat/unread`, clears after reading | #156; chat §3.1, §5.4 |
| CMB-02 | send text: optimistic bubble, then swapped for the real one by `clientMessageId`; incoming arrives live | B1, S1 | as CHT-06/20 | #156; chat §3.2 |
| CMB-03 | go offline, send 3 messages, reconnect | B1 | queued, then re-sent on reconnect with the same `clientMessageId`s, once each, or marked failed with retry; after reconnect the app resyncs (CHT-23) | **#156 AC1**; DoD 5; chat §6 |
| CMB-04 | retry a failed message | B1 | sent once; no duplicate on either side | #156; CHT-08 |
| CMB-05 | image from camera and gallery; reopen it after 5 minutes (signed URL expired) | B1 | sent and shown; opens full-size; after expiry the app re-reads `GET …/messages/:messageId` and the image still loads | #156; CHT-09; chat §8 |
| CMB-06 | read receipts and older-page pagination | B1 | ✓ «تم الإرسال» / "Sent", then ✓✓ «تمت القراءة» / "Read" after CHT-14; older pages load with no gaps | #156; chat §2.2 |
| CMB-07 | report and block from the chat menu | B1 | as RPT-02, BLK-01; blocker sees «قمت بحظر هذا المستخدم، ولا يمكنك مراسلته.» + «إلغاء الحظر», the other side «لا يمكنك إرسال رسائل في هذه المحادثة»; input disabled, not an error | #156; DoD 9; chat §2.1 |
| CMB-08 | push deep link (app killed, background, foreground) | S1 | opens the right conversation (`route: "chat"`, `id`) | #156; CHT-21 |
| CMB-09 | AR/EN, RTL bubbles, «2:00 م», «منذ 5 دقائق» | B1 | DoD 7 rules hold | DoD 7 |
| CMB-10 | loading, empty, error, offline states | B1 | each state shown | DoD 8 |
| CMB-11 | `chat` off; `feed` off with `chat` on | B1 | chat off: no chat tab, "Chat with seller" / "Respond", unread badge or counts; feed off: no open buttons, existing chats still open | DoD 3; chat §1 |
| CMB-12 | app in background: B1 sends; S1 sees the push (B1's name, message text) and taps it; then returns to the app normally | S1 | the push opens that conversation with the message shown once; no duplicate bubble, no second notification for it | **#155 AC1**; CHT-29 |
| CMB-13 | read-only states: listing expired/removed/deleted, buy request closed, counterpart deactivated | B1 | «هذا الإعلان لم يعد متاحًا. المحادثة للقراءة فقط.» / «هذا الطلب لم يعد متاحًا. المحادثة للقراءة فقط.» / «هذا الحساب غير متاح» (and EN); history readable, input disabled; a deleted listing shows the "removed" card | DoD 9; chat §2.1; CHT-27/28; K-6; K-8 |
| CMB-14 | counterpart without a name | B1 | «مستخدم جزلة» / "Jazlah user" with initials or a placeholder (no avatar) | chat §3.1 |
| CMB-15 | live order tracking on the shared socket (#943 moves orders and chat onto one socket that closes in the background): C10 opens an order's detail, then the orders list; sends the app to the background, the order's vendor moves its status, C10 returns; then C10 stays in the app past the 15-minute access token expiry and the vendor moves the status again | C10 | after resume, the detail and the list show the new status live, with no pull-to-refresh and no app restart; after the token expiry, the socket reconnects with the refreshed token (one authenticated read refreshes it) and the next status change shows live too; no duplicate rows, no error banner; the same with `chat` off | 1.0 order tracking unchanged; #943 shared socket |
## Coverage

### Acceptance criteria

| Issue | Acceptance criterion | Rows |
|---|---|---|
| #147 | epic, no AC of its own (SRS FR-FED-01, 02, 03, 05, 06, FR-ADM-11) | FR-FED-01: SEL-01…13; FR-FED-02: LST-01, BRW-11; FR-FED-03: BRW-01…07; FR-FED-05: BRQ-01…11; FR-FED-06: RPT-01…12, BLK-01…10; FR-ADM-11: SEL-07/09, RPT-05, DSH-01…05 |
| #149 AC1 | e2e: a non-approved user can't post | SEL-06, SEL-10, ROL-08, ROL-09 (renew), BRQ-06 (respond) |
| #149 AC1 | "nearest" sort returns by distance | BRW-02 |
| #149 AC2 | expired listings disappear from browse | LST-09, LST-10 |
| #150 AC1 | banned users can't post or message | BAN-02, BAN-04 (also BAN-03, BRQ-07) |
| #150 AC1 | actions appear in the audit log | SEL-07, SEL-09, LST-14, RPT-06, RPT-09…11, BAN-01, BAN-08 |
| #151 AC1 | every action notifies the affected user where relevant | SEL-07, SEL-09, LST-14, RPT-09, RPT-10, BAN-01, BAN-08, DSH-01 (texts in the rows) |
| #152 AC1 | complete seller and buyer journey on staging, including a report | MOB-01 |
| #154 | epic, no AC of its own (SRS FR-FED-04) | CHT-01…17, CHT-20…34, CMB-01…15 |
| #155 AC1 | socket e2e: message to the other participant in < 1 s; offline → push | CHT-20, CHT-21 |
| #155 AC2 | blocked users can't message each other | BLK-03, BLK-04 |
| #156 AC1 | messages sent offline are queued and sent on reconnect, or marked failed | CMB-03, CMB-04 |

Every AC has at least one row. No AC is uncovered. No row has an `OPEN:` cell.

### Definition of Done lines (playbook §5)

| DoD | Line | Rows |
|---|---|---|
| 1 | action answer = GET | every POST/PATCH row (rule in "How to read") |
| 2 | no placeholder fields | checked on every response; no dedicated row (reviewer check) |
| 3 | flag off | FLG-01…11, DSH-09, MOB-10, CMB-11 |
| 4 | roles and ownership | ROL-01…10, SEL-06/10, LST-17, BRQ-06/07/15, CHT-17, RPT-08, MOB-07 |
| 5 | idempotent and concurrent | SEL-03/04, LST-02, BRQ-02/05, CHT-02/08, RPT-03, BLK-02, CMB-03/04 |
| 6 | realtime | CHT-20…24 |
| 7 | AR/EN, times, RTL | DSH-06/07, MOB-08, CMB-09 |
| 8 | client states, re-read | DSH-01/08, MOB-04/09, CMB-10 |
| 9 | removed/blocked content states | LST-12/13, BRW-12, BLK-06, MOB-06/07, CMB-07, DSH-02 |
| 10 | 1.0 compat | CMP-01…03 |
| 11 | docs in the same PR | not a test row (PR review) |
| 12 | tests | every row; DSH-10 for `follow()` |

### Playbook §3 decisions

| Decision | Rows |
|---|---|
| no payments | NOP-01…03 |
| phone numbers and links allowed | CHT-07 |
| sellers approved by admin, CR optional | SEL-01…13 |
| feed types seed, hidden type readable | test data, BRW-08/09 |
| seller price, no VAT | NOP-02/03 |
| listing life 30 days, renew, expire, expiring-soon push | LST-01, 07…11 |
| chat 1:1, per pair + context, images, receipts, 30/min, push | CHT-01…17, CHT-20…34 |
| `UserBlock` → `USER_BLOCKED` | BLK-01…10 |
| ban | BAN-01…15 |
| transcript only when reported, `feed.moderate`, audited | RPT-06…08 |
| flags `feed`, `chat` | FLG-01…11 |

## Decided by the manager (2026-12-25)

The manager decided every open question and contract conflict. The rows expect exactly these decisions.

| # | Decision | Rows changed |
|---|---|---|
| O-1 | A repeated post with the same `Idempotency-Key` and body → 200 with the stored listing; the first call is 201. | LST-02 |
| O-2 | An unknown, well-formed `typeId` → 400 `VALIDATION_FAILED` on `typeId`. | LST-03 |
| O-4 | A bad `chat.image` is refused with the media module's existing codes, no new code: wrong type → 415 `MEDIA_CONTENT_TYPE_NOT_ALLOWED` at the ticket request; over 10 MB → refused by the storage, or 422 `MEDIA_UPLOAD_REJECTED` `reason: "TOO_LARGE"` at confirm; wrong real content → 422 `MEDIA_UPLOAD_REJECTED` (`TYPE_NOT_ALLOWED` / `CONTENT_TYPE_MISMATCH`). Source: `services/api/src/modules/media/media.service.ts`, `media-operation-descriptions.constants.ts`. | CHT-11 |
| O-6 | A deactivated seller's listings and buy requests leave browse and the board (public detail 404 `FEED_LISTING_NOT_FOUND` / `FEED_BUY_REQUEST_NOT_FOUND`) and come back when the user is reactivated. | ROL-07 (reactivate step added), BLK-10 |
| K-1 | `GET /v1/customer/feed/me` is feed.md's shape (`sellerStatus`, `application`, `listingCounts`, `maxActiveListings`) plus `feedBanned`. | SEL-13 (BAN-01, BAN-15 already read it) |
| K-2 | Approving or rejecting a decided application, including a repeated approve → 409 `SELLER_APPLICATION_NOT_PENDING`. | SEL-12, DSH-01 |
| K-3 | Feed's names: `crNumber`, city free text, no `cityId`. | SEL-02, DSH-01 |
| K-4 | Feed's names for admin listing fields: `quantity`, `images` `{mediaId, url}`, unit code. | LST-14, DSH-02 |
| K-5 | Buy request life 14 days (`buyRequestDays`), field `notes`. | BRQ-01, DSH-11 |
| K-6 | A deleted context shows the "removed" card in chat. | LST-13, CMB-13 |
| K-7 | Chat sends a push only, no inbox row. | CHT-21, CHT-29 |
| K-8 | A conversation whose context is unavailable is read-only; send → 409 `CONVERSATION_READ_ONLY`. | LST-13, CMB-13 (BRQ-09, CHT-27 already) |
| K-9 | The admin tab «بانتظار المراجعة» is built: reported listings (`reported=true`, `n` = `counts.reported`). | DSH-02 |
| K-10 | Feed's codes everywhere, chat open included: 404 `FEED_LISTING_NOT_FOUND` / 404 `FEED_BUY_REQUEST_NOT_FOUND`. | LST-13, CHT-05 |
| O-7 | The 1.0 app parses an unknown notification kind and route (checked by API-2 on tag v1.0.0: `NotificationResponseDto.type` is a `String`, `NotificationDataDto.route` has `unknownEnumValue`). 1.0 shows the row text and opens nothing: only `order` navigates from the inbox, and `push_routing` returns null otherwise. Recorded in feed.md §10 by #149. | CMP-03 |
| RPT-04 | A report on an unknown or hidden target keeps moderation's generic 404 `NOT_FOUND` (a target can be a listing, a buy request or a conversation); K-10 covers only the feed and chat open paths. | RPT-04 (unchanged) |
| K-11 | 403 `FEED_BANNED` only on writes that show content to others: apply, create / edit / renew / resume a listing, create / edit a buy request, respond, open a chat, send a message. Pause, delete (listing), close (buy request) and mark-read stay allowed with their normal answers. Every GET is 200. | BAN-04, BAN-05, BAN-06, BAN-12, BAN-13, BAN-14, BAN-15 (new), BRQ-07, CHT-34; actor B5 added |

**Settled by the contracts (no action):** browse is public (Q-1, manager 2026-12-25); the playbook's `feed.moderate` is the staff area `feed` (`details.permission: "feed"`); the issue's room `chat:{id}` is `user:{userId}` on `/rt`; realtime CI runs on at least 2 API instances (chat.md §6); moderation §5.5 also bars a banned user from buy requests and opening a conversation, beyond the playbook's list.
