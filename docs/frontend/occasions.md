# Occasions («ذبائح المناسبات»)

A customer asks for carcasses for one event day (a wedding, an aqiqah…). The request is priced at once when it is small (an automatic quote), or waits for an admin to price it. The customer accepts the quote before it runs out, then pays a deposit and the balance (or all at once), online or the balance in cash. The full rules, shapes and worked examples are in the contract, [`docs/contracts/v11-part3/occasions.md`](../contracts/v11-part3/occasions.md): this guide is the map, the contract has the details.

Everything is behind the `occasions` flag (off by default), except the admin settings. While it is off, every other route below answers `FEATURE_DISABLED` (404): hide the Services tile, the CMS link `occasions`, the dashboard nav item and the counts.

## The request and its statuses

`needs_quote` → `quoted` → `accepted` → `deposit_paid` → `scheduled` → `fulfilled`, plus `cancelled` and `expired`. The labels and every transition are in the contract, §3.

- **Show buttons from `allowedActions` only.** The detail lists what the caller can do now: for the customer `accept`, `request_change`, `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel`; for an admin `quote`, `reject`. `pay_deposit`/`pay_full` show while `accepted`, `pay_balance` and `choose_cod_balance` while `deposit_paid` (`choose_cod_balance` only while cash is offered for occasions and the balance is within its cap). `cancel` stays while the order is not being prepared yet.
- **A quote runs out at `quoteExpiresAt`.** Any read after that moment shows the request `expired`, even before the minute job runs, and the customer gets the `occasion_expired` notification. From `expired` the customer can ask for a new quote (`request_change`) or cancel; once an order was made (`orderNumber` set) only cancel.
- **Money at a glance:** `paidHalalas` is what the `paid` parts of `payments` hold after refunds, and `balanceStatus` repeats the `balance` part's `status` (null without one). A part is `locked`, `due`, `pending` (an attempt under 10 minutes old: show «جاري الدفع», not a pay button), `paid`, `refunded` or `cod`. `balanceOpensAt` is when the deposit was paid, `balanceDueAt` when the balance is due, `balanceMethod` `online` or `cod`. `refunds` lists the order's refunds; `refundOnCancelHalalas` is what `cancel` would give back now (null while `cancel` is not allowed). `orderNumber` is the order made at the first payment. `city {ar,en}` has the same shape in the list rows (`GET /v1/customer/occasions`) and the details. A line's `cookDish` carries `extraHalalas` per animal; its `cookExtraHalalas` is that × `quantity`.
- Every action answers the full detail: the same body as the next `GET`, so replace what you show with it.
- Money is integer halalas with VAT included; `vatHalalas` is informational, never added. Dates are Riyadh days (`yyyy-MM-dd`), timestamps UTC.

## Customer app

| Endpoint | What it does |
|---|---|
| `GET /v1/public/occasions/types` | The occasion types (guest OK). An empty list: «لا توجد مناسبات متاحة». |
| `GET /v1/customer/occasions/products` | The products that can be requested, in the public product shape: build the animal chips from it. |
| `GET /v1/customer/occasions/availability` | `fulfilment`, and `addressId` for delivery: the earliest date, each day's status (`available`, `full`, `closed`) and `remaining` carcasses, the arrival windows, and the pickup point for pickup. `covered: false` gives no days. |
| `POST /v1/customer/occasions/estimate` | The price of the form as it is now (the create body without `notes`). Nothing is stored. It also says whether the request would wait for a quote. |
| `POST /v1/customer/occasions` | Sends the request, with an `Idempotency-Key` (a UUID per attempt). Answers 201 with the detail, already `quoted` or `needs_quote`. |
| `GET /v1/customer/occasions` | The customer's requests, newest first, paged by cursor. `nextAction` is the first allowed action. |
| `GET /v1/customer/occasions/{id}` | The detail («تفاصيل الطلب»). |
| `POST /v1/customer/occasions/{id}/accept-quote` | Accepts the quote. `OCCASION_QUOTE_EXPIRED` once `quoteExpiresAt` has come. |
| `POST /v1/customer/occasions/{id}/request-change` | `{ "note": "…" }` (1 to 500 characters): back to `needs_quote`; the old quote leaves `quote` and stays in the timeline. |
| `POST /v1/customer/occasions/{id}/pay` | `{ part: deposit \| full \| balance, method: mada \| card, channel?, locale? }` with an `Idempotency-Key`: answers `{ occasion, payment }`; open `payment.nextAction.redirectUrl` (null once nothing is left to pay). The first payment holds the day's carcasses and makes the order. The request moves on when the payment is captured (the webhook): reload the detail. Codes: `PAYMENT_METHOD_NOT_AVAILABLE`, `PAYMENT_IN_PROGRESS` with `details.paymentId` (only while the provider can't be asked about an open attempt of the deposit or full payment, or of the balance; otherwise an unpaid open attempt is cancelled and the new one starts, any method or part, #959; send a new `Idempotency-Key` for each new attempt after the page closes, the same key answers the same payment), `DAY_FULL` (nothing charged), `OCCASION_QUOTE_EXPIRED`, `OCCASION_ACTION_NOT_ALLOWED`, `IDEMPOTENCY_KEY_REUSED`. |
| `POST /v1/customer/occasions/{id}/balance-cod` | No body: the balance is paid in cash at delivery or pickup, and the request is `scheduled`. `PAYMENT_METHOD_NOT_AVAILABLE` (`details.method` `cod`) while cash is not offered for occasions or the balance is above its cap; `PAYMENT_IN_PROGRESS` (`details.paymentId`) only while the provider can't be asked about an open balance attempt (an unpaid one is cancelled, #959). A card capture of the balance that still arrives later is refunded whole to that card. |
| `POST /v1/customer/occasions/{id}/cancel` | With an `Idempotency-Key`, `{ reason?, refundTo?: card \| wallet }`. After a payment it cancels the order too and refunds `refundOnCancelHalalas`: to the card (the newest payment first) or to the wallet in one movement. Before any payment (an order still waiting for its first payment, also once `expired`) it cancels that order with nothing to refund. `CANCEL_NOT_ALLOWED` once the order is being prepared. |

