# Registry: the index of shared code

What exists, by area. Before writing anything, read this index, then open the area file of **every area your task touches**; confirm in the code, which is the truth. Paths are relative to `services/api/`.

**Keeping it current.** An area file (`.claude/registry/<area>.md`, not loaded by default) has one line per building block: `- **Name** — \`path\` — a few words`; the detail is in that file's doc comment. The change that adds, renames, moves or deletes shared code (under `src/common/`, `src/infra/`, `src/integrations/`, and each module export) updates the line in its area file; a new area also gets its line below. Every shared source file is named by a line or sits in a folder whose line ends `[whole folder: <reason>]` (only a folder that is one unit); `node .claude/hooks/check-registry.mjs` enforces it, and fails on an area file not listed here.

**Lookup tables** (error codes, queue names, upload purposes, rate limits, audiences, the environment schema, SMS providers): extend, never duplicate; their lines are in the area files.

**Reserved names** (decided, not built; create them only under these names and record the path): **the realtime publishing port** in `src/infra/realtime/` (beside the gateway modules never import); **the masking helper** (phones and addresses in logs; the phone part is `maskPhoneNumber`, area phone).

**Reference implementations** (the first of each kind, which later ones copy): ARCHITECTURE.md, "Reference implementations".

<!-- entries-start: the check script reads every backticked path below this line, and the area files -->

## Used by nearly every task

- **AppError** — `src/common/errors/app-error.ts` — the one error class business code throws; codes in `src/common/errors/error-code.enum.ts`.
- **DbContext** — `src/infra/database/db-context.ts` — the client repositories and CRUD services query through.
- **TransactionRunner** — `src/infra/database/transaction-runner.ts` — opens transactions.
- **CurrentUser** — `src/common/decorators/current-user.decorator.ts` — the request's signed-in user.

## Areas

