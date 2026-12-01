# Geidea sandbox: manual test

A by-hand check of the Geidea provider (#77) against the Geidea sandbox merchant. CI never reaches Geidea; this is the only place the real API is exercised. Never commit or paste the credentials: they go in your local `.env` (or the staging service's environment) only.

Geidea stays refused when `DEPLOYMENT_ENV=production` until the ledger (#399) lands. Design and assumptions: `.claude/DECISIONS.md`, "Geidea provider, #77".

## 1. Configure

In `services/api/.env` (values from the Geidea merchant portal, sandbox account; never commit them):

```
PAYMENT_PROVIDER=geidea
PAYMENTS_PUBLIC_BASE_URL=<the public https origin of this API>
GEIDEA_PUBLIC_KEY=<sandbox merchant public key>
GEIDEA_API_PASSWORD=<sandbox API password>
# Leave empty for the KSA hosts:
GEIDEA_BASE_URL=
GEIDEA_HPP_BASE_URL=
```

`PAYMENTS_PUBLIC_BASE_URL` builds the callback URL (`/v1/webhooks/payments/geidea`). Geidea only calls an `https` URL it can reach:

- **Staging** (Render, https): callbacks arrive; this is the full test.
- **Local**: Geidea cannot reach `localhost`. Either expose the API through an https tunnel and use its origin, or skip callbacks: reading the order asks Geidea for the status (at most once per 10 s), which confirms it too.

Then `pnpm infra:up`, `pnpm db:deploy`, `pnpm db:seed` (prints the development review accounts), `pnpm start:dev`. The API refuses to start if a required Geidea variable is missing.

## 2. Place a card order

Sign in as a development customer (review account from the seed), fill the cart and choose a day, as in the app, then:

```
POST /v1/customer/orders
Idempotency-Key: <new UUID>
{ "paymentMethod": "card", ... }   # or "mada"
```

Expect `order.status: "pending_payment"`, `order.expiresAt` 15 minutes ahead, and `payment.nextAction.redirectUrl` of the form `https://www.ksamerchant.geidea.net/hpp/checkout/?<session id>`. Placing from the app opens this page itself.

## 3. Pay on the hosted page

Open `redirectUrl` in a browser (the app uses a WebView and watches for `returnUrl`). Pay with Geidea's sandbox test cards, listed at https://docs.geidea.net/docs/test-cards (do not copy card numbers into the repository). Run it three times, one order each:

1. a **Visa** test card,
2. a **Mastercard** test card,
3. a **mada** test card (place that order with `"paymentMethod": "mada"`).

Also try one declined card from the same page, and one session closed without paying.

After paying, the browser goes to `returnUrl` (`/v1/webhooks/payments/geidea/return/<orderId>`). In a desktop browser that page answers 404: expected, the app intercepts it and never shows it.

## 4. Check the order

```
GET /v1/customer/orders/<orderId>
```

Expect `status: "confirmed"` for a paid card (`cancelled` only if 15 minutes passed first; then a late capture is refunded, step 5). A declined card leaves the order `pending_payment` until it is paid again (`POST /v1/customer/orders/<id>/payments`) or expires. In the database, `payments.status` is `captured` and `payment_events` holds one row per callback (staging).

What to note for Geidea and DECISIONS.md: the real callback body (field names and casing), the `timestamp` format Geidea accepts, the `status` / `detailedStatus` values seen, and whether the callback signature verified. A callback refused with 401 in the logs (`Rejected payment webhook signature`) means the body or signature assumption is wrong.

## 5. Refund

JAZLA refunds automatically only a late capture (an order already cancelled or paid by another attempt). To exercise it:

1. Place a card order and open the hosted page, but wait until the order is past `expiresAt` (15 minutes), then pay.
2. The callback (or the next read) finds the capture on a cancelled order: the order stays `cancelled`, a `refunds` row goes `pending` → `refunded`, and the audit log has `payments.payment.late_captured`.
3. In the Geidea merchant portal the order shows as refunded. Geidea then posts a refund callback; it must answer 200 and change nothing.

A refund for any other reason is not built yet (Sprint 4); do it from the Geidea merchant portal and expect JAZLA to log "Geidea reports a partial refund made outside JAZLA" for a partial one.
