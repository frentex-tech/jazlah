# Jazlah — Project status log

> Living document. Update it at the end of every sprint (in the release PR) and whenever a decision changes the plan. Newest entries first. A fresh Claude Code session reads this file first.

## Current state

| Item           | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase          | **iOS 1.1.0 live on the App Store since 2026-12-25 (Parts 1–3); production live on our server. Building the rest of update v1.1 (Parts 4–6, see "Update v1.1 — Parts 1–6")** |
| Current work   | **v1.1 Part 5 is live in production** (2026-12-30, develop `9c0f5ceae`: farm visits, reserved animals, visit fees and deposits in finance, vendor application emails; `visits` on). #165 (the epic), #166–#170 and #252 are closed; Part 5 is 100%. One check is pending: the card session for the animal deposit (W6), which runs on the next visit day. Parts 1–5 are done; Part 6 (monitoring, security, UAT, store release) is next. iOS 1.2.0 (6), the build with the feed and chat screens, is in Apple review |
| Last release   | Production: `api.jazla-sa.com`, `dashboard.jazla-sa.com`, at develop `9c0f5ceae` since 2026-12-30 (Part 5; all 17 flags on, `visits` included). Before that, `4a9924a3` (Part 4) from 2026-12-27. iOS 1.1.0 is live on the App Store since 2026-12-25 (READY_FOR_SALE). iOS 1.2.0 (6) is pending upload and review |
| Feature flags  | Every v1.1 feature ships behind a `features.<name>` setting, **off by default**, so build 4 sees no change until the admin turns it on                                                                                                                                                                                                                                                                                                                                                                    |
| Scope baseline | SRS v1.0 (approved 2026-11-09), 44 client decisions (`docs/decisions/`)                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Team           | Abdulrhman Magdy (`@abdulrhmanmagdy1`), Kerolles Sobhy (`@kerolles2003`)                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Board          | GitHub Project "Jazlah — Delivery Board" (org `frentex-tech`). Repo + board are **public** for now (decided 2026-11-09), to be made private later on request                                                                                                                                                                                                                                                                                                                                              |

## Waiting on the client