- **config** — `.claude/registry/config.md` — typed config, the environment schema, SMS provider names.
- **errors** — `.claude/registry/errors.md` — AppError, error codes, the error filter and body, validation pipe, language.
- **http** — `.claude/registry/http.md` — HTTP setup, API docs, error documentation, request id, health.
- **rate limiting** — `.claude/registry/rate-limiting.md` — `@RateLimit`, configured limits, the keyed `RateLimiter`.
- **auth** — `.claude/registry/auth.md` — audiences, the global guards, the vendor status checker, `@Public()`, `@CurrentUser()`, the auth module.
- **users** — `.claude/registry/users.md` — `UsersService`: users by phone, staff access.
- **media** — `.claude/registry/media.md` — `MediaService`, upload purposes, file type detection, file names.
- **database** — `.claude/registry/database.md` — Prisma setup, `DbContext`, transactions, after-commit, idempotency, error mapping.
- **queue** — `.claude/registry/queue.md` — queue registration, processors, job ids and options, schedules, queue names.
- **events** — `.claude/registry/events.md` — domain event base class, the event bus.
- **realtime** — `.claude/registry/realtime.md` — the /rt socket gateway, rooms, the publishing port, order notifications.
- **runtime** — `.claude/registry/runtime.md` — Redis, logger, shutdown deadline, `withTimeout`.
- **phone** — `.claude/registry/phone.md` — Saudi mobile and contact-number normalising, masking, LIKE escaping, the DTO decorator, Arabic digits, invisible format characters.
- **storage** — `.claude/registry/storage.md` — the storage integration and its fake.
- **sms** — `.claude/registry/sms.md` — the SMS integration and its fake, SMS text measuring.
- **mail** — `.claude/registry/mail.md` — the mail integration (Resend, or the log without a key) and its fake.
- **payments** — `.claude/registry/payments.md` — the payments integration and provider selection.
- **pagination** — `.claude/registry/pagination.md` — keyset lists: page query, cursor, `Page`, `keysetAfter`.
- **audit** — `.claude/registry/audit.md` — `AuditLogWriter`.
- **crypto** — `.claude/registry/crypto.md` — AES-256-GCM for data at rest.
- **money** — `.claude/registry/money.md` — `Money`: all halala arithmetic.
- **vendors** — `.claude/registry/vendors.md` — `VendorsModule` (the vendor status checker), the platform vendor, `VendorDirectory`.
- **catalog** — `.claude/registry/catalog.md` — `CatalogModule`.
- **time** — `.claude/registry/time.md` — `RiyadhCalendar` (the Riyadh business calendar) and the injectable `Clock`.
- **settings** — `.claude/registry/settings.md` — `SettingsModule`: the operations settings.
- **scheduling** — `.claude/registry/scheduling.md` — `SchedulingService` (which days), `CapacityService` (taking a place on a day).
- **cart** — `.claude/registry/cart.md` — `CartModule`: the server cart.
- **customers** — `.claude/registry/customers.md` — `CustomersModule`: profiles, marketing consent, addresses.
- **coverage** — `.claude/registry/coverage.md` — `CoverageModule`: delivery zones, `CoverageService` (is a point covered).
- **wallet** — `.claude/registry/wallet.md` — `WalletModule`: balances, the wallet ledger, `RecordWalletMovementUseCase`.
- **coupons** — `.claude/registry/coupons.md` — `CouponsModule`: admin coupons, `ValidateCouponUseCase`, `RedeemCouponUseCase`.
- **stories** — `.claude/registry/stories.md` — `StoriesModule`: pickup stories, their review and the public feed.
- **loyalty** — `.claude/registry/loyalty.md` — `LoyaltyModule`: the points ledger, earning, expiry and the admin rules.
- **charity** — `.claude/registry/charity.md` — `CharityModule`: Sahm Al-Khair sacrifices, shares and their payments.
- **occasions** — `.claude/registry/occasions.md` — `OccasionsModule`: occasion requests, quotes and their rules.
- **orders** — `.claude/registry/orders.md` — `OrdersModule`: orders, `CreateOrderUseCase`; `CheckoutModule`: placing an order; `OrderStatsModule`: the dashboard's aggregates.
- **refunds** — `.claude/registry/refunds.md` — `RefundsModule`: refunds of orders, cancelling with a refund, `RefundOrderUseCase`, `SumRefundsUseCase`.
- **finance** — `.claude/registry/finance.md` — `FinanceModule`: the vendor ledger, commissions, payouts and the finance reports.
- **dashboard** — `.claude/registry/dashboard.md` — `DashboardModule`: the admin and vendor dashboard home.

- **delivery integration** — `.claude/registry/delivery-integration.md` — delivery providers and typed port.
- **delivery** — `.claude/registry/delivery.md` — manual shipments and COD reconciliation.

- **freshness** — `.claude/registry/freshness.md` — private order freshness records and authorized media links.

- **push** — `.claude/registry/push.md` — push integration and test fake.
- **complaints** — `.claude/registry/complaints.md` — `ComplaintsModule`: complaints about received orders.
- **ratings** — `.claude/registry/ratings.md` — `RatingsModule`: ratings of received orders, public reviews, moderation.
- **staff** — `.claude/registry/staff.md` — `StaffModule`: staff, roles, permissions, audit log query.
- **notifications** — `.claude/registry/notifications.md` — durable customer notifications, devices and inbox.
- **cms** — `.claude/registry/cms.md` — `CmsModule`: home banners, pop-ups and static pages.
- **kitchens** — `.claude/registry/kitchens.md` — `KitchensModule`: contracted kitchens and their panel users.
- **cooking** — `.claude/registry/cooking.md` — `CookingModule`: cooking jobs, their kitchen and day load, the kitchen board.
- **adha** — `.claude/registry/adha.md` — `AdhaModule`: the Eid al-Adha season, its days and slots.
- **feed** — `.claude/registry/feed.md` — `FeedModule`: feed sellers, types, listings, buy requests.
- **chat** — `.claude/registry/chat.md` — `ChatModule`: conversations, messages, blocks; the feed ↔ chat ports.
- **moderation** — `.claude/registry/moderation.md` — `ModerationModule`: feed reports, bans.
