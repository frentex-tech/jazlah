# Feed marketplace and chat test plan (Part 4, DRAFT)

The journeys for v1.1 Part 4 are the feed (animal fodder) marketplace, epic #147 (#149 FED-API-1, #150 FED-API-2, #151 FED-DSH-1, #152 FED-MOB-1), and in-app 1:1 chat, epic #154 (#155 CHT-API-1, #156 CHT-MOB-1). Each row gives the expected HTTP status and the resulting entity status after the step. Each API row will be one automated test in `services/api/test/journeys/`, named by its id. Rows in the UI sections are checks on staging. The working rules and the Definition of Done are in the Part 4 playbook (`docs/delivery/v11-part4-playbook.md`, §3 decisions, §5 DoD).

**Status of this draft:** it is written from the playbook and the issue bodies, before the contracts are merged. Every path, error code, field name, settings key, job time or status that those inputs do not give is written `TBD-C`. Fill each one from `docs/contracts/v11-part4/feed.md`, `chat.md` and `moderation.md` once they merge. Do not treat a `TBD-C` cell as passing.

## How to read this plan

- **Source of truth.** Playbook §3 ("Decisions already made") and §5 (DoD) are binding. The issue bodies give the scope and the acceptance criteria (AC). The contracts, once merged, give paths, codes and payloads, and they replace every `TBD-C` below.
- **Names the playbook fixes** (usable now): flags `feed` and `chat`; error codes `FEATURE_DISABLED`, `USER_BLOCKED`; fields `user.isFeedSeller`, `user.feedBanned`, `priceHalalasPerUnit`; permission `feed.moderate`; setting `chat.allowPhoneNumbers = true`; entities `FeedSellerApplication`, `FeedType`, `FeedListing`, `FeedBuyRequest`, `Conversation`, `Message`, `UserBlock`, `Report`.
- **Statuses from the issue bodies** (confirm in the contracts):
  - `FeedSellerApplication.status`: `pending | approved | rejected`.
  - `FeedListing.status`: `active | paused | expired | removed`; `expiresAt` = 30 days, renewable.
  - `FeedBuyRequest.status`: `open | closed | expired`.
  - `Report.status`: `open | actioned | dismissed`; `targetType` `listing | buy_request | conversation | user`; `reason` `spam | fraud | abuse | prohibited | other`.
  - `Conversation.contextType`: `feed_listing | feed_buy_request`. `Message.type`: `text | image`; `readAt` null until read.
- **Paths from the issue bodies** (confirm in the contracts; all under `/v1`): `GET /v1/public/feed/listings?type&city&priceMin&priceMax&near=lat,lng&sort=nearest|newest|price`; `POST /v1/customer/feed/buy-requests/:id/respond`; `POST /v1/customer/conversations {contextType, contextId}`; `GET …/conversations/:id/messages?before=`; `POST …/conversations/:id/messages`; `POST …/conversations/:id/read`; `POST /v1/customer/reports`; `POST /v1/customer/users/:id/block|unblock`. Socket events `chat.message`, `chat.read` in room `chat:{id}`. Every other path is `TBD-C`.
- **HTTP status shorthand.** `201` = a create, `200` = any other success, as in the Part 3 contracts; the Part 4 contracts confirm. Existing codes reused from earlier parts: 400 `VALIDATION_FAILED`, 403 `FORBIDDEN` (wrong audience), 403 `PERMISSION_DENIED` (staff without the permission), 403 `ACCOUNT_DISABLED` (deactivated customer), 404 `NOT_FOUND`.
- **No payments (playbook §3).** Nothing in this plan creates an order, payment, commission, ledger row or wallet movement. NOP rows assert this. The price is the seller's `priceHalalasPerUnit` (integer halalas), shown as entered: no VAT math, no fee.
- **Action answer = GET (DoD 1).** After every POST/PATCH in this plan, the next GET (for every audience that can read it) returns the same body. This is checked on every row; it is not repeated in each cell.
- **Frozen time.** Same `FixedClock` on `CLOCK` as `docs/qa/scheduling-test-plan.md`. D0 = **2027-03-10 09:00** Riyadh (UTC+3). Jobs (listing expiry, expiring-soon push, buy request expiry) run by calling their use case at the frozen time. Job names and times: `TBD-C`.
- **Browse is public (manager, 2026-12-25, Q-1).** `GET /v1/public/feed/listings` and the listing detail need no sign-in, like the 1.0 catalog. Signing in is needed to apply as a seller, post a listing, post a buy request, respond, chat, report and block. The playbook line "anyone signed in can browse" means signed-in users can do everything else. The feed contract states this; BRW-10 tests it.

## Environments and flags

| Environment | `feed` | `chat` | Notes |
|---|---|---|---|
| CI e2e | on (FLG rows turn it off) | on (FLG rows turn it off) | 3 API replicas for the realtime rows (CHT-20…24), Redis pub/sub as `infra/realtime` |
| Staging | on | on | UI rows, #152 AC journey |
| Production | **off** | **off** | stays off until the manager's release step (playbook §3, §6) |

