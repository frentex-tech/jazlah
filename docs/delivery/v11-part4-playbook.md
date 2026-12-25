# v1.1 Part 4 playbook: feed marketplace, in-app chat

The manager's working rules for Part 4 (issues in `v11-parts.json`, part `4`). Read this first; the issue bodies hold the scope.
Goal: the Part 3 quality in fewer review rounds. The Definition of Done below is the Part 3 list plus the Part 3 QA lessons (time format, void states, cancel-reason codes).

## 1. Tracks and owners

| Track | Session | Issues | Order |
|---|---|---|---|
| Chat API | JAZ-API-1 | #155 CHT-API-1 | flags PR → chat contract → #155 |
| Feed API | JAZ-API-2 | #149 FED-API-1 | feed contract → #149 |
| Moderation API + journeys | JAZ-API-3 | #150 FED-API-2, Part 4 API journeys in `services/api/test/journeys/` | moderation contract (day 1, from the other two drafts) → #150 on top of #149 + #155 → journeys |
| Dashboard: feed moderation | JAZ-DSH | #151 FED-DSH-1 (`/admin/feed`) | starts on the locked contracts |
| Dashboard spare | JAZ-DSH-2 | QA fixes, design-QA screenshots for #151 | on request |
| Mobile: feed | JAZ-MOB | #152 FED-MOB-1 (`features/feed`) | starts on the locked feed + moderation contracts |
| Mobile: chat | JAZ-MOB-2 (new) | #156 CHT-MOB-1 (`features/chat`) | starts on the locked chat contract |
| Docs, progress, test plan | JAZ-OPS | `docs/qa/feed-chat-test-plan.md`, STATUS, progress, `v11-parts.json` current = 4 | from day 1 |

If JAZ-MOB-2 is not opened, JAZ-MOB takes #156 after #152.
MOB and MOB-2 share `lib/core` and the router. The rule: MOB owns the feed entry point and routes; MOB-2 owns `features/chat` and exposes one `openConversation(contextType, contextId)` entry that MOB calls from "Chat with seller" / "Respond". Shared files (router, l10n arb, home tabs) change in small commits, and the second one to merge rebases.
The website is Kerolles' (apps/landing). We do not build or QA it in this part.

Every session splits its task over parallel subagents (code / tests / review), dropping no check.

## 2. Contract first (day 1)

Docs-only contract PRs: `docs/contracts/v11-part4/<chat|feed|moderation>.md`, title `docs(docs): <epic> contract`. The manager reviews and merges them. A later change needs the manager's OK and an edit to the same file in the API PR.

Each contract has:

1. Every endpoint: audience, method and path, request JSON, **full response JSON example**, error codes with HTTP status. Pagination shape (cursor) for every list.
2. Every status machine as a table (from → action → to, who may do it), with what the client shows for each status in AR and EN.
3. **Socket contract (chat):** auth, room names, event names and full payloads, the reconnect/resync rule (what the client fetches after a reconnect), and how ordering and duplicates are handled (client message id).
4. Flags: which flag gates each endpoint and entry point; an off flag returns `FEATURE_DISABLED` and the client hides the entry point, badges and counts.
5. The migration, using the reserved timestamp below.
6. **1.0 impact:** nothing new for an unchanged 1.0 app on any endpoint it already calls.
7. Settings keys with defaults and ranges; notifications and jobs (when they fire, AR/EN text, push only).
8. Media: purpose names, allowed types and sizes, who can read the file (private bucket + signed URL for chat images).

Clients build against the merged contract at once. Mocks use the contract JSON exactly. Before a client PR is ready, regenerate the client locally from the API PR branch (or develop) and delete the mocks. No hand-written types.

## 3. Decisions already made (do not reopen in the contract)

