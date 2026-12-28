# v1.1 Part 5 playbook: farm visits, reserved animals, vendor application emails

These are the manager's working rules for Part 5. The issues are in `v11-parts.json` under part `5`: #165 epic, #166, #167, #168, #169, #170, #252. Read this file first; the issue bodies hold the scope.

The goal is Part 4 quality: contract first, zero findings in the final QA, and the part ends **on the production server** (api.jazla-sa.com). Render staging is only for testing on the way.

## 1. Tracks and owners

| Track | Session | Issues | Order |
|---|---|---|---|
| Visits API | JAZ-API-1 | #166 VIS-API-1 | flag PR → `visits.md` contract → #166 |
| Reserved animals API | JAZ-API-2 | #167 VIS-API-2 | `animals.md` contract (day 1, read API-1's draft) → #167 on top of #166 |
| Finance, emails, journeys | JAZ-API-3 | #170 VIS-API-3, #252 NOT-API-2, Part 5 journeys | `vendor-emails.md` contract → #252 (independent, starts day 1) → #170 on top of #167 → journey `visit-animal-order.e2e-spec.ts` |
| Dashboard: vendor visits | JAZ-DSH | #168 part A: `/vendor/visits` (calendar, overrides and closed days, booking detail with check-in/no-show, register-animal form, vendor visit settings) | starts on the locked contracts |
| Dashboard: admin visits | JAZ-DSH-2 | #168 part B: `/admin/settings/visits` (default weekly slots, per-vendor `visitsEnabled`) + visits overview | starts on the locked contracts; DSH-2 and DSH each open one PR, both `Refs #168`; the last one to merge closes it |
| Mobile: visits | JAZ-MOB | #169 part A: `features/visits` (vendors offering visits, day → slot → visitors, fee payment, booking detail with map + Directions + cancel, reminder deep link) | starts on the locked `visits.md` |
| Mobile: my animals | JAZ-MOB-2 | #169 part B: `features/animals` («مواشيّ» list, animal detail, pay deposit, schedule slaughter with the scheduling engine day picker + cut/packaging, link to an occasion) | starts on the locked `animals.md` |
| Docs, progress, test plan | JAZ-OPS | `docs/qa/visits-test-plan.md`, STATUS, progress, `v11-parts.json` current = 5 | from day 1 |

MOB and MOB-2 share `lib/core` and the router. MOB owns the visits entry point, the routes and the booking detail. MOB-2 owns `features/animals` and exposes `openAnimal(animalId)`; MOB links to it from a completed booking. Shared files (router, arb, profile menu) change in small commits, and the second one to merge rebases.

The website is Kerolles' (apps/landing). We don't build it or QA it here. He gets the two messages at the end.

Every session splits its task over parallel subagents (code / tests / review) and drops no check. Heavy jobs go through `.orchestrator/heavy.sh`, one simulator at a time.

## 2. Contract first (day 1)

These are docs-only contract PRs: `docs/contracts/v11-part5/<visits|animals|vendor-emails>.md`, titled `docs(docs): <epic> contract`. The manager reviews and merges them. Any later change needs the manager's OK and an edit to the same file in the API PR.

Each contract has (the same list as Part 4):

1. Every endpoint: audience, method and path, request JSON, a **full response JSON example**, and error codes with HTTP status. The cursor shape for every list.
2. Every status machine as a table (from → action → to, who may do it, which job), with the client text for each status in AR and EN:
   - booking: `booked → checked_in → completed`, `booked → cancelled`, `booked → no_show`;
   - animal: `reserved → deposit_paid → scheduled → slaughtered`, `→ cancelled`, plus `linked_occasion`.