Baseline settings (written before each case, restored after the suite):

| Setting | Value |
|---|---|
| flags | `feed` on, `chat` on |
| `chat.allowPhoneNumbers` | `true` (playbook §3) |
| chat rate limit | 30 messages / minute (key name `TBD-C`; per user or per conversation `TBD-C`) |
| listing lifetime | 30 days (key name `TBD-C`) |
| expiring-soon push lead time and job time | `TBD-C` |
| buy request expiry rule | `TBD-C` (`neededBy`, a fixed lifetime, or both) |
| chat image types, max size, signed URL lifetime | `TBD-C` (media purpose name `TBD-C`) |
| push provider | `fake`; SMS `log` (playbook §3) |

## Test data: the suite creates it

Everything below is test data that the suite (or the tester, on staging) creates before the cases run. Do not rely on the dev seed for anything except the feed types, and check those too.

**Feed types** (from the migration or the seed, `TBD-C` which):

| Key | AR | EN | Order | Hidden |
|---|---|---|---|---|
| T1 | برسيم | Alfalfa (EN name `TBD-C`) | 1 | no |
| T2 | شعير | Barley (`TBD-C`) | 2 | no |
| T3 | علف مركز | Concentrated feed (`TBD-C`) | 3 | no |
| T4 | تبن | Straw (`TBD-C`) | 4 | no |
| T5 | ذرة | Corn (`TBD-C`) | 5 | no; FED-BRW-08 hides it |

**Actors:**

| Actor | Who | State |
|---|---|---|
| B1, B2 | customers (buyers) | signed in, never applied |
| S1 | customer, approved feed seller | `isFeedSeller` true, `feedBanned` false |
| S2 | customer applicant | rejected once, then re-applies (SEL rows) |
| S3 | customer applicant | `pending` |
| X | customer, approved seller, later banned | `feedBanned` true from BAN-01 |
| D | customer, approved seller, deactivated after setup | 403 `ACCOUNT_DISABLED` |
| M | admin staff with `feed.moderate` | — |
| N | staff without `feed.moderate` | — |
| V | vendor user | wrong audience for every customer feed route |
| C10 | the 1.0 app build (unchanged) | — |

**Listings** (seller-entered prices in halalas; a buyer location P0 in Riyadh):

| Key | Seller | Type | Unit | `priceHalalasPerUnit` | Distance from P0 | Status |
|---|---|---|---|---|---|---|
| L1 | S1 | T1 برسيم | bale | 2,500 | 2 km | `active` |
| L2 | S1 | T2 شعير | bag | 6,000 | 15 km | `active` |
| L3 | S1 | T5 ذرة | ton | 120,000 | 40 km | `active` |
| L4 | X | T1 برسيم | bale | 2,200 | 5 km | `active` (until BAN-01) |
| L5 | S1 | T4 تبن | kg | 150 | 8 km | `paused` |

Units `bale | ton | kg | bag` are from #149. Cities and the zone filter field: `TBD-C`.

## Seller application (SEL)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| SEL-01 | apply with businessName, city, phone, notes, no `crNumber` (path `TBD-C`) | S2 | 201; application `pending`; `user.isFeedSeller` false | FR-FED-01; P§3 "CR optional" |
| SEL-02 | apply with a `crNumber` | S3 | 201; `pending`; `crNumber` stored and returned | FR-FED-01 |
| SEL-03 | apply again while `pending` (same body; and a second time with a different body) | S3 | `TBD-C` (200 replay of the open application, or 409 `TBD-C`); still exactly one `pending` application | DoD 5 (double-submit apply) |
| SEL-04 | two parallel apply calls | B2 | one application row only; the other call gets the same row or `TBD-C` | DoD 5 |
| SEL-05 | missing businessName / city / phone | B1 | 400 `VALIDATION_FAILED`; no row | DoD 12 |
| SEL-06 | try to post a listing while `pending` | S3 | 403 `TBD-C` (not-a-seller code); no listing | #149 AC1; DoD 4 |
| SEL-07 | admin approve (path `TBD-C`) | M | 200; application `approved`; `user.isFeedSeller` true; 1 notification to S3 (type `TBD-C`); 1 audit row | FR-ADM-11; #151 AC1; #150 AC1 (audit) |
| SEL-08 | the approved user posts a listing | S3 | 201; listing `active` | #149 AC1 (positive side) |
| SEL-09 | admin reject with `reason` | M | 200; application `rejected`, `reason` set; `isFeedSeller` false; 1 notification to S2 with the reason; 1 audit row | FR-ADM-11; #151 AC1 |
| SEL-10 | the rejected user tries to post | S2 | 403 `TBD-C`; no listing | #149 AC1 |
| SEL-11 | re-apply after reject | S2 | 201; a new `pending` application (or the same row back to `pending`: `TBD-C`); the old reason still readable `TBD-C` | P§3; task brief |
| SEL-12 | approve or reject an already decided application | M | 409 `TBD-C`; status unchanged | state machine |
| SEL-13 | the applicant reads the application status (path `TBD-C`) | S2, S3 | 200; status as above | FED-MOB-1 "application status" |