- **No payments in the feed marketplace in Part 4.** Buyer and seller agree in chat and close the deal off the platform. No orders, no commission, no wallet. (FTX-API-1 #194 stays out of scope.)
- **Phone numbers and links are allowed in chat.** Setting `chat.allowPhoneNumbers = true`; no stripping logic now.
- **Feed sellers are customer users approved by the admin.** `FeedSellerApplication` → `user.isFeedSeller`. The commercial registration number is optional. Only approved, non-banned sellers can post listings or answer buy requests. Anyone signed in can browse, post a buy request and chat.
- **Feed types** start with: برسيم، شعير، علف مركز، تبن، ذرة (with EN names). The admin adds, renames, orders and hides types; a hidden type keeps its old listings readable.
- **Prices** are what the seller enters (`priceHalalasPerUnit`, integer halalas). No VAT math, no platform fee; the client shows "السعر حسب البائع" style copy from the contract.
- **Listing life:** active 30 days, renewable by the seller; expired/removed listings leave browse at once. An expiring-soon push goes to the seller (the job time is in the contract).
- **Chat** is 1:1, context `feed_listing | feed_buy_request`, idempotent per pair + context, text and images, read receipts, 30 messages/minute, push when the recipient is not connected. It runs on the existing `infra/realtime` gateway (Redis pub/sub across the 3 API replicas). A blocked pair gets `USER_BLOCKED`.
- **`UserBlock` lives in chat (#155).** Moderation (#150) reuses it and adds `Report` and `user.feedBanned`. A banned user can't post, answer or send messages; their listings leave browse.
- **Admin transcript view** only for a reported conversation, permission `feed.moderate`, every view written to the audit log.
- **New flags:** `feed` and `chat`. JAZ-API-1 adds both in one small PR on day 1 (`FEATURE_FLAGS`, both DTOs, tests). Names are a contract. Prod keeps them off until the manager's release step; staging turns them on.
- **Notifications** use the existing notifications module (push + inbox). SMS stays `log`.

## 4. Migration timestamps (reserved)

| Timestamp | Owner | Content |
|---|---|---|
| `20261226000100` | API-2 | FED-API-1: feed types, seller applications, listings, buy requests, `user.isFeedSeller` |
| `20261226000200` | API-1 | CHT-API-1: conversations, messages, user blocks |
| `20261226000300` | API-3 | FED-API-2: reports, `user.feedBanned`, moderation actions |
| `20261226000400`–`0900` | ask the manager | spares |

Each API session uses its own local database (`jazla_api1`, `jazla_api2`, `jazla_api3` on the shared Postgres at 5434).

## 5. Definition of Done (every PR)

Paste this into the PR body and tick every line; write "n/a" with a reason where a line does not apply.

- [ ] **Action answer = GET:** every POST/PATCH returns exactly what the next GET returns, for every audience.
- [ ] **No hard-coded or placeholder fields** (`false`, `0`, `[]`, `shortcut:`) in a response.
- [ ] **Flag off:** `FEATURE_DISABLED` from the API, every entry point, badge and unread count hidden in clients, and an e2e for the off case. Socket events are not sent when `chat` is off.
- [ ] **Roles and ownership:** right role, wrong role, someone else's listing/request/conversation (403/404), a non-approved seller, a banned user, a deactivated user.
- [ ] **Idempotent and concurrent:** double-submit of apply/post/respond/send is safe (client message id for chat); opening the same conversation twice returns one conversation.
- [ ] **Realtime:** message to the other participant in < 1 s across replicas; offline → push; reconnect resyncs without gaps or duplicates.
- [ ] **AR/EN:** no hard-coded strings, correct Arabic plurals, times in Riyadh time in the agreed format (`2:00 م`, never ISO), relative times ("منذ 5 دقائق") from one shared formatter, RTL layout, nothing clipped.
- [ ] **Clients:** generated client only. Loading/empty/error/offline states. The screen re-reads after an action. Every Figma state is built (100% match), or listed in `docs/frontend/not-built-yet.md`.
- [ ] **Removed/blocked content** shows the Figma state (listing removed, user blocked), never an error screen.
- [ ] **1.0 compat:** new modules only; no new enum values in fields 1.0 parses; nothing new visible with flags off.
- [ ] **Docs in the same PR:** the contract file, DECISIONS (API), STATUS line, OpenAPI.
- [ ] **Tests:** unit + e2e for new logic; every acceptance criterion proven by a CI test. Dashboard e2e uses `follow()`.

## 6. Merge and QA gates

- Sessions never merge or deploy. Green PR → report to the manager, who merges.
- Client PRs that touch generated clients wait for "your turn" (merge train).
- **Per-epic QA:** when FED (API + dashboard + mobile) and CHT (API + mobile) are merged, the manager runs one isolated zero-context QA on each. Fixes go in the same day.
- **Part close:** one final isolated QA (API + UI) with zero findings → OPS closes issues on acceptance criteria and updates STATUS/progress → 1.0 compat check → prod deploy with `feed`/`chat` off, then the manager asks the user before turning them on → Kerolles note.

## 7. Day plan (target 3–4 days)

| Day | Work |
|---|---|
| 1 | Flags PR; chat, feed and moderation contracts reviewed and merged; DSH, MOB, MOB-2 start screens on the contracts; OPS starts the test plan |
| 2 | #149 and #155 APIs; clients wire to the API PR branches |
| 3 | #149 + #155 merged; #150 on top; client PRs merged in train order; journeys; per-epic QA |
| 4 | Final Part QA → zero findings → compat check → prod deploy (flags off) |