3. **Money:** every amount in integer halalas. Who pays what, when, the payment purpose (`visit_fee`, `animal_deposit`), and the refund rule for each cancel path (§3). The worked example `order total = agreed − deposit − credit` with numbers.
4. Realtime: `visit.booked` (and `visit.cancelled`) to `vendor:{organisationId}`, with full payloads.
5. Flags: the new flag `visits` gates every endpoint and entry point. When it's off, the API returns `FEATURE_DISABLED` and the clients hide the entry points.
6. The migration, using the reserved timestamp below.
7. **1.0/1.1/1.2 impact:** nothing changes for the store apps on any endpoint they already call. No new enum values in fields they parse (order `source` = `animal` must be safe for 1.x clients; check how they parse `source`).
8. Settings keys with defaults and ranges. Jobs and notifications: when they fire, AR/EN text, push + inbox. Reminders go out 24 h and 2 h before a visit.
9. Media: animal photo purpose, types, sizes, who can read it.
10. Mail (vendor-emails.md): the three templates (received, approved, rejected) in AR and EN with their variables, the approval SMS text, the queue and retry, and the rule that a failed send never rolls back the review.

Clients build against the merged contract right away. Mocks use the contract JSON exactly. Before a client PR is ready, regenerate the client locally from the API PR branch or develop, and delete the mocks. No hand-written types.

## 3. Decisions (approved by the owner on 2026-12-28; don't reopen them in the contract)

- **Who offers visits:** Jazlah's own store and partner vendors that the admin enables (`vendor.visitsEnabled`, admin only). An enabled vendor sets their slots, closed days, visit fee and fee credit.
- **Visit fee:** optional, set by the vendor; 0 means free with no payment step. It's paid online with the existing methods (card / mada / wallet), never cash.
- **Visit cancel:** the customer cancels free up to 24 h before, with a full refund to the original method. Inside 24 h, or a no-show, there's no refund. A vendor cancel always gets a full refund and a push to the customer.
- **Fee credit:** if the vendor allows it (`feeCreditAvailable`), the paid visit fee is subtracted from the animal price, once.
- **Animal registration:** the vendor registers the animal during or after a checked-in visit, with product/size, tag number, optional photo, agreed price, and deposit (deposit ≤ agreed price).
- **Deposit:** the customer pays it within 48 h of registration (setting `visits.depositPayHours`, default 48). Otherwise the reservation is cancelled by a job and the customer and vendor get a push.
- **Deposit refund:** if the customer cancels after paying, the deposit is not refunded and goes to the vendor as earnings. If the vendor cancels, there's a full refund to the original method.
- **Schedule:** it creates a normal carcass order through the existing order service (source `animal`). The total is agreed − deposit − credit. The day picker comes from the existing scheduling engine, and the rest (cut, packaging, fulfilment, payment) is the normal checkout.
- **Link to an occasion:** allowed only for the same customer and the same vendor, while the occasion request is open. The animal then follows the occasion flow.
- **Commission:** the visit fee and deposit take the vendor's normal commission rate. A deposit that becomes part of an order is counted once, in the order (no double counting, #170).
- **Emails:** Resend (decided 2026-12-18), sender `جزلة <no-reply@jazla-sa.com>`. Until the owner sets up Resend and verifies the jazla-sa.com domain (DNS on Hostinger), mail goes to the `log` provider and nothing breaks.
- **Approval SMS:** it uses the SMS service. On prod, `SMS_PROVIDERS=log` for non-OTP SMS, so it is logged until a Twilio Messaging Service SID is set. OTP sign-in codes are unaffected; they're live through Twilio Verify.
- **New flag:** `visits`. Prod keeps it off until the release step; the owner approves turning it on.

## 4. Migration timestamps (reserved)

| Timestamp | Owner | Content |
|---|---|---|
| `20261228000100` | API-1 | VIS-API-1: visit settings, vendor overrides, bookings, `vendor.visitsEnabled`/`visitFeeHalalas`/`feeCreditAvailable` |
| `20261228000200` | API-2 | VIS-API-2: reserved animals, order `source` = `animal` |
| `20261228000300` | API-3 | NOT-API-2: vendor application contact email, business type, bank name |
| `20261228000400` | API-3 | VIS-API-3: ledger entry types for visit fees and deposits (only if needed) |
| `20261228000500`–`0900` | ask the manager | spares |