## Listing life (LST)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| LST-01 | post L1 (type, title, description, quantity, unit, `priceHalalasPerUnit`, city, point, images[], `deliveryAvailable`, `deliveryNotes`) | S1 | 201; listing `active`; `expiresAt` = D0 + 30 days (`2027-04-09T06:00:00.000Z`) | FR-FED-02; P§3 listing life |
| LST-02 | double-submit the same post (same idempotency key or client id, mechanism `TBD-C`) | S1 | one listing only; the second call returns it | DoD 5 |
| LST-03 | post with a hidden type (T5 after BRW-08), an unknown type, price ≤ 0 or not an integer, an unknown unit | S1 | 400 `VALIDATION_FAILED` or `TBD-C`; no listing | P§3 types; DoD 12 |
| LST-04 | edit own listing (price, quantity) | S1 | 200; still `active`; `expiresAt` unchanged | #149 CRUD |
| LST-05 | pause (path `TBD-C`) | S1 | 200; `paused`; gone from browse at once (BRW-01 no longer lists it) | #149 pause |
| LST-06 | resume a paused listing (path `TBD-C`) | S1 | 200; `active`; back in browse; `expiresAt` unchanged or reset `TBD-C` | #152 my listings |
| LST-07 | expiring-soon job at the lead time before `expiresAt` (`TBD-C`); run it again | job | S1 gets 1 push + inbox item (AR/EN text `TBD-C`); a rerun sends nothing twice; listing still `active` | P§3 expiring-soon push |
| LST-08 | renew before expiry | S1 | 200; `active`; `expiresAt` = renew time + 30 days | P§3 renewable |
| LST-09 | clock passes `expiresAt` by 1 ms, browse before the job runs | B1 | 200; L1 absent from browse (filter on `expiresAt`, not only on the job) `TBD-C` | #149 AC2 |
| LST-10 | expiry job runs | job | listing `expired`; absent from browse, search and counts | #149 AC2 |
| LST-11 | renew an expired listing | S1 | `TBD-C` (200 → `active` with a new `expiresAt`, or 409 `TBD-C`) | P§3 renewable |
| LST-12 | seller deletes own listing ("delete" in #152) | S1 | 200 or 204 `TBD-C`; `removed` (or a deleted row `TBD-C`); absent from browse at once; detail → removed state, not an error (see MOB rows) | P§3; DoD 9 |
| LST-13 | open conversations on a paused / expired / removed listing | B1 | old conversations stay readable; a new conversation on it → `TBD-C` | DoD 9 |
| LST-14 | admin remove (path `TBD-C`), then restore | M | remove: 200, `removed`, out of browse at once, S1 notified, audit row; restore: 200, status after restore `TBD-C` (`active` if not past `expiresAt`?), S1 notified, audit row | #150 output; #151 AC1; #150 AC1 |

## Browse and filters (BRW)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BRW-01 | browse with no filter | B1 | 200; `active` listings only: L1, L2, L3, L4 (not paused L5); cursor page shape `TBD-C` | FR-FED-03; Q-1 browse is public |
| BRW-02 | `near=P0&sort=nearest` | B1 | 200; order L1 (2 km), L4 (5 km), L2 (15 km), L3 (40 km); distance field name `TBD-C` | **#149 AC1** "nearest sort returns by distance" |
| BRW-03 | `sort=newest`; `sort=price` | B1 | 200; by `createdAt` desc; by `priceHalalasPerUnit` (direction `TBD-C`) | FR-FED-03 |
| BRW-04 | `type=T1` | B1 | 200; L1, L4 only | FR-FED-03 |
| BRW-05 | `priceMin=2300&priceMax=6000` | B1 | 200; L1 (2,500), L2 (6,000); bounds inclusive `TBD-C` | FR-FED-03 |
| BRW-06 | `city=` / distance radius / zone filter | B1 | 200; only matches; radius or zone parameter name `TBD-C` | FR-FED-03; task brief |
| BRW-07 | pagination: page size 2, follow the cursor to the end; insert a new listing between pages | B1 | 200; every listing exactly once, no gaps or duplicates; last page has no next cursor | P§2 cursor lists |
| BRW-08 | admin hides T5 (path `TBD-C`) | M | 200; T5 gone from the type list for new posts; L3 (T5) detail still 200 and readable; L3 in browse `TBD-C` | P§3 "hidden type keeps old listings readable" |
| BRW-09 | admin adds, renames and reorders types | M | 200 each; type list returns the new order and AR/EN names; existing listings show the new name | P§3 types |
| BRW-10 | signed out: browse, then open L1's detail; then try apply, post a listing, post a buy request, respond, open a conversation, report, block | — | browse 200 (same list as BRW-01) and detail 200, no sign-in; every write → 401 (code `TBD-C`), nothing created | Q-1 (manager): browse is public |
| BRW-11 | listing detail of L1 | B2 | 200; gallery, price per unit, unit, delivery availability, seller card; no phone field unless the contract says so `TBD-C` | FR-FED-02; #152 detail |
| BRW-12 | detail of an expired / removed listing | B2 | `TBD-C` (404 or 200 with status) — the client shows the removed state either way | DoD 9 |
| BRW-13 | invalid `near`, `sort`, `priceMin > priceMax` | B1 | 400 `VALIDATION_FAILED` | DoD 12 |

## Buy requests (BRQ)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BRQ-01 | post «أحتاج برسيم» (type T1, quantity, unit, city, point?, neededBy?, notes) | B1 (not a seller) | 201; request `open` | FR-FED-05; P§3 "anyone signed in posts a buy request" |
| BRQ-02 | double-submit the same post | B1 | one request only | DoD 5 |
| BRQ-03 | browse buy requests (path `TBD-C`), cursor pages | S1 | 200; `open` requests only | #149 browse |
| BRQ-04 | respond `POST /v1/customer/feed/buy-requests/:id/respond` | S1 | 200/201 `TBD-C`; a conversation with `contextType` `feed_buy_request`, `contextId` = the request, participants {S1, B1}; request stays `open` `TBD-C` | FR-FED-05; P§3 respond opens chat |
| BRQ-05 | respond again (same seller, same request) | S1 | the same conversation id; still one conversation | DoD 5 "opening twice → one" |
| BRQ-06 | respond as a non-seller / pending / rejected applicant | B2, S3 (before SEL-07), S2 | 403 `TBD-C`; no conversation | P§3 "only approved non-banned sellers respond"; DoD 4 |
| BRQ-07 | respond while banned | X (after BAN-01) | 403 `TBD-C`; no conversation | #150 AC1; P§3 |
| BRQ-08 | respond to own request | B1 (if approved) | `TBD-C` (422/409); no conversation | ownership |
| BRQ-09 | owner closes the request (path `TBD-C`); edit, delete | B1 | 200; `closed`; leaves the browse list; existing conversations readable | #149 CRUD |
| BRQ-10 | expiry rule reached (`TBD-C`), job runs | job | `expired`; leaves the browse list; respond → 409 `TBD-C` | #149 status |
| BRQ-11 | respond to a `closed` / `expired` request | S1 | 409 `TBD-C` | state machine |

## Chat (CHT)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| CHT-01 | open `POST /v1/customer/conversations {contextType: feed_listing, contextId: L1}` | B1 | 201; conversation, participants {B1, S1}; `lastMessageAt` null; unread 0 | FR-FED-04; P§3 |
| CHT-02 | open it again; and two parallel opens | B1 | 200 with the same id; exactly one conversation row for (pair, context) | DoD 5 "opening twice → one" |
| CHT-03 | open for the same pair with another context (L2; BRQ request) | B1 | a separate conversation per context | P§3 "per pair + context" |
| CHT-04 | seller opens on own listing | S1 | `TBD-C` (422/409); no row | ownership |
| CHT-05 | bad `contextType`; unknown `contextId` | B1 | 400 `VALIDATION_FAILED`; 404 `NOT_FOUND` `TBD-C` | DoD 12 |
| CHT-06 | send text `POST …/:id/messages` | B1 | 201; message `type` text, `readAt` null; conversation `lastMessageAt` = message time; S1 unread +1 | FR-FED-04 |
| CHT-07 | send a phone number «0551234567» and a link | B1 | 201; body stored and delivered unchanged (no stripping) | P§3 `chat.allowPhoneNumbers=true`; #155 How |
| CHT-08 | same client message id twice (field name `TBD-C`) | B1 | second call returns the first message; one row; one `chat.message` event; one push | DoD 5 "client message id" |
| CHT-09 | image: upload (media purpose `TBD-C`), then send `type: image` with `mediaId` | B1 | 201; file in the private bucket; the message gives a signed URL that expires (`TBD-C`) | P§2 media; FR-FED-04 |
| CHT-10 | read the image URL as a non-participant, and with the raw object URL | B2 | 403/404 `TBD-C`; the raw bucket URL is not public | P§2 "private bucket + signed URL" |
| CHT-11 | wrong file type / too large | B1 | 4xx `TBD-C`; no message | P§2 media |
| CHT-12 | history `GET …/:id/messages?before=` with a small page | S1 | 200; newest first `TBD-C`; walking `before` returns every message once | #155 cursor |
| CHT-13 | conversation list | S1 | 200; each with context (thumbnail of the listing), last message, unread count | #155 list; #156 list |
| CHT-14 | read `POST …/:id/read` | S1 | 200; B1's messages get `readAt`; S1 unread 0; B1 receives `chat.read` in `chat:{id}` | FR-FED-04; read receipts |
| CHT-15 | 30 messages inside one minute, then the 31st | B1 | 30 × 201; 31st → **429** `TBD-C` (code); nothing stored for the 31st | P§3 30/min |
| CHT-16 | clock + 60 s after CHT-15, send again | B1 | 201 | rate limit window |
| CHT-17 | send / read / list on a conversation the user is not in | B2 | 404 `NOT_FOUND` (or 403 `TBD-C`) | DoD 4 other's conversation |
| CHT-20 | realtime: B1 on replica 1, S1's socket on replica 2, B1 sends | B1 → S1 | S1 gets `chat.message` (full payload `TBD-C`) in **< 1 s**; no push to S1 | **#155 AC1**; DoD 6 |
| CHT-21 | offline: S1 has no socket, B1 sends | B1 → S1 | 201; 1 push + inbox item to S1 with the deep link to the conversation (text `TBD-C`); no socket event lost | **#155 AC1** offline → push; FR-NOT-01 |
| CHT-22 | socket auth: no token, another user's token, join `chat:{id}` of a conversation not yours | B2 | refused (code `TBD-C`); no events received | P§2 socket auth |
| CHT-23 | reconnect resync: S1 disconnects, B1 sends 5, S1 reconnects and fetches per the contract rule (`TBD-C`) while live events also arrive | S1 | exactly the 5 messages, in order, no gap, no duplicate (dedupe by message id) | DoD 6 |
| CHT-24 | both participants send at the same moment on different replicas | B1, S1 | both stored; both clients end with the same order (ordering rule `TBD-C`) | P§2 ordering |

## Reports and transcript (RPT)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| RPT-01 | report listing L4 `POST /v1/customer/reports {targetType: listing, targetId, reason: fraud, note}` | B1 | 201; report `open` | FR-FED-06; #152 AC1 (report) |
| RPT-02 | report a user, a buy request, a conversation (CHT-01) | B1 | 201 each; `open` | FR-FED-06 |
| RPT-03 | report the same target twice | B1 | `TBD-C` (one row, or a second row); no error screen | DoD 5 |
| RPT-04 | report a conversation the user is not in; a bad reason | B2 | 404 `TBD-C`; 400 `VALIDATION_FAILED` | DoD 4, 12 |
| RPT-05 | reports queue (path `TBD-C`) with target preview | M | 200; RPT-01/02 listed `open` | #150; FR-ADM-11 |
| RPT-06 | transcript of the reported conversation (path `TBD-C`), twice | M | 200 each; full messages incl. images (signed URLs); **2** audit rows (actor, conversation, time) | P§3 transcript; #150 AC1 |
| RPT-07 | transcript of a conversation with no report | M | 403/404 `TBD-C`; no transcript; audit row `TBD-C` | P§3 "only for a reported conversation" |
| RPT-08 | transcript, queue or actions without the permission | N | 403 `PERMISSION_DENIED` `details.permission` `feed.moderate` | P§3; DoD 4 |
| RPT-09 | action "remove content" on RPT-01 | M | 200; report `actioned`; L4 `removed`, out of browse; X notified; reporter notified `TBD-C`; audit row | #150; #151 AC1; #150 AC1 |
| RPT-10 | action "warn" | M | 200; report `actioned`; the user gets the warning notification (text `TBD-C`); audit row | #150; #151 AC1 |
| RPT-11 | action "dismiss" | M | 200; report `dismissed`; target unchanged; audit row; transcript after dismiss `TBD-C` | #150 |
| RPT-12 | act on an already actioned/dismissed report | M | 409 `TBD-C` | state machine |

## Block (BLK)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BLK-01 | block `POST /v1/customer/users/S1/block` | B1 | 200/201 `TBD-C`; one `UserBlock` (B1 → S1) | P§3 `UserBlock` in chat |
| BLK-02 | block again | B1 | same result; still one row | DoD 5 |
| BLK-03 | blocker sends to the blocked user | B1 | `USER_BLOCKED` (HTTP `TBD-C`); no message, no event, no push | **#155 AC2** |
| BLK-04 | blocked user sends to the blocker | S1 | `USER_BLOCKED`; nothing stored | **#155 AC2** |
| BLK-05 | either side opens a new conversation (another context) | B1, S1 | `USER_BLOCKED` | P§3 "blocked pair → USER_BLOCKED" |
| BLK-06 | read the old history while blocked | B1, S1 | `TBD-C` (200 read-only expected); the client shows the blocked state, not an error | DoD 9 |
| BLK-07 | S1 responds to B1's buy request while blocked | S1 | `USER_BLOCKED` `TBD-C` | P§3 |
| BLK-08 | unblock, then send | B1 | 200; row gone; send 201 both ways | P§3 |
| BLK-09 | block self; block an unknown user | B1 | 4xx `TBD-C` | DoD 12 |
| BLK-10 | blocked user's listings in the blocker's browse | B1 | `TBD-C` (hidden or shown) | open |

## Ban (BAN)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| BAN-01 | ban X from the feed (report action or user action, path `TBD-C`) | M | 200; `user.feedBanned` true; L4 leaves browse at once (L4 status after ban `TBD-C`); X notified; audit row | #150; #151 AC1; **#150 AC1** (audit) |
| BAN-02 | X posts a listing | X | 403 `TBD-C`; no listing | **#150 AC1** "can't post" |
| BAN-03 | X responds to a buy request | X | 403 `TBD-C` | P§3 "can't answer" |
| BAN-04 | X sends a message in an existing conversation; opens a new one | X | 403 `TBD-C` (send); open `TBD-C`; nothing stored | **#150 AC1** "can't message" |
| BAN-05 | X renews / resumes a listing | X | 403 `TBD-C` | P§3 |
| BAN-06 | X browses and posts a buy request | X | `TBD-C` (the playbook bans post/answer/send only) | open |
| BAN-07 | banned users list (path `TBD-C`) | M | 200; X listed | #151 |
| BAN-08 | unban X | M | 200; `feedBanned` false; X can post and send again; L4 back in browse `TBD-C`; X notified; audit row | #150; #151 AC1 |

## Flags off (FLG)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| FLG-01 | `feed` off: every feed route (apply, listings CRUD, renew, pause, browse, detail, buy requests, respond, types) | B1, S1 | `FEATURE_DISABLED` (HTTP `TBD-C`), `details.feature` `feed` `TBD-C`; no state change | DoD 3 |
| FLG-02 | `feed` off: admin feed routes (applications, listings, reports, transcript, types, bans) | M | `FEATURE_DISABLED` `TBD-C` (or admin stays reachable: `TBD-C`) | DoD 3 |
| FLG-03 | `feed` off, `chat` on: existing feed conversations, send, open | B1 | `TBD-C` (chat contexts are feed-only) | DoD 3 |
| FLG-04 | `chat` off: open, list, messages, send, read, unread counts | B1 | `FEATURE_DISABLED` (HTTP `TBD-C`), `details.feature` `chat` | DoD 3 |
| FLG-05 | `chat` off: socket | S1 | no `chat.message` / `chat.read` sent; connection rule `TBD-C`; no chat push | DoD 3 "no socket events" |
| FLG-06 | `chat` off: respond to a buy request; "Chat with seller" | S1, B1 | respond `TBD-C` (refused or no chat); no conversation created | DoD 3 |
| FLG-07 | `chat` off: block/unblock, report a conversation | B1 | `TBD-C` | DoD 3 |
| FLG-08 | both off: every route of FLG-01 and FLG-04 | B1 | `FEATURE_DISABLED` on each | DoD 3 |
| FLG-09 | `GET /v1/public/settings/client` per combination | — | 200; `features.feed` / `features.chat` (key names `TBD-C`) match the flags | DoD 3 |
| FLG-10 | jobs with `feed` off (expiry, expiring-soon) | job | `TBD-C` (run or skip); no push while off `TBD-C` | DoD 3 |
| FLG-11 | flags back on | B1 | all data back unchanged (listings, conversations, unread counts) | the flag hides, it doesn't delete |

## Roles and ownership (ROL)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| ROL-01 | edit / pause / renew / delete S1's listing | B2 | 404 `NOT_FOUND` (or 403 `TBD-C`); listing unchanged | DoD 4 |
| ROL-02 | edit / close another user's buy request | S1 | 404 (or 403 `TBD-C`) | DoD 4 |
| ROL-03 | another user's conversation (see CHT-17) | B2 | 404 (or 403 `TBD-C`) | DoD 4 |
| ROL-04 | customer feed routes as a vendor | V | 403 `FORBIDDEN` | DoD 4 wrong role |
| ROL-05 | admin feed routes as a customer | B1 | 403 `FORBIDDEN` | DoD 4 |
| ROL-06 | admin feed routes as staff without `feed.moderate` | N | 403 `PERMISSION_DENIED` | DoD 4 |
| ROL-07 | deactivated D: post, renew, respond, open, send, report, block | D | 403 `ACCOUNT_DISABLED`; D's listings in browse `TBD-C` | DoD 4 |
| ROL-08 | non-approved user posts a listing (SEL-06, SEL-10 for the e2e) | B1 | 403 `TBD-C` | **#149 AC1** |

## No payments (NOP)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| NOP-01 | count `orders`, `payments`, ledger rows, wallet movements, commission/finance rows before and after the whole suite | suite | unchanged counts | P§3 no payments |
| NOP-02 | listing and detail responses | B1 | `priceHalalasPerUnit` as entered (2,500 for L1); no VAT, fee, total or commission field | P§3 prices |
| NOP-03 | no "buy", cart or checkout entry on feed screens (mobile) | B1 | none; price shown as 25.00 SAR per bale with the "السعر حسب البائع" style copy (text `TBD-C`) | P§3 |

## 1.0 compatibility (CMP)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| CMP-01 | every endpoint 1.0 calls (`part-1-contract.e2e-spec.ts`), flags off | C10 | identical to develop before Part 4 apart from additive fields (`features.feed/chat` false; `isFeedSeller`/`feedBanned` on the profile `TBD-C`) | DoD 10 |
| CMP-02 | same with flags on | C10 | no new enum value in any field 1.0 parses; nothing new to see | DoD 10 |
| CMP-03 | 1.0 user gets a chat or feed notification in the inbox | C10 | `TBD-C`: either none is sent to 1.0 or the inbox `type` is one 1.0 already parses | DoD 10 (risk: new inbox types) |

## Dashboard `/admin/feed` (DSH, FED-DSH-1, staging)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| DSH-01 | seller applications: list, detail, approve, reject with reason | M | statuses as SEL-07/09; the page re-reads after each action; the user is notified | #151; #151 AC1; DoD 8 |
| DSH-02 | listings: search, remove, restore | M | as LST-14; a removed listing shows its state badge | #151; DoD 9 |
| DSH-03 | reports queue: target preview, transcript (reported chats only), remove / warn / ban / dismiss | M | as RPT-05…11; the transcript button is absent for unreported chats; images open via signed URL | #151; P§3 |
| DSH-04 | banned users list, unban | M | as BAN-07/08 | #151 |
| DSH-05 | feed types: add, rename (AR/EN), reorder, hide | M | as BRW-08/09 | #151; P§3 |
| DSH-06 | AR and EN, RTL | M | every string in both languages; RTL layout, nothing clipped; Arabic plurals | DoD 7 |
| DSH-07 | times | M | Riyadh time as «2:00 م» (never ISO); relative «منذ 5 دقائق» from the one shared formatter | DoD 7 |
| DSH-08 | loading, empty, error, offline states on each tab | M | each state shown, as in Figma | DoD 8 |
| DSH-09 | staff without `feed.moderate`; `feed` off | N, M | `/admin/feed` nav and counts hidden; direct URL shows the no-access state | DoD 3, 4 |
| DSH-10 | dashboard e2e | CI | uses `follow()` | DoD 12 |

## Mobile feed (MOB, FED-MOB-1, staging)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| MOB-01 | full seller + buyer journey: apply → admin approves → post L1 with photos and a map point → B1 finds it nearby → "Chat with seller" → chat → B1 reports the listing → admin acts | S2, B1, M | each step's status as SEL/LST/CHT/RPT rows | **#152 AC1** |
| MOB-02 | feed home: types, nearby, newest, buy requests tab; filters type, city, price | B1 | results match BRW rows; pagination loads more | #152; FR-FED-03 |
| MOB-03 | listing detail: gallery, price per unit, delivery availability, seller card, "Chat with seller", report | B1 | as BRW-11, NOP-03 | #152 |
| MOB-04 | seller tools: application status, my listings (pause, renew, delete), edit | S1 | as LST rows; the screen re-reads after each action; expiring-soon push opens my listings | #152; DoD 8 |
| MOB-05 | buy requests: post, my requests, respond as a seller (opens chat via `openConversation(contextType, contextId)`) | B1, S1 | as BRQ rows | #152; P§1 |
| MOB-06 | removed / expired listing opened from a chat or a push | B1 | the "listing removed" Figma state, never an error screen | DoD 9 |
| MOB-07 | non-approved, pending, rejected, banned user taps "post" | B2, S3, S2, X | the matching state (apply / pending / rejected with reason / banned), not an error | DoD 4, 9 |
| MOB-08 | AR/EN, RTL, «2:00 م», «منذ 5 دقائق», plurals (e.g. units, listing counts) | B1 | DoD 7 rules hold | DoD 7 |
| MOB-09 | loading, empty, error, offline states | B1 | each state shown | DoD 8 |
| MOB-10 | `feed` off | B1 | no feed entry point, tab, badge or count | DoD 3 |

## Mobile chat (CMB, CHT-MOB-1, staging)

| ID | Step | Actor | Expected (HTTP + resulting status) | Covers |
|---|---|---|---|---|
| CMB-01 | conversations list: context thumbnail, last message, unread badge | S1 | matches CHT-13; badge clears after reading | #156 |
| CMB-02 | send text: optimistic bubble, then confirmed; incoming arrives live | B1, S1 | as CHT-06/20 | #156 |
| CMB-03 | go offline, send 3 messages, reconnect | B1 | queued, then sent on reconnect once each (client message id), or marked failed with retry | **#156 AC1**; DoD 5 |
| CMB-04 | retry a failed message | B1 | sent once; no duplicate on either side | #156; CHT-08 |
| CMB-05 | image from camera and gallery | B1 | sent and shown; opens full-size | #156; CHT-09 |
| CMB-06 | read receipts and older-page pagination | B1 | receipt shown after CHT-14; older pages load with no gaps | #156 |
| CMB-07 | report and block from the chat menu | B1 | as RPT-02, BLK-01; then the blocked Figma state, input disabled, not an error | #156; DoD 9 |
| CMB-08 | push deep link (app killed, background, foreground) | S1 | opens the right conversation | #156; CHT-21 |
| CMB-09 | AR/EN, RTL bubbles, «2:00 م», «منذ 5 دقائق» | B1 | DoD 7 rules hold | DoD 7 |
| CMB-10 | loading, empty, error, offline states | B1 | each state shown | DoD 8 |
| CMB-11 | `chat` off | B1 | no chat tab, "Chat with seller", unread badge or counts | DoD 3 |

## Coverage

### Acceptance criteria

| Issue | Acceptance criterion | Rows |
|---|---|---|
| #147 | epic, no AC of its own (SRS FR-FED-01, 02, 03, 05, 06, FR-ADM-11) | FR-FED-01: SEL-01…13; FR-FED-02: LST-01, BRW-11; FR-FED-03: BRW-01…07; FR-FED-05: BRQ-01…11; FR-FED-06: RPT-01…12, BLK-01…10; FR-ADM-11: SEL-07/09, RPT-05, DSH-01…05 |
| #149 AC1 | e2e: a non-approved user can't post | SEL-06, SEL-10, ROL-08 |
| #149 AC1 | "nearest" sort returns by distance | BRW-02 |
| #149 AC2 | expired listings disappear from browse | LST-09, LST-10 |
| #150 AC1 | banned users can't post or message | BAN-02, BAN-04 (also BAN-03, BRQ-07) |
| #150 AC1 | actions appear in the audit log | SEL-07, SEL-09, LST-14, RPT-06, RPT-09…11, BAN-01, BAN-08 |
| #151 AC1 | every action notifies the affected user where relevant | SEL-07, SEL-09, LST-14, RPT-09, RPT-10, BAN-01, BAN-08, DSH-01 (texts `TBD-C`) |
| #152 AC1 | complete seller and buyer journey on staging, including a report | MOB-01 |
| #154 | epic, no AC of its own (SRS FR-FED-04) | CHT-01…24, CMB-01…11 |
| #155 AC1 | socket e2e: message to the other participant in < 1 s; offline → push | CHT-20, CHT-21 |
| #155 AC2 | blocked users can't message each other | BLK-03, BLK-04 |
| #156 AC1 | messages sent offline are queued and sent on reconnect, or marked failed | CMB-03, CMB-04 |

Every AC has at least one row. No AC is uncovered. Rows whose expected result depends on a `TBD-C` cannot pass until the contracts fill it.

### Definition of Done lines (playbook §5)

| DoD | Line | Rows |
|---|---|---|
| 1 | action answer = GET | every POST/PATCH row (rule in "How to read") |
| 2 | no placeholder fields | checked on every response; no dedicated row (reviewer check) |
| 3 | flag off | FLG-01…11, DSH-09, MOB-10, CMB-11 |
| 4 | roles and ownership | ROL-01…08, SEL-06/10, BRQ-06/07, CHT-17, RPT-08, MOB-07 |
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
| chat 1:1, per pair + context, images, receipts, 30/min, push | CHT-01…24 |
| `UserBlock` → `USER_BLOCKED` | BLK-01…10 |
| ban | BAN-01…08 |
| transcript only when reported, `feed.moderate`, audited | RPT-06…08 |
| flags `feed`, `chat` | FLG-01…11 |

## `TBD-C` list (fill from the contracts)

1. Feed: apply, application status, approve/reject, listing CRUD, renew, pause, resume, buy request CRUD/browse/close, feed type admin, admin listing remove/restore paths.
2. Feed: not-a-seller and banned error codes and HTTP status; renew-expired rule; resume resets `expiresAt` or not; restore target status; seller delete = `removed` or hard delete; re-apply = new row or same row; double-apply rule.
3. Feed: browse page/cursor shape, distance field, radius/zone/city parameter, price bound inclusivity, price sort direction, expired/removed detail response, hidden type in browse.
4. Feed: listing expiry job time, expiring-soon lead time and job time, buy request expiry rule, push texts AR/EN, listing lifetime settings key.
5. Feed: EN names of the five seeded types; seed vs migration.
6. Chat: rate-limit 429 code, key name, per user or per conversation; client message id field; image purpose, types, size, signed URL lifetime; socket payloads, auth refusal, ordering rule, reconnect resync rule; self-chat and chat-on-removed-listing rules; history order.
7. Chat: `USER_BLOCKED` HTTP status; history readable while blocked; block idempotency, self-block; blocked user's listings in browse.
8. Moderation: reports, transcript, ban/unban, banned list paths; duplicate report rule; transcript on unreported or dismissed; report action codes; notification types and texts; what a ban does to listings and to browse/buy requests.
9. Flags: `FEATURE_DISABLED` HTTP status and `details`; admin routes with `feed` off; chat with `feed` off; respond/block/report with `chat` off; socket with `chat` off; jobs with flags off; `features.*` key names.
10. 1.0: additive profile fields; inbox notification types seen by 1.0.
11. Success codes 200 vs 201 vs 204 where a row says `TBD-C`.
