# v1.1 Part 3 playbook: occasions, kitchens, Eid al-Adha

The manager's working rules for Part 3 (issues in `v11-parts.json`, part `3`). Read this first; the issue bodies hold the scope.
Goal: the same quality as Part 2 in far fewer review rounds. Part 2's QA rounds 6–10 kept finding the same kinds of gaps. Each one is a line in the checklist below.

## 1. Tracks and owners

| Track | Session | Issues | Order |
|---|---|---|---|
| Occasions API | JAZ-API-1 | #121 OCC-API-1, #122 OCC-API-2 | flags PR → contract → #121 → #122 |
| Kitchens API | JAZ-API-2 | #126 KIT-API-1, #127 KIT-API-2 | contract → #126 (merge early: OCC needs `cookDishId`) → #127 |
| Adha API + journeys | JAZ-API-3 (new) | #131 ADH-API-1, #136 SVC-QA-1 | contract → #131 → #136 journeys as each API lands |
| Dashboard: occasions + Adha | JAZ-DSH | #123 OCC-DSH-1, #132 ADH-DSH-1 | starts on the locked contracts |
| Dashboard: kitchens | JAZ-DSH-2 (new) | #128 KIT-DSH-1 (`/admin/kitchens`, `/admin/cooking`, `/kitchen`) | starts on the locked contract |
| Mobile | JAZ-MOB | #124 OCC-MOB-1, #129 KIT-MOB-1, #133 ADH-MOB-1 | starts on the locked contracts; one emulator, heavy jobs one at a time |
| Docs, progress, test plan | JAZ-OPS | `docs/qa/special-services-test-plan.md` (#136 part), STATUS, progress | from day 1 |

If JAZ-DSH-2 is not opened, JAZ-DSH takes #128 as well. If JAZ-API-3 is not opened, JAZ-API-2 takes #131 after #126.
The website is Kerolles' (apps/landing). We do not build or QA it in this part. The contract files are what he builds against.

Every session splits its task over parallel subagents (code / tests / review), dropping no check.

## 2. Contract first (day 1)

Each API owner opens a **docs-only contract PR**: `docs/contracts/v11-part3/<occasions|kitchens|adha>.md`, title `docs(docs): <epic> contract`. The manager reviews and merges it. After the merge, a change to the contract needs the manager's OK and an edit to the same file in the API PR.

The contract must contain:

1. Every endpoint: audience, method and path, request JSON, **full response JSON example**, and error codes with HTTP status.
2. Every status machine as a table (from → action → to, who may do it). Also list what the client shows for each status, in AR and EN.
3. **Money examples to the halala:** at least 3 worked cases, each with VAT, deposit/balance, cook extra, refund on cancel at each stage, and wallet/points interaction where allowed.
4. Flags: which flag gates each endpoint and entry point. Say what an off flag returns (`FEATURE_DISABLED`) and what it hides (catalog products of that `orderType` included).
5. The migration (tables, columns, constraints, backfill), using the reserved timestamp below.
6. **1.0 impact:** what an unchanged 1.0 app sees on every endpoint it already calls. It must be nothing new while the flags are off.
7. Settings keys with defaults and validation ranges. Also list notifications/jobs (when they fire, the text in AR/EN, push/SMS).

Clients build against the merged contract right away. Mocks must use the contract's JSON exactly. Before a client PR is marked ready, regenerate the client locally from the API PR branch (or develop) and delete the mocks. No hand-written types.

## 3. Decisions already made (do not reopen in the contract)

- **No new `OrderStatus` values.** The 1.0 app must parse every order. `OrderType` already has `cooked`, `occasion` and `adha`. Occasion requests and cooking jobs have their **own** status fields; the order follows the normal states.
- **New flags:** `occasions`, `kitchens`, `adha`. JAZ-API-1 adds all three in one small PR on day 1: `FEATURE_FLAGS`, both DTOs, tests. Names are a contract: never renamed. Prod keeps every flag off. Staging turns them on.
- **Occasion payments:** the contract decides the payment target (a nullable `occasionRequestId` on `Payment` under the one-target check, or another design). It must meet these rules: deposit + balance = quoted total; one cancellation refund covers both payments through the existing refund/ledger path; the payment-timeout job never cancels an occasion order; the admin money timeline shows each line once (M-1 lesson).
- **Kitchens:** kitchen `user_access.organisation_id` points at `kitchens` (new foreign key; the audience check is updated). Kitchen payables are **out of scope**: DECISIONS question 2 is still open. Record the dish cost for reports only.
- **Pricing:** `cookDishId` in `PricingService.priceLine` is the only change to the pricing interface (KIT-API-1). Clients compute nothing that the API does not return.
- **Delivery:** the DLV `ready` listener skips orders that have a cooking job. The kitchen's `ready` creates the customer shipment with the kitchen as pickup.
- **Notifications** use the existing notifications module. SMS stays `log` on prod.
- **Adha** carts cannot mix with regular items (`ADHA_CART_ISOLATED`, 409) and never offer COD.

## 4. Migration timestamps (reserved)

| Timestamp | Owner | Content |
|---|---|---|
| `20261223000100` | API-2 | KIT-API-1: kitchens, dishes, cook options, `cookDishId` on cart/order items, kitchen access FK |
| `20261223000200` | API-2 | KIT-API-2: cooking jobs |
| `20261223000300` | API-1 | OCC-API-1: occasion types, requests, lines |
| `20261223000400` | API-1 | OCC-API-2: occasion payments |
| `20261223000500` | API-3 | ADH-API-1: Adha season and days |
| `20261223000600`–`0900` | ask the manager | spares |

Each API session uses **its own local database** (`jazla_api1`, `jazla_api2`, `jazla_api3` on the shared Postgres at 5434). That way other branches' migrations never leak into its own.

## 5. Definition of Done (every PR; from Part 2 QA findings)

Paste this into the PR body and tick every line. Write "n/a" with a reason where a line does not apply.

- [ ] **Action answer = GET:** every POST/PATCH returns exactly what the next GET returns, for every audience (K-1/K-2).
- [ ] **No hard-coded or placeholder fields** (`false`, `0`, `[]`, `shortcut:`) in a response. Every field is computed (the `canComplain` lesson).
- [ ] **Flag off:** the API answers `FEATURE_DISABLED` and clients hide every entry point, including counts and badges (L-7). There's an e2e for the off case.
- [ ] **Money e2e reconciled to the halala:** order totals, payments, ledger, refunds and the admin timeline all agree (M-1).
- [ ] **Roles:** each endpoint is tested with the right role, a wrong role, another vendor's or kitchen's data (403/404), and a deactivated user.
- [ ] **Idempotent and concurrent:** double-submit, double-pay and webhook replay are safe. Capacity can't be oversold (two parallel e2e requests).
- [ ] **AR/EN:** no hard-coded strings, correct Arabic plurals, dates/times in Riyadh time and formatted (never ISO), RTL layout, nothing clipped.
- [ ] **Clients:** generated client only. Loading/empty/error states. The screen re-reads after an action. Every Figma state is built, or listed in `docs/frontend/not-built-yet.md`.
- [ ] **1.0 compat:** no new enum values in fields 1.0 parses. New fields are additive. Nothing new is visible with flags off.
- [ ] **Docs in the same PR:** the contract file, DECISIONS (API), STATUS line, OpenAPI.
- [ ] **Tests:** unit + e2e for new logic, and the issue's acceptance criteria each proven by a CI test. Dashboard e2e uses `follow()`, never bare row clicks.

## 6. Merge and QA gates

- Sessions never merge or deploy. Mark the PR ready with green CI and report to the manager, who merges.
- Client PRs that touch generated clients wait for "your turn" (merge train) so regenerations don't collide.
- **Per-epic QA:** when an epic's API + dashboard + mobile are merged, the manager runs one isolated zero-context QA on it (money-strict for occasions). Fixes go in the same day.
- **Part close:** one final isolated QA (API/money + UI) must come back with zero findings. Then the 1.0 compat check on staging, the prod deploy with the flags off, the STATUS update and the Kerolles note.

## 7. Day plan (target 3–4 days)

| Day | Work |
|---|---|
| 1 | Flags PR; three contract PRs reviewed and merged; #126 KIT-API-1 opened; DSH, DSH-2 and MOB start screens on the contracts; OPS starts the test plan |
| 2 | #121, #127 and #131 APIs; #126 merged; clients wire to API PR branches |
| 3 | #122; client PRs merged in train order; #136 journeys; per-epic QA rounds and fixes |
| 4 | Final Part QA → zero findings → compat check → prod deploy (flags off) |