| Input                                                                                                      | Blocks                   | Status                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Payment gateway choice + sandbox keys                                                                      | PAY-API-2 (Sprint 3)     | Owner's decision 2026-11-22: build against a fake/sandbox provider behind a payments port (created with PAY-API-2) until the keys arrive                                                                                                                                 |
| SMS provider + sender ID                                                                                   | ACC-API-1 production SMS | Owner's decision 2026-11-22: the `log` provider behind the SMS port on staging until the keys arrive                                                                                                                                                                     |
| Delivery company API docs + sandbox                                                                        | —                        | **Dropped 2026-12-18:** Jazlah delivers itself, no delivery company (#97, #99 closed)                                                                                                                                                                                    |
| Operating numbers (cutoffs, capacity, fees, minimum order, COD cap, deposit %, commission %, points rules) | none (editable settings) | Owner (2026-12-18): we pick sensible defaults, every one is an editable setting and is listed under "Defaults" in its PR                                                                                                                                                 |
| Hosting approval (ADR-0003) and third-party accounts                                                       | FND-INF-4, FND-INF-5     | Owner's decision 2026-11-22 (client agrees): ADR-0003 accepted. The accounts are tracked in `docs/accounts.md`                                                                                                                                                           |
| Jazlah brand assets (logo, palette)                                                                        | DSN-DES-1                | open                                                                                                                                                                                                                                                                     |
| ZATCA onboarding + seller-of-record confirmation                                                           | —                        | **Removed by the client 2026-12-18** (#28, #30, #31, #32 closed). Earlier: Owner's decision 2026-11-22: ADR-0006 accepted (Jazlah is the seller of record; direct integration). VAT number, Fatoora access and the accountant's check are still needed before production |
| Installment provider (Tamara/Tabby)                                                                        | —                        | Built by Kerolles in `apps/landing` and the web (owner, 2026-12-18); not in our v1.1                                                                                                                                                                                     |

## Decisions taken during planning (not in the SRS text)

- **Jazlah is vendor #1** (`isPlatform=true`), so one code path serves Jazlah and partner products and orders.
- **Daily capacity** is counted **per vendor** from a platform default, with admin overrides per vendor or date.
- **Commission base:** items subtotal net of VAT, after vendor-scoped discounts (net of VAT since ADR-0006, 2026-11-22). The delivery fee and platform-wide coupons belong to Jazlah.
- **Guest cart merge:** if the vendors differ, the guest cart replaces the server cart.
- **Dashboards** use phone OTP for staff (`audience=staff`), with no self-signup except the vendor application.
- **Chat** allows phone numbers at launch (feed deals close off-platform), behind a setting.
- **Feed buyers** are registered platform users. Feed sellers need admin approval.

## Update v1.1 — Parts 1–6

All remaining app and dashboard features ship in one update, v1.1, built in six parts. Each feature sits behind a feature flag that is off by default. The customer website and Tabby/Tamara are Kerolles' (`apps/landing`) and are not listed here.

| Part | Scope                                                                                                                                                                                                                                                                                     | Issues                                                                                                                                                                                                                                                                                  |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Feature flags (`features.<name>` settings, new) · wallet (incl. the wallet tender of #76) · cancellation & complaints · staff & roles + audit log · KPIs & customers · vendor live board · manual courier and order tracking · campaigns & notifications · Sahm Al-Khair · loyalty points | #89 #90 (WAL) · #91 #92 #93 #94 (CAN) · #110 #111 #113 (ADM staff) · #112 #114 (ADM KPIs, customers) · #109 (VOP-DSH-1) · #96 #100 #101 (DLV, manual) · #103 #104 #106 (NOT; #105's iOS real-device push is in Part 6) · #178 #179 #180 (CHR) · #172 #173 #174 (LOY)                    |
| 2    | **Closed 2026-12-22** (QA 6–8 clean) · Finance (commissions, payouts, reports) · ratings · content & banners · vendor stories                                                                                                                                                             | #115 #116 #117 #118 (FIN) · #157 #158 #159 #160 (RAT) · #161 #162 #163 #164 (CMS) · #175 #176 #177 (STY)                                                                                                                                                                                |
| 3    | **Closed 2026-12-25** (final QA + staging OCC-84 PASS) · Occasions · kitchens · Eid al-Adha season                                                                                                                                                                                                                                                 | #119 #121 #122 #123 #124 (OCC) · #125 #126 #127 #128 #129 (KIT) · #130 #131 #132 #133 (ADH) · #134 #136 (SVC QA)                                                                                                                                                                        |
| 4    | **Closed 2026-12-27** (staging MOB-01 PASS) · Feed marketplace + in-app chat                                                                                                                                                                                                                                                            | #147 #149 #150 #151 #152 (FED) · #154 #155 #156 (CHT)                                                                                                                                                                                                                                   |
| 5    | Farm visits · emails through Resend                                                                                                                                                                                                                                                       | #165 #166 #167 #168 #169 #170 (VIS) · #252 (NOT-API-2)                                                                                                                                                                                                                                  |
| 6    | Monitoring · security · load test · UAT · Apple Pay on the Frentex account · v1.1 to both stores                                                                                                                                                                                          | #139 (HRD-INF-2) · #140 (HRD-API-1) · #141 #437 #439 #440 (load) · #142 (HRD-QA-2) · #74 #76 #77 #79 (PAY: Apple Pay only; #76's wallet tender is in Part 1) · #137 #138 #143 #144 #145 #146 #348 (HRD) · #105 (iOS push on a real device) · #776 (rare dashboard hydration error #418) · #945 (mobile Services tab as the Figma grid) |

Not in v1.1: #253 (the public page; the landing site is Kerolles') and the post-launch epics (#184–#198, #202), unless the owner moves them in. The old sprint release issues (#36–#40) are replaced by the v1.1 release.

## Log

### 2026-12-30 — Part 5 released to production (manager)

- **Deploy of develop `9c0f5ceae`** (after #1118 and #1119; all QA rounds closed). It carries 56 commits since `4a9924a3`.
  - **Migrations:** 5 of 5 applied: `20261228000100_visits`, `…0200_reserved_animals`, `…0300_vendor_application_messages`, `…0500_visits_amendment` and `20261229000100_category_whole_animal`. Vendor applications are now numbered 1001–1006.
  - **Health:** every check passed. There were no level-50 errors and no 5xx in the 30 minutes after the deploy.
  - **Server source:** it was at `f4f062f6`, Kerolles' web release #1034, with the minio CORS change #1091 already applied. So `compose.yml` was unchanged, and the source backup is `src.prev-f4f0`.
  - **Backup:** `db_before-part5-deploy_20261230223809.dump`.
  - **Rollback:** the `*:rollback-4a9924a3` images and `src.prev-f4f0`.
- **Whole-animal category:** «الذبائح المذبوحة» (`4b7776ea`) is set to `isWholeAnimal` = true.
- **Card checks** (nothing was paid; Geidea mode, test or live, is unconfirmed, so ask Kerolles):
  - A regular order (`JZ-261230-0002`) got its card session, was left unpaid and was cancelled.
  - Charity with an empty cart (#1063): payment-methods answers 200, with a total of 0 and no cash. Production has no open sacrifice, so no charity card session was opened.
  - Visit fee: this ran on Al Nokhba's store (`ded1a41b`), not Jazlah's, because Jazlah's store has no vendor login in production. Booking `VS-1001` (1 ﷼) got its card session, was left unpaid and was cancelled. The window ran from 20:12:45Z to 20:13:26Z. Afterwards the store's visits were turned off again.
  - **Pending:** the animal-deposit card session (W6). It needs a check-in on the same day, and at 23:13 Riyadh the 60-minute minimum lead left no slot. The manager runs it on the next visit day.
- **Follow-up:** Al Nokhba's farm now holds the test point "Deploy check (test)". The admin replaces it when the vendor's visits are enabled for real.
- **`visits` is on in production** with the owner's approval, so 17 flags are on. iOS 1.0–1.2 have no visits screens; the screens ship in the next store build.
- **Closed:** #169 (mobile visits and my animals) and the epic #165, with the manager's OK. The W6 check is not an acceptance criterion.
- **Progress (2026-12-30):** Part 5 100% (7/7), board 87% (138/162).

### 2026-12-29 — Part 5 code merged (manager)

- **All Part 5 code is on develop at `149e4105`:** #1053 (#166), #1054 (#167), #1047 and #1056 (#168), #1057, #1059 and #1065 (#169), #1064 (#170), #1046 and #1048 (#252), plus the fixes #1062 (animals register only switched-on products) and #1063.
- **#1063 also fixes the live apps:** paying for Sahm Al-Khair (charity) with an empty cart failed with `409 CART_EMPTY` on the payment-methods call. It now answers 200 with the online methods and the wallet, never cash. It goes live with the Part 5 deploy.
- **Migrations for the deploy:** `20261228000100_visits`, `…0200_reserved_animals`, `…0300_vendor_application_messages` and `…0500_visits_amendment`, all additive. There is no `…0400`: #170 needs no migration. No new required env key; `DASHBOARD_PUBLIC_BASE_URL` is optional and defaults to the production dashboard.
- **Ledger (#170, visits.md §4.4):** entries E1 (the visit fee, minus any credit), E2 (a lapsed credit), E3 (a forfeited deposit) and E4 (the order's full subtotal). For the worked example the vendor's sale is 180000 and the commission 18000, counted once. The test plan's FIN rows follow it (#1066).
- **Deploy plan:** the production deploy waits for the final QA fixes. It ships with `visits` off. Right after it, a short test window that the owner approved checks the Geidea card sessions for the visit fee and the animal deposit on Jazlah's own store only (fee 1.00 ﷼, nothing paid), then turns everything back off.

### 2026-12-28 — Part 5 started (manager)

- **Part 5:** farm visits, reserved animals and vendor application emails. The issues are #165 (epic), #166, #167, #168, #169, #170 and #252. The playbook (#1036) has the tracks, the owner's decisions, the migration timestamps `20261228000100`–`0400` and the Definition of Done.
- **`current`** in `docs/delivery/v11-parts.json` is now "5".
- **iOS 1.2.0 (6)** is in Apple review (WAITING_FOR_REVIEW).
- **Visits API (#166):** the `visits` flag (#1039) and the contract `docs/contracts/v11-part5/visits.md` (#1044, with the manager's amendment) are merged. The module (slots, bookings with the optional fee, refunds, check-in, realtime, reminders) is in review. The migrations are `20261228000100_visits` and `20261228000500_visits_amendment`.
- **Reserved animals API (#167):** the contract `docs/contracts/v11-part5/animals.md` (#1043) is merged. The PR adds registration from a visit, the deposit (card, mada, wallet) with its expiry and refunds, scheduling the slaughter order (deposit and visit-fee credit off the total, VAT on the whole sale), linking to an occasion request, and the order and occasion fields. Migration `20261228000200`, behind the `visits` flag.
- **Visit fees and deposits in finance (#170):** the fee, the lapsed or cancelled credit and the forfeited deposit become vendor earnings (sales without an order) through the outbox, per `visits.md` §4.4; no migration. The visit → animal → order journey e2e proves the ledger. The VAT report counts them on the day earned, the platform vendor's too (#1055).
- **Visits app (#169 part A):** the farm list, booking (day, time, visitors, then the fee through the existing payment step or the wallet), «زياراتي», and the booking detail with the map, Directions (Apple Maps on iOS, Google Maps on Android), the call and cancel with the refund text. The `visit` reminder push opens the booking. Everything is hidden while `visits` is off. The parts built from patterns without a frame are listed in `docs/frontend/not-built-yet.md`.
- **Reserved animals app (#169 part B):** «مواشيّ» (the list, the animal's page, paying the deposit, scheduling the slaughter with the amount left, linking to an occasion request, cancelling), the deposit and the visit fee shown as credits on orders and occasions, and the visit's animals in the booking detail. The `animal` notices open the animal. An occasion request shows what its linked animal prepaid while it waits for its price, and the link sheet leaves out cooked requests and those that already have an animal. Its Arabic is in simple Saudi dialect (#1094). All of it stays hidden while `visits` is off. The parts without a Figma frame are in `docs/frontend/not-built-yet.md`.

### 2026-12-27 — Part 4 released to production (manager)

- **20:03Z: deploy of `2b9a216b`, then rolled back.**
  - All 6 migrations applied.
  - Geidea then refused every card session with 110/045 "merchantName invalid character". The cause was #892's `appearance.merchant.name`, which sent the Arabic «جزلة».
  - The code was rolled back to `957c48f0`. The new tables were kept, which is safe because the migrations are additive.
- **The fix, #1027:** the merchant name is the ASCII "Jazla" in every language.
- **20:46Z: redeploy of develop `4a9924a3`.**
  - The migrate step reported "No pending".
  - Health, the dashboard, the product list and the payment logo all answered OK.
  - A card session returned the Geidea payment page. This was test order `JZ-261227-0004`, left unpaid; the Geidea keys are still the TEST keys.
  - Backups: `db_before-part4-deploy_20261227224101.dump` and `db_before-part4-redeploy_20261227233356.dump`.
  - Rollback: the `*:rollback-957c48f0` images and `src.prev-499a`.
- **20:58Z: `feed` and `chat` are on in production** with the owner's approval. They were turned on through `PATCH /v1/admin/settings/features`, and both changes are audited. A read-only smoke test of the feed and chat endpoints answered 200 everywhere. 16 flags are on.
- **iOS 1.2.0 (6)** (#1025) carries the feed and chat screens. It is **pending upload and review**; the upload waits for the user. iOS 1.0 and 1.1.0 have no feed or chat screens.
- **Lesson for every payments deploy:** send only ASCII in the Geidea `appearance` fields, and run the card-session check right after the deploy. Both are now in the deploy runbook.

### 2026-12-27 — Part 4 closed: staging journey passed (manager)

- **Staging journey (#152 AC1, row MOB-01):** API-1 ran it on 2026-12-27 against the staging API at develop `3d6e2848`. That is the last commit that touches `services/api`, and the commits after it up to `3089eda8` change no API code. All 8 steps passed (18 of 18 checks):
  - the seller applied and the admin approved;
  - the seller posted a listing and the buyer found it;
  - the two chatted;
  - the buyer posted a buy request and the seller responded;
  - the buyer reported the listing, and the admin removed it and banned the seller;
  - the banned and removed states were checked;
  - cleanup, with both flags back off.
  The steps are in the test plan under "Staging results".
- **Not checked on staging:** the "seller responded" notice, because staging runs with `QUEUE_WORKERS_ENABLED=false` (e2e BRQ-04 covers it). Moderation went through the admin API, not the browser; the dashboard screen was checked in local QA rounds r1 to r3.
- **#152 (mobile feed) and #147 (feed epic)** are closed by the manager on the acceptance criteria.
- **Progress (2026-12-27):** Part 4 100% (8/8), board 82% (131/162).

### 2026-12-26 — Chat epic closed; 1.1 client fixes closed (manager)

- **#154 (chat epic)** is closed. Both of its tasks, #155 and #156, are done.
- **#152 and #147:** API-1 is running a short seller and buyer journey on staging. Both issues close after it, with the mobile QA round 2 and the design-QA evidence. The final mobile design check passed with nothing open.
- **#959 (client fixes on 1.1)** is closed. All 6 items were done: #960 (app) and #962 (API). Each fix has a test and was checked on a simulator against a local API, and `openapi.json` is unchanged. They ship with the next store update.
- **Post-launch:** #1009 (hydration #418), #991 (list state in the URL) and #971 (dialog backdrop) moved to the "Post-launch — Phase 2 features" milestone. #957, #953 and #968 were already there.
- **Progress (2026-12-26):** Part 4 69% (6/8 done; #147 and #152 are left), board 81% (129/162).

### 2026-12-26 — Part 4 QA rounds and fixes; all code merged (manager)

- **Chat mobile:** #982 sends chat reports to the real API, and #156 (CHT-MOB-1) is closed.
- **Isolated QA:**
  - API round 2: all round-1 findings are fixed, and P4A-4 (report numbers skip on a double tap) is accepted as by design. The one new finding, P4A2-1, was fixed in #1007.
  - Mobile round 2: all 13 round-1 findings are fixed, and the full seller and buyer journey passes on the simulator against a local API, including reports, remove_content and a ban. Three Low findings: P4M2-1 → #1012, P4M2-2 → #1013, and P4M2-3 (two filter buttons) matches Figma.
  - Dashboard round 3: the round-2 findings are fixed. #1009 (rare hydration error #418, production build only) stays open at P2.
- **Fix PRs:**
  - API: #994 (closes #993), #995 (#992), #1001 (#998), #1007 (#1006), #1012 (#1011).
  - Mobile: #996, #1003 (#997), #999 (#989), #1004 and #1005 (#1000), #1013, #1017 (#1014).
  - Dashboard: #972, #986 (#985), #1002 (#990), #1010 (#1008).
- **Deploy prep:** a prod deploy checklist is ready outside the repo, prepared but not run. It covers 60 commits since `957c48f0` and 6 additive migrations, adds no env key, and keeps the feed and chat flags off on deploy.
- **Still open in Part 4:** #152 (waits for the final mobile design check), and the epics #147 (waits for #152) and #154 (both of its tasks are closed).
- **Progress (2026-12-26):** Part 4 60% (5/8 done), board 80% (128/162).

### 2026-12-26 — Mobile feed and feed follow-ups merged; Part 4 QA started (manager)

- **Mobile feed:** #958 (FED-MOB-1) is merged into develop. It says Refs #152, so #152 stays open until the manager closes it on its acceptance criteria.
- **Feed follow-ups:** #976 is merged and closes #975.
  - A buy-request conversation opened through chat counts as a response.
  - The `feed.*` upload purposes are off with the `feed` flag.
  - A forged price cursor gets 400.
  - `feed-expiring-soon` claims nothing while `feed` is off.
  - `distanceKm` is measured from the rounded point (D-5).
- **Tests:**
  - #979 (Refs #150) checks `FEED_BANNED` with the real eligibility.
  - #981 closes #980, the CHT-6 push flake: the test now pauses the queue, not the worker.
- **Test plan:** BRQ-05, FLG-01, BRW-02, BRQ-03, BRW-07 and FLG-10 are aligned with #976.
- **QA:** the isolated Part 4 QA of the API and dashboard has started.
- **Still open in Part 4:**
  - the epics #147 and #154;
  - #152 (merged, waiting to be closed);
  - #156, which closes with MOB-2's reports PR.
- **Progress (2026-12-26):** Part 4 53% (4/8 done: #149, #150, #151, #155), board 80% (127/162). It went down from 64% because #152 is open with no open PR linked to it, so it no longer counts as in review.

### 2026-12-26 — Dashboard feed moderation merged; #150 closed (manager)

- **Dashboard:** #955 (FED-DSH-1) is merged into develop at `4682eebf` and closes #151. It adds «إشراف الإعلانات» (listings and buy requests), seller applications, «بلاغات المحادثات» with the transcript, and bans, behind the `feed` flag.
- **#150 closed:** the manager closed it on its acceptance criteria, which are the ban wiring from #952 and `moderation.e2e`.
- **Still open in Part 4:** the epics #147 and #154, feed review follow-ups #976 (#975), mobile feed #958 (#152), and mobile chat #156, which closes with MOB-2's reports PR.
- **Progress (2026-12-26):** Part 4 64% (4/8 done: #149, #150, #151, #155), board 80% (127/162).

### 2026-12-26 — Moderation API merged (manager)

- **Moderation API:** #952 (FED-API-2) is merged into develop at `89fbed48`. It adds reports, user blocks, admin moderation of seller applications, listings and buy requests, the conversation-report transcript, and feed bans. It says Refs #150, so #150 stays open until the manager closes it on its acceptance criteria.
- **Chat mobile:** #156 closes with MOB-2's reports PR, which can now go on develop.
- **Test plan:** checked against develop's OpenAPI and error codes. Every endpoint and error code the plan names is now on develop. Added LST-21, an API row for buy-request moderation (moderation.md §5.3), which only the dashboard row DSH-11 covered before.
- **Still open in Part 4:** #150 (waiting to be closed), feed review follow-ups #976 (#975), dashboard feed moderation #955 (#151), mobile feed #958 (#152), mobile chat #156.
- **Progress (2026-12-26):** Part 4 44% (2/8 done: #149, #155), board 79% (125/162). Part 4 went down from 49% because #150 is open with no open PR linked to it, so it no longer counts as in review. It goes up when #150 is closed.

### 2026-12-26 — Feed API merged (manager)

- **Feed API:** #937 is merged into develop at `8db87395` and closes #149 (FED-API-1).
- **Geidea e2e flake:** #970 is merged with it and closes #969. The e2e stub now makes a new order id on each run, so stored webhook idempotency keys no longer repeat.
- **Leak:** #968 (the e2e suites leak about 75 MB of heap per test file) is on the Post-launch board, not in v1.1.
- **Test plan:** every TBD-C cell was already filled from the contracts (#938, #939). Checked against develop's OpenAPI and error codes: the only endpoints missing from develop are moderation's, which come with #952. Added BRQ-16 for the public buy-request detail.
- **Still open in Part 4:** moderation #952 (#150), dashboard feed moderation (#151), mobile feed #958 (#152) and mobile chat #156 (it closes with MOB-2's reports PR after #952).
- **Progress (2026-12-26):** Part 4 49% (2/8 done: #149, #155), board 79% (125/162). It did not move, because #149 already counted as in review before the merge.

### 2026-12-26 — Part 4 chat merged; 1.1 client fixes (manager)

- **Chat API:** #936 is merged and closes #155 (CHT-API-1). It adds conversations, messages, blocks and the realtime gateway.
- **Chat mobile:** #943 is merged (#156, CHT-MOB-1). It adds the conversations list, the chat screen, the report sheet, block, the offline queue and the push link. Orders and chat now share one socket that closes in the background (test plan CMB-15). #156 is still open, waiting for the reports wiring on #952.
- **1.1 client fixes (#959):**
  - #960: occasions and notifications on mobile.
  - #962: an occasion payment can start again after the customer left the page.
  - #963 closes #961: dark status bar icons on light screens after sign-in.
- **Still open in Part 4:** feed API #937 (#149), moderation #952 (#150), dashboard feed moderation (#151) and mobile feed #958 (#152).
- **Progress (2026-12-26):** Part 4 49%, board 79% (125/162).

### 2026-12-26 — Feed API ready for review (#149)

- **#937 (FED-API-1):** the `feed` module (seller applications, types, settings, listings, buy requests, public browse, expiry and expiring-soon pushes), migrations `20261226000100` and `20261226000400`, OpenAPI and the three clients. Moderation hooks are left for #150, and the chat ports for #155. Follow-up #953 (replaced listing images).

### 2026-12-25 (night) — iOS 1.1.0 live on the App Store (manager)

- **App Store:** Apple approved iOS 1.1.0 and released it automatically (release after approval). It is READY_FOR_SALE as of 2026-12-25, and the review submission is COMPLETE.
- **Production:** `api.jazla-sa.com` is healthy, with all 14 `features.*` flags on. The new `feed` and `chat` flags (#935) are not deployed yet; they go out off with Part 4.
- **TestFlight:** the external beta of build 5 is still "waiting for review". That no longer matters, because 1.1.0 is public.

### 2026-12-25 (evening) — Part 4 contracts merged

- **Contracts:** `docs/contracts/v11-part4/feed.md` (#934), `moderation.md` (#931) and `chat.md` (#932) are merged; clients build on them.
- **Merged code:** the `feed` and `chat` flags (#935, off by default) and the shared mobile widgets and relative time for feed and chat (#933).
- **Chat API (#155, PR #936):** conversations, text and image messages, read receipts, blocks, realtime across replicas and a push when the recipient has no socket, behind the `chat` flag (migration `20261226000200_chat`).
- **Mobile chat (#156, PR #943):** the conversations list, the chat screen on the shared orders socket, photos, read receipts, block and unblock, the offline queue and the push link, behind the `chat` flag. Reports go to #150's API (#982), and the feed screens (#958) open chats and reports. A message the server refuses for good (feed ban, block, closed chat) shows the reason instead of «أعد المحاولة». A feed-banned customer can read an open chat but not type; a seller's reply notice opens its chat, and «ردود البائعين» lists the chats about one buy request (#997).
- **Test plan:** `docs/qa/feed-chat-test-plan.md` (#928, #929) is filled from the contracts. Browse and listing detail are public (manager, Q-1). The open questions and the contract conflicts are listed at its end for the manager.

### 2026-12-25 (later) — 1.1.0 submitted; Part 4 started (manager)

- **Production deploy:** production now runs develop `957c48f0` (Part 3). Migrations are applied through `20261224000200`.
- **Flags:** all 14 `features.*` flags are **on** in production for the TestFlight and App Store 1.1 review. There are no real customers yet. This replaces the earlier "every flag is off in production" lines below.
- **Demo content (Part 3):** whole carcasses for occasions, the kitchen «مطبخ جزلة» with its dishes and 3 cooked platters, and Adha season 1448 (active).
- **Stores:** iOS 1.1.0 build 5 is on TestFlight (beta review waiting) and App Store 1.1.0 is submitted for review, released after approval.
- **Part 4 started:** feed marketplace (#147 #149–#152) and in-app chat (#154–#156). Rules, owners, contracts (`docs/contracts/v11-part4/`), migration timestamps (`20261226000100`–`0300`) and the Definition of Done are in `docs/delivery/v11-part4-playbook.md`. The new `feed` and `chat` flags stay off in production until the manager's release step.
- **Progress:** `current` in `docs/delivery/v11-parts.json` is now 4.

### 2026-12-25 — Part 3 closed (manager)

- **All Part 3 code is merged.** The last PRs were the final QA fixes:
  - #911: cancelled occasion → its unpaid parts are void
  - #913: mobile, one time-window format, the Adha cook day, the wizard with the keyboard
  - #914: dashboard, a void part's due date
  - #915: an occasion order's address once, and the `cancelReason` doc
  - #916: readable cancel reasons, and English time ranges
  - #917: the kitchen board time-pattern test
- **Test plan:** #900 aligned it with the seed and with logout-all 204.
- **Staging journey OCC-84 PASS** against `jazla-api-staging.onrender.com` (fake provider):
  - OC-1001: quote 344,500 → deposit 103,350 → balance 241,150 → cancel → refunds newest first.
  - OC-1002: the admin reject path.
  - Refunds stay pending on staging only because staging runs with `QUEUE_WORKERS_ENABLED=false`.
- **Issues closed with evidence comments:** #121, #124 and #133, plus the epics #119, #125, #130 and #134.
- **Progress:** Part 3 at 100% (16/16), board 77% (123/161).
- **Production:** the `occasions`, `kitchens` and `adha` flags stay off until v1.1 is the forced minimum version.

### 2026-12-24 — final QA F-1 + ADH-F3: Adha reschedules check the lines (JAZ-API-2)

- **An Adha order can no longer be rescheduled onto a season day that refuses its cut or cooking** (`feature/127-adha-cooking-reschedule`), on the admin order route and the cooking-job route: the days lists show it unavailable and the moves are `ADHA_CUT_NOT_ALLOWED` / `ADHA_COOKING_NOT_ALLOWED`, through checkout's own check (adha §4.4 table, kitchens §5.7).

### 2026-12-24 — kitchens API QA KIT-1..KIT-3 (JAZ-API-2)

- **Dish and kitchen writes clear the public catalog cache** (no 30 s stale `isAvailable`), **a late assignment keeps the order's preparing time** as `meatPreparingAt`, and the contract shows the real phone mask (`feature/127-kitchens-qa-cache-mask`).

### 2026-12-24 — kitchens QA fixes in review (JAZ-API-2)

- **Isolated kitchens QA (K-3..K-7) fixed on `feature/127-kitchens-qa-fixes`:** choosing a delivery day no kitchen fits for the address is `DAY_FULL` at once (K-3); English timeline lines name the kitchen in English and a reschedule comes before the kitchen it moved the job to (K-4); a kitchen user is named by the invited name and the kitchen's steps carry the kitchen as actor (K-5); a cooking order gets its job at confirmation whatever the flag (K-7). K-6 accepted (contract §5.8).

### 2026-12-24 — checkout days weigh the chosen address (JAZ-API-2)

- **#866 in review:** `GET /v1/customer/checkout/days` takes an optional `deliveryAddressId`, so a cooking cart's days weigh the kitchens of the chosen address's zone before any day is saved (the first checkout showed days place-order then refused with `DAY_FULL`). Only the customer's own address counts; without it nothing changes (1.0). The app passes it (JAZ-MOB).

### 2026-12-24 — OCC-API-2 in review (JAZ-API)

- **#122 occasion payments (API) in review:** on `feature/122-occasion-payments` (migration `20261223000400_occasion_payments`): `pay` (deposit, balance, full) and `balance-cod`, one order per request holding the carcasses, preparing held until the balance is paid or set to cash (`OCCASION_BALANCE_UNPAID`), refunds across both payments newest first, the balance-due, overdue and D-3/D-1 reminder jobs. Ordinary orders keep the same numbers (`order-money-regression` e2e).

### 2026-12-24 (evening, after the pause) — final Part 3 QA restarts on develop `88309eac` (manager)

- **Merged:**
  - #882: the STATUS log before the pause.
  - #885: occasions validation errors use `details [{field, constraints}]` (#884).
  - #886: the kitchens flag is checked before the body (#127).
  - #888: the dashboard shows the error state when the feature flags can't be read (#832).
  - #889: the mobile Services tab scrolls instead of overflowing on small phones (#136). It replaced #887, which was closed because its branch name had no issue number.
- **Docker** works again. The final isolated QA starts from the beginning on develop `88309eac`. It includes a full occasion journey on staging, run in the customer's order: request, admin quote, accept, deposit, balance, then cancel and refund (plan row OCC-84). That journey is the evidence for #124's staging criterion.
- **Still open:** #121, #124 and #133, plus the epics #119, #125, #130 and #134. The manager closes them once the final QA comes back clean; the closing comments are drafted.
- **Progress:** v1.1 Part 3 is at 54%, and the project ring at 72% (116 of 161 units). Every flag is still off in production.

### 2026-12-24 (night) — Part 3 dashboards and journeys merged; QA fixes in; final QA waits for Docker (manager)

- **Merged:**
  - **Dashboard:**
    - #872: cooking jobs and the kitchen board on the generated client, plus the cooking-job reschedule; closes #128, and the mocks and `contract.tmp.ts` are gone.
    - #867, #877, #880: dashboard fixes.
  - **Mobile:**
    - #868: cooking stages on the order timeline (#129, closed).
    - #875: the delivery address sent on checkout days.
  - **Tests:** #869, the cooking journey and the occasion with cooking; closes #136, so the #136 journeys are all in.
  - **API, QA fixes:**
    - #863: Adha board counts and the CSV.
    - #870: checkout days weigh the chosen delivery address.
    - #871: occasion QA findings.
    - #876: a late-captured retry no longer overcharges the wallet part; closes #873.
    - #878: occasion requests refuse mixing cooked and raw lines; closes #874.
    - #879: kitchens QA K-3, K-4, K-5 and K-7.
- **Still open:**
  - #121: occasions conversion.
  - #124 and #133: mobile leftovers.
  - The epics: #119, #125, #130, #134.
- **Blocked:** Docker Desktop's disk became read-only. The final isolated Part 3 QA is stopped until it is fixed, and nothing that needs Docker runs.
- **Progress:** v1.1 Part 3 is at 54%, and the project ring at 72% (116 of 161 units). Every flag is still off in production.

### 2026-12-24 (later) — occasions payments and cooking jobs merged; isolated QA running (manager)

- **Merged:**
  - #858: occasion deposits, balance payments and refunds; closes #122.
  - #851: cooking jobs, assignment and the kitchen board API; closes #127. Its changes: the per-request kitchen access check (KIT-R08), the cooking-job reschedule with D10 (the job stays or moves to another kitchen, otherwise `DAY_FULL`; never `unassigned`), and `reschedule-days`.
  - #842: cooking in products, order detail, board, operations and home in the dashboard.
  - #850: occasion order payments on the order page in the dashboard.
  - #854: the mobile occasion request flow (#124).
  - #860: rescheduling an Adha order to a slot in the dashboard.
  - #862: a pickup occasion order answers its request's window.
  - #861: the occasions journeys of the #136 test plan.
- **Still open:**
  - #121: occasions conversion.
  - #128: the kitchens dashboard, reopened. The admin cooking jobs page and the kitchen board still run on mocks until they are wired to the #851 routes, and the cooking-job reschedule isn't in the dashboard yet (`docs/frontend/not-built-yet.md`).
  - #124, #129 and #133: mobile leftovers.
  - #136: the cooking journeys.
- **Isolated QA:**
  - Occasions and Adha: 9 findings (1 MAJOR), being fixed.
  - Kitchens: the round is running.
- **Docs:** `docs/delivery/sprints/sprint-5.md` (KIT-API-2) now follows kitchens D-3: the meat leg to the kitchen is recorded on the job, not as a shipment.
- **Progress:** v1.1 Part 3 is at 36%, and the project ring at 70% (113 of 161 units). It was 42% before #128 was reopened, and no open PR links a Part 3 issue now, so none gets the half credit for being in progress. Every flag is still off in production.

### 2026-12-24 — kitchens and Adha merged (manager)

- **Merged:**
  - #835: kitchens, dishes and the cooking option API; closes #126 and adds `products.order_type`.
  - #849: Adha booking rules (season slots, isolated cart, no COD); closes #131.
  - #839: kitchens, cooking jobs and the kitchen board in the dashboard. It closed #128, even though the wiring in #842 is still open.
  - #855: the Adha day board and export in the dashboard; closes #132.
  - #837: mobile cooked dishes and "cook it for me" (#129).
  - #853: the mobile Adha season flow (#133).
  - #852: the Adha journeys of the #136 test plan, which set ADH-07, ADH-16, ADH-61 and ADH-67 to today's code.
- **Open:**
  - #851: cooking jobs and the kitchen board API, #127, which adds `POST /admin/cooking-jobs/:id/reschedule` (kitchens §5.7).
  - #842: the kitchens wiring in the dashboard.
  - #854: the mobile occasions flow, #124.
  - #121 and #122: occasions conversion and payments.
- **Test plan:** new rows for the cooking-job reschedule (KIT-A14 to A19) and for the slot choice when an Adha order is rescheduled (ADH-69 to ADH-72).
- **Progress:** v1.1 Part 3 is at 42% and the project ring at 71% (112 of 161 units). Every flag is still off in production.
- **For the final QA:** the per-request guard does not read an admin's `disabled_at`, and no route sets it. A staff member is cut off by deactivation through `PATCH /v1/admin/staff/:userId` (ADH-61). This predates Part 3.

### 2026-12-23 (night) — first Part 3 PRs merged (manager)

- **Merged:**
  - #829: flags API.
  - #833: flags dashboard.
  - #838: Adha season configuration API, the first part of #131 (#131 was closed by mistake and reopened).
  - #843: Adha season settings and daily board in the dashboard; refs #132.
  - #844: occasion requests, estimate, quote and expiry API; refs #121, which stays open for the conversion to orders.
  - #840: occasions queue, quoting and settings in the dashboard; closes #123.
- **Open (draft):**
  - #835: kitchens API, #126.
  - #839 and #842: kitchens dashboard, #128.
  - #837, #841 and #845: mobile, #129 #124 #133.
- **Progress:** v1.1 Part 3 is at 29% and the project ring at 69% (109 of 161 units). Every flag is still off in production.

### 2026-12-23 (evening) — Part 3 decisions (manager)

- **Flags in production:** `occasions`, `kitchens` and `adha` are turned on in production only after v1.1 is the forced minimum version. With `adha` on, a 1.0 app would see Adha products but couldn't finish the purchase (`ADHA_SLOT_REQUIRED`). Staging runs with them on.
- **Points:** occasion orders earn points on items only, as every other order does (contract Ex A: 3,000, not 3,025).
- **Occasion quotes:** accepting an expired quote answers 409 `OCCASION_QUOTE_EXPIRED`. Cancelling an occasion takes an `Idempotency-Key` under the same rule as the order cancel.
- **Occasions with cooking:** these are delivery only, and pickup answers `FULFILMENT_NOT_SUPPORTED`. API-1 updates the occasions contract (Ex C becomes a delivery).
- **Dish cost:** there is no report in Part 3. The cost is only recorded, for finance later (out of scope).
- **Adha slaughter list:** it is the admin export only. The vendor side is listed in `docs/frontend/not-built-yet.md`.
- **Admin refund field:** the admin cancel amount is `refundHalalas`.

### 2026-12-24 — KIT-API-2 in review (JAZ-API-2)

- **#127 cooking jobs, assignment and the kitchen board (API) in review:** PR #851 on `feature/127-cooking-jobs-kitchen-board` (contract `docs/contracts/v11-part3/kitchens.md`, migration `20261223000200_cooking_jobs`). A cooking job per cooking order at confirmation, auto-assigned to the nearest fitting kitchen with its day load; the admin jobs routes (assign, meat sent, reschedule with an Adha slot, reschedule days); the kitchen board; the kitchen's ready moving the order to ready and the kitchen as the shipment's pickup; the kitchen fit on checkout days and place-order; the cooking timeline and the dashboard alert. A deactivated kitchen user is refused at once (403 `ACCOUNT_DISABLED`, manager).

### 2026-12-23 (later) — KIT-API-1 in review (JAZ-API-2)

- **#126 kitchens, dishes and the cook option (API) in review:** PR #835 on `feature/126-kitchens-dishes-cooking-option` (contract `docs/contracts/v11-part3/kitchens.md`, migration `20261223000100_kitchens`). It covers the admin kitchens and their users, dishes, product `orderType` and cook options, the cook line in pricing, cart and orders (cooking carts are isolated), `/kitchen/me`, `cookingAssignLeadMinutes` and `hasCookingJob` on the order list. Cooking jobs, assignment, the kitchen board and the kitchen fit on checkout days are #127.

### 2026-12-23 (later) — OCC-API-1 in review (JAZ-API)

- **#121 occasion requests (API) in review:** the `occasions` module on `feature/121-occasion-requests` (contract `docs/contracts/v11-part3/occasions.md`, migration `20261223000300_occasions`): public types, the customer flow up to accept, change and cancel, the admin queue, quote, reject and settings, the quote-expiry job and the three occasion notifications. Payments and the order are #122.

### 2026-12-23 (later) — Part 3 contracts locked; building started (manager)

- **Contracts merged and locked:** `docs/contracts/v11-part3/adha.md` (#828), `kitchens.md` (#830) and `occasions.md` (#831). From now on, a contract change needs the manager's OK and an edit to the same file in the API PR.
- **Flags PR merged (#829):** it adds `occasions`, `kitchens` and `adha` to the feature flags; they stay off in production.
- **Building started:** the API, dashboard and mobile tracks are working against the merged contracts. `products.order_type` (`ready_meat`, `cooked`, `adha`) is part of #126.
- **Test plan:** `docs/qa/special-services-test-plan.md` (#827) now uses the contracts' values.

### 2026-12-23 — v1.1 Part 3 started (manager)

- **Part 3 started:** occasions (#119 #121–#124), kitchens (#125–#129) and Eid al-Adha (#130–#133), with the service journeys (#134 #136). The working rules, owners, reserved migration timestamps (`20261223000100`–`0500`) and the Definition of Done are in `docs/delivery/v11-part3-playbook.md`.
- **Contract first:** each API owner opens a docs-only contract PR under `docs/contracts/v11-part3/`; clients build against the merged contracts.
- **Flags:** the new `occasions`, `kitchens` and `adha` flags stay off in production.
- **Progress:** `current` in `docs/delivery/v11-parts.json` is now 3.

### 2026-12-22 (later) — second production deploy (manager)

- **Production deploy:** production now runs develop `9532ba7d`, with the QA9 and QA10 fixes and the card-refund ledger (#752, with #802). Migration `20261222000100_payment_ledger_order_refund` is applied.
- **Flags:** every `features.*` flag is still **off** in production.
- **Not changed:** the landing site and Caddy were left as they were.
- **QA:** isolated QA rounds 9 and 10 found 0 open majors.

### 2026-12-22 — v1.1 backend in production; Part 2 closed (manager)

- **Production deploy:** production now runs develop `b938beae` (deployed 2026-12-22). Migrations are applied through `20261220170000`. Every `features.*` flag is **off** in production, so build 4 sees no change; staging has all of them on.
- **Not changed:** the landing site and Caddy were left as they were. Production still serves the old static landing page; Kerolles' new site in `apps/landing` is not deployed.
- **Part 2 is closed:** QA rounds 6, 7 and 8 came back clean, and #654, #645, #644 and #581 are closed. The `current` part in `docs/delivery/v11-parts.json` stays 2 until the manager starts Part 3.
- **Swagger** is off in production; use staging's `/docs` page for the API reference (docs/frontend/README.md).

### 2026-12-18 — v1.0.0 in App Store review; board audit; update v1.1 planned (owner)

- **v1.0.0 build 4 was submitted to App Store review** on 2026-12-17. Production runs on our own server (`api.jazla-sa.com`, `dashboard.jazla-sa.com`), deployed by the manager. Nothing in v1.1 may change what build 4 sees, so every new feature is behind a feature flag that is off by default.
- **Board audit (2026-12-18):** #336, #406, #424, #436 and #438 were closed as done. 23 partly built issues got a comment "Status 2026-12-18 (board audit…)" listing what exists and what is missing; v1.1 builds only the missing part.
- **Update v1.1:** all remaining app and dashboard features in one update, built in six parts (table above).
- **Owner decisions:**
  - **No ZATCA e-invoicing.** Removed by the client. Epic #28 and #30, #31, #32 are closed as not planned; the tasks stay in `sprints/sprint-6.md`, marked removed. ADR-0006's seller-of-record and VAT decisions still stand.
  - **No delivery company.** Jazlah delivers itself: the admin moves the order statuses in the dashboard and records the courier by hand (the manual adapter from DLV-API-1). #97 DLV-DOC-1 and #99 DLV-API-2 are closed as not planned; #100 DLV-DSH-1 shrinks to manual delivery operations.
  - **The customer website and Tabby/Tamara** (#181–#183) are Kerolles' work in `apps/landing`.
  - **Sahm Al-Khair** is run by Jazlah itself, a licensed entity, with no external charity partner.
  - **Operating numbers** (commission %, deposit %, points rules, limits): we pick sensible defaults and make each one an editable setting. Every PR lists its defaults.
  - **Apple Pay** waits for Part 6 and the Frentex Apple account.
- `tools/backlog/sync.py` was run after these plan changes, and the removed and dropped issues were closed with the reason.

### 2026-11-29 — Sprint 3 stopping point: the COD demo runs end to end (owner)

- **Built by the owner's sessions** (the owner's call; Kerolles keeps payments, the gateway and the wallet): the real guest cart merge (#350, #61), admin per-vendor capacity (#346, #69), the coupon engine (#351, #62 closed), the scheduling test plan and e2e suite (#345, #73 closed), seed photos from the Figma design (#352), and the dashboard and app wiring (#342, #344, #354). Epics #60, #66 and #80 closed. Handover for Kerolles: `services/api/.claude/DECISIONS.md`, "Handover to Kerolles — 2026-11-29".
- **Staging storage is on AWS S3** (`us-east-2`), not Cloudflare R2: the API uploads with S3 presigned POST and R2 doesn't support it (#343; staging guide step 7). The access key is to be rotated by the owner.
- **Demo APK:** the Staging APK workflow builds `jazla-staging-apk` on each push to develop that touches `apps/mobile` (#343).
- **Checked live on staging (2026-11-29):** in Arabic on an emulator, guest cart → sign-in 0500000001 → merge → coupon `JAZLA10` (−19.00 on 190.00) → COD order `JZ-261129-0002` (171.00) → «طلباتي» and the order detail with the discount; on the dashboard the admin sees the discount and coupon usage 1, confirms the order and moves it to ready; capacity and coupons e2e-api run against the real API in CI; the design photos show in the app and the dashboard.
- **Deferred:** Google Maps keys are task HRD-INF-4 (#348, Sprint 7, needs the client); until then the app shows the mock map.
- **Found, not built:** three design items with no task (a gift-box packaging option, "notify me when back in stock", the fulfilment badge's frame), for the owner to decide.
- **Staging incident:** one API deploy hung 15 min at `prisma migrate deploy` on Neon and Render timed it out; a manual redeploy went live in 4 min.

### 2026-11-23 — Sprints 1 and 2 released; Sprint 3 frontend done; Sprint 3 backend to Kerolles (owner)

- **The stopping point:** Sprint 1 and Sprint 2 are closed, frontend and backend. The Sprint 3 frontend is closed. The Sprint 3 backend starts from the merged contract (#314, 39 operations answering 501 with `details.task`) and is **Kerolles' work**. The handover is in `services/api/.claude/DECISIONS.md` (#315).
- **Release v0.2.0** (`release/v0.2.0` → `main`, tags `v0.1.0` and `v0.2.0`). Sprint 1 was never released on its own, so it ships in the same release and both tags point to it.
- **Closing rule** (CONTRIBUTING.md §5, "When an issue closes"; one line in every sprint file):
  - An issue closes on its own acceptance criteria, each proven by a test in CI.
  - A frontend task built ahead of the API closes when it is wired to the merged contract with HTTP-layer tests. The staging check moves to the backend task and the release.
  - Client inputs never block a task.
- **Checked live on staging (2026-11-23):**
  - Sign-in for admin, vendor (`?panel=vendor`), kitchen (`?panel=kitchen`) and all panels.
  - A customer phone is refused on the dashboard but accepted on `/vendor/apply`.
  - Sign-out after the fix in #313.
  - Swagger `/docs`.
  - Search: «نعيمي», «نعيمى» and "naimi" each return 10 products.
  - Coverage: central Riyadh is covered and Jeddah is not.
  - Customer journey: OTP, then profile, then an address on the map.
  - The Sprint 3 dashboard pages show «قريبًا» on the API's 501.
  - The Sprint 2 vendor and product flows run against the real API in CI (`e2e-api`, #313); the app product page and search were run on staging from the simulator (#310).
- **Moved with a reason:**
  - No Firebase App Distribution build yet: the mobile staging flavour runs from a simulator against staging. It moves to the first device-testing round.
  - Staging object storage is still disabled (step 7.5 of the staging guide), so images show placeholders.
- **CI fix (#319):** the progress dashboard workflow no longer cancels its own runs. Issue events run on develop's head commit, so its cancelled checks had made Render's "After CI Checks Pass" skip the deploys of #313, #317 and #318.
- **Left for the backend (Kerolles), listed in `docs/frontend/not-built-yet.md`:**
  - Store hours, pickup with instructions and the visits switch (VND-API-2 #44 leftovers).
  - `orderType` and `isFeatured` on products (CAT-API-1 #48 leftovers).
  - The Sprint 3 contract gaps found while wiring: pickup details before the method is saved, the order summary in the list, saved cards, the platform support number, first-order coupons, and the realtime socket.
- **Product questions, no task yet:** a gift-box packaging, back-in-stock alerts, the fulfilment badge, a store tagline and street address, and SKU, minimum quantity and preparation time on products.
- **Progress:** 71 of 205 issues closed, up from 46 on 2026-11-22.

### 2026-11-22 — Hosting and ZATCA decided; staging closed (owner)

- **#8 closed:** staging was checked live on Render (see the last comment on #8).
- **ADR-0003 accepted** (client agrees). Staging stays on free tiers in Frankfurt. Production goes to Google Cloud Dammam through CNTXT, with Oracle as the fallback. The external accounts are listed in `docs/accounts.md`.
- **ADR-0006 accepted.** Jazlah is the seller of record for every order, with one invoice per order. The integration with ZATCA is direct, behind `integrations/zatca`.
- **Payments and SMS** are built against fake or sandbox providers behind their ports until the client's keys arrive.

### 2026-11-21 — The core team takes over the API and staging (owner)

- **Kerolles is paused** on Jazlah for now. The core team builds the API and staging itself, in its own sessions, on Kerolles' structure and conventions (`services/api/CLAUDE.md`, `.claude/DECISIONS.md`, the patterns of #228–#244). No rewrite: same modules, ports, Prisma migrations, error codes and e2e on a fresh DB.
- **Order:** (A) the Sprint 2 API gaps from the lead review (incompatible pairs, server `PricingService`, public product availability, review queue, permission code, flaky logging test) so the Sprint 2 screens get wired and their issues close; (B) Sprint 3 API in the MP-1 order, each contract merged first so the clients use the generated client.
- **Staging on free tiers first:** Kerolles' Render blueprint (#246) is taken over and run on free instance types with `*.onrender.com` addresses (no domain or DNS change); paid plans and the Saudi-region decision (#7, `needs-client`) come later.
- **Closing rule while staging is not up:** a screen issue closes when it runs on the real API with an e2e test green in CI; a staging smoke check follows once staging is live.
- For Kerolles when he returns: this entry, the PR list, and each decision recorded in `services/api/.claude/DECISIONS.md`.

### 2026-11-21 — Sprint 2 UI built and reviewed; Sprint 3 UI starts

- **Sprint 2 UI is merged:** mobile #276 #277 #278 (+ review fixes #282), dashboard #275 #279 #280 #281 (+ review fixes #283). Design QA and a lead review ran; all frontend findings are fixed except those waiting on the API. #45 #46 #51 #52 #55 #56 #57 stay open (`Refs`) until each screen is verified on the real API / staging.
- Most Sprint 2 screens already use the generated client (the vendor and catalog endpoints were in `openapi.json`); the dashboard has e2e tests for all four flows against the real API.
- **Waiting on the API:** incompatible cut × packaging rules are global and block publishing, and the public product doesn't carry them, so the Sprint 2 exit demo "one incompatible combination blocked in the app" is not yet possible; pricing interface and error codes; public product availability / per-size stock / non-null size ids; review-queue support; a distinct permission-denied code; the flaky `logging.e2e-spec.ts`. Sent to the API owner.
- Sprint 3 design specs exported: `docs/design/spec/sprint-3.txt` (61 screens and states). CRT-DSH-1 (coupons) has no Figma frame; it is built from the design system and recorded in `docs/design/signoff.md`.

### 2026-11-20 — Frontend runs ahead of the API (owner)

- **The client approved the full design** (DSN-DES-2 #204 closed).
- **UI first, on mocks:** the app and dashboard build the screens of Sprints 2, 3, 4 … ahead of the API, one sprint at a time (build → design QA + lead review → fixes → next sprint). Kerolles builds the API in parallel. Mocks follow the shapes in the sprint file (or a merged `openapi.json` contract) and sit behind the repository/backend interface, listed in `docs/frontend/not-built-yet.md`.
- A screen PR built on mocks says `Refs #N`; the issue closes with the PR that wires it to the real API.
- Sprint 2 design specs exported: `docs/design/spec/sprint-2.txt` (102 screens and states).

### 2026-11-18 — Scope decisions by the owner (Abdulrhman)

- **No customer website.** Customers use the mobile app only. The 13 `*-WEB-*` feature tasks were removed from the sprints and kept in `docs/delivery/archive/web-tasks-2026-11-18.md`; `APP-WEB-1` is now the Tailwind preset for the dashboard and `HRD-WEB-1` the dashboard and public-page readiness. `apps/web` is not to be built.
- **One public page on the domain** (download the app, join as a vendor): `CMS-DSH-2`, Sprint 6, inside the dashboard app.
- **Loyalty points, stories and Sahm Al-Khair are in the launch scope.** Epics LOY, STY and CHR moved from post-launch to Sprint 6. They were placed there because their dependencies land in Sprints 3 and 4; the sprint was not re-sized. Their design was done on 2026-11-13.
- **Vendor applicants are answered by email** (received, approved, rejected); SMS is for the sign-in code plus one SMS on approval: `NOT-API-2`, Sprint 4. The API has no mail integration yet.
- **Latin brand name: JAZLA**, as written in the client's logo. The repo, package and file names still say Jazlah and were not renamed.
- **Verification codes are 6 digits** (the API default, `AUTH_OTP_LENGTH=6`), for customers and staff (owner, 2026-11-18). Figma draws 4 cells; the apps show 6 and that is an accepted difference from the design.
- **Build fonts: Readex Pro and El Messiri for now, in the app and the dashboard.** Figma stays in Thmanyah. Thmanyah is not bundled until its licence is checked at the end of the build; `docs/design/tokens.json` holds both (`family` = build, `designFamily` = Figma). Design QA compares size, weight and line height, not the font family.
- The plan is 150 tasks after this change (161 before). `tools/backlog/sync.py` was run on 2026-11-18 (new issues: NOT-API-2 #252, CMS-DSH-2 #253), and the 13 removed web issues (#21, #27, #58, #59, #65, #72, #86, #87, #95, #102, #135, #153, #171) were closed as not planned.

### 2026-11-09 — Planning

- Repo `frentex-tech/jazlah` created (private), `main` + `develop` (default), merge rules and PR policy check.
- Delivery plan written in `docs/delivery/` (7 sprints + post-launch). Board, milestones, epics, tasks, sub-issues and dependencies generated by `tools/backlog/sync.py`.
- Progress dashboard issue and its daily workflow added.
- Note: the bootstrap commits were pushed directly to `main` and `develop` before the branching rules took effect. From Sprint 1 on, everything goes through PRs.