**Cut, packaging and exclusions are optional on a line.** Without them the product's first cut and first packaging are priced, so the simple chip form always has a price. A line may carry a `cookDishId` among the product's cook options (only while kitchens are on): its extra is added per animal and the order's items carry the dish. A dish the product doesn't offer is `COOK_OPTION_INVALID` with `details.lineIndex`; with pickup it is `FULFILMENT_NOT_SUPPORTED` (cooking is delivery only).

**Sending the form.** The checks and their codes are in the contract (§5.1): the day (`DAY_NOT_AVAILABLE` with `details.reason` `PAST_CUTOFF`, `CLOSED` or `OUTSIDE_HORIZON`; `DAY_FULL`), `ADDRESS_NOT_COVERED`, `ORDERING_PAUSED`, `OCCASION_PRODUCT_NOT_OFFERED` (`details.productId`), and the product checks of the cart (`details.lineIndex`). A day that fits at sending is not held: the carcasses are held at the first payment, which answers `DAY_FULL` when the day filled up meanwhile, and given back when the order is cancelled before preparing (or the quote runs out while the order waits unpaid).

## Admin dashboard

The queue, the detail, quoting and rejecting need the `orders` area; the settings need `settings` (and stay open while the flag is off, to set things up before launch).

| Endpoint | What it does |
|---|---|
| `GET /v1/admin/occasions` | The queue: `status`, `balanceOverdue`, `q` (number, customer name or mobile), `from`/`to` on the event day. Each row has `orderNumber` and `balanceOverdue`. Without `status`, `needs_quote` rows come first, then the rest newest first. |
| `GET /v1/admin/occasions/counts` | How many requests are in each status, whatever the filters: the tabs' badges. |
| `GET /v1/admin/occasions/{id}` | The admin detail: the customer detail plus `customer` and `quote.quotedBy`, with the admin `allowedActions`, and without `refundOnCancelHalalas` and `paymentMethods`. |
| `POST /v1/admin/occasions/{id}/quote` | `{ carcassUnitHalalas, servicesHalalas, deliveryHalalas, note }`: from `needs_quote` or `expired`, else `QUOTE_NOT_ALLOWED`. The customer gets `occasion_quoted`. With a linked animal (`linkedAnimal`), the API adds the animal's own line at its agreed price (`lines[].reservedAnimalId` set); the carcass price is for the customer's lines only. Show `linkedAnimal` and `prepaidHalalas` in the detail; `OCCASION_QUOTE_COVERED_BY_ANIMAL` when the total leaves nothing to pay (a guard: the animal line already keeps the total above the prepaid amount, so it doesn't fire today; keep its message). |
| `POST /v1/admin/occasions/{id}/reject` | `{ "reason": "…" }`: cancels a request with no payment (an order still waiting for its first payment is cancelled with it); the customer gets `occasion_rejected`. |
| `GET /v1/admin/occasions/settings`, `PUT /v1/admin/occasions/settings` | The occasions settings (a full replace): products offered, carcasses per day, review thresholds, quote validity, deposit, windows. Ranges in the contract, §9. |

The payments, refunds and preparation are on the request's order (`/v1/admin/orders/{id}`): its timeline has one `payment_captured` per payment with `occasionPart`; preparing an occasion order answers `OCCASION_BALANCE_UNPAID` until it is paid or the balance is in cash.

Any other action out of turn is `OCCASION_ACTION_NOT_ALLOWED` with `details.status` and `details.action`: reload the request.

## Notifications

`occasion_quoted` (an admin's quote, not the automatic one), `occasion_rejected` (with the reason) and `occasion_expired` open the request: `data.route` is `occasion` and `data.id` the request id. The texts are in the contract, §10.

The payment notifications open the request the same way: `occasion_balance_due` 24 hours before `balanceDueAt` while the balance is still due, `occasion_balance_overdue` at `balanceDueAt` if it is still due (the request stays `deposit_paid`; the admin sees `balanceOverdue`), and the event reminders `occasion_reminder_d3` and `occasion_reminder_d1`, from 09:00 Riyadh three days and one day before the event, for requests in `deposit_paid` or `scheduled`. Each comes once. The balance-due, overdue and d1 notifications also go by SMS.