Each API session uses its own local database (`jazla_api1`, `jazla_api2`, `jazla_api3` on the shared Postgres at 5434).

## 5. Definition of Done (every PR)

Paste this into the PR body and tick every line. Write "n/a" with a reason where a line doesn't apply.

- [ ] **Action answer = GET:** every POST/PATCH/PUT returns exactly what the next GET returns, for every audience.
- [ ] **No hard-coded or placeholder fields** (`false`, `0`, `[]`, `shortcut:`) in a response.
- [ ] **Flag off:** `FEATURE_DISABLED` from the API; every entry point hidden in the clients; an e2e for the off case; no realtime events and no reminders while off.
- [ ] **Roles and ownership:** right role, wrong role, someone else's booking/animal (403/404), a vendor without `visitsEnabled`, another vendor's booking, a deactivated user.
- [ ] **Money:** halalas only. Each paid path has a refund test for each cancel rule in §3. Payment webhooks are idempotent. The order total equals agreed − deposit − credit, proven by e2e.
- [ ] **Capacity and concurrency:** two customers booking the last seats get one `SLOT_FULL`; double-submit of book/pay/schedule is safe.
- [ ] **Realtime and jobs:** the vendor sees a new booking in < 1 s across replicas; reminders fire once at 24 h and 2 h; the deposit-expiry job is idempotent.
- [ ] **AR/EN:** no hard-coded strings, correct Arabic plurals (زائر/زائران/زوار), Riyadh time in the agreed format (`2:00 م`, never ISO), one shared formatter, RTL layout, nothing clipped.
- [ ] **Clients:** generated client only. Loading/empty/error/offline states. The screen re-reads after an action. Every Figma state in `docs/design/screens.md` «المواعيد والزيارة» is built at a 100% match, or listed in `docs/frontend/not-built-yet.md`.
- [ ] **Maps:** "Directions" opens Apple Maps on iOS and Google Maps on Android with the farm coordinates. No new Maps API key is needed for the button.
- [ ] **Store compat:** new modules only; nothing new visible with the flag off; the 1.0, 1.1 and 1.2 clients unaffected.
- [ ] **Docs in the same PR:** the contract file, DECISIONS (API), STATUS line, OpenAPI.
- [ ] **Tests:** unit + e2e for new logic; every acceptance criterion proven by a CI test. Dashboard e2e uses `follow()`.

## 6. Merge and QA gates

- Sessions never merge or deploy. A green PR is reported to the manager, who merges.
- Client PRs that touch generated clients wait for "your turn" (merge train).
- **Per-epic QA:** when VIS (API + dashboard + mobile) is merged, one isolated zero-context QA for the API and one for the UI. Fixes go in the same day.
- **Part close:** one final isolated QA with zero findings → OPS closes issues on acceptance criteria and updates STATUS/progress → store-app compat check (1.0, 1.1, 1.2 against the new API) → **prod deploy by the runbook** (backup, migrate, health, a card-session check for `visit_fee` and `animal_deposit`, rollback if it fails) with `visits` off → the manager asks the owner before turning it on → a new mobile build to the App Store → two Kerolles messages (features + technical details, **prod API only, no Render**).

## 7. Day plan (target 3–4 days)

| Day | Work |
|---|---|
| 1 | Flag PR; `visits.md`, `animals.md` and `vendor-emails.md` reviewed and merged; #252 starts; DSH, DSH-2, MOB and MOB-2 start screens on the contracts; OPS starts the test plan |
| 2 | #166 merged; #167 on top; #252 merged; clients wire to the API PR branches |
| 3 | #167 merged; #170 + journey; client PRs merged in train order; per-epic QA |
| 4 | Final QA → zero findings → compat check → prod deploy (flag off) → owner approves flag on → mobile build → Kerolles messages |
