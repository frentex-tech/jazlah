# Geidea sandbox: manual test

A by-hand check of the Geidea provider (#77) against the Geidea sandbox merchant. CI never reaches Geidea; this is the only place the real API is exercised. Never commit or paste the credentials: they go in your local `.env` (or the staging service's environment) only.

Production accepts Geidea since the payment ledger (#399): captures and refunds are recorded in `payment_ledger_entries`. Design and assumptions: `.claude/DECISIONS.md`, "Geidea provider, #77".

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

While diagnosing a failed session, also set `GEIDEA_SESSION_DIAGNOSTICS=true` (refused in production). The warn line `Geidea call failed` (or `Geidea refused the call`) then lists the field names sent and the sent `timestamp`, `callbackUrl`, `returnUrl`, `currency` and `amount`, next to Geidea's `responseCode`, `responseMessage`, `detailedResponseCode` and `detailedResponseMessage`. Keys and the signature are never logged.

**Apple Pay must stay disabled on the Geidea merchant account** until Apple Pay support ships. We don't send `hideWallets`, because Geidea rejects it (110/111) when Apple Pay is off; the API refuses `paymentMethod: applepay` anyway.

`PAYMENTS_PUBLIC_BASE_URL` must be a public `https://` origin (the API refuses to start otherwise with Geidea). It builds the callback URL (`/v1/webhooks/payments/geidea`). Geidea only calls an `https` URL it can reach:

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

Expect `status: "confirmed"` for a paid card. A declined card leaves the order `pending_payment` until it is paid again (`POST /v1/customer/orders/<id>/payments`) or expires. In the database, `payments.status` is `captured` and `payment_events` holds one row per callback (staging).

What to note for Geidea and DECISIONS.md: the real callback body (field names and casing), the `timestamp` format Geidea accepts, the `status` / `detailedStatus` values seen, and whether the callback signature verified. A callback refused with 401 in the logs (`Rejected payment webhook signature`) means the body or signature assumption is wrong.

## 5. Refund

JAZLA refunds automatically only a late capture: a payment captured on an order that is already cancelled or already paid. That cannot be staged by hand: the Geidea session and our order both expire after 15 minutes, so the page cannot be paid after the order expires, and the app blocks a second attempt while one is open. The automated proof of that path is the e2e test `test/geidea-payments.e2e-spec.ts` ("refunds a late capture once and takes the refund callback without changing the order"), against a local Geidea stub.

On the sandbox, check the refund call itself with the dev-only script. It refunds one captured attempt in full through the payment port, the same `refund` call a late capture makes, and prints Geidea's answer. It changes nothing in the database (the attempt stays `captured`), and it refuses to run when `DEPLOYMENT_ENV=production`.

1. Take a payment you captured in step 3, for example the Visa one. Its ID is `payment.id` in the place-order response, or:

   ```
   SELECT id, status, amount_halalas FROM payments WHERE provider = 'geidea' ORDER BY created_at DESC;
   ```

2. Refund it:

   ```
   pnpm payments:geidea-refund-check <paymentId>
   ```

   Expected output (one line):

   ```
   {"paymentId":"<paymentId>","amount":"<SAR amount>","geideaOrderId":"<Geidea order ID>","status":"refunded"}
   ```

   The script asked Geidea for the attempt's orders first, found the paid one and sent the refund for the full amount. The merchant portal now shows that order as refunded.

3. Run the same command again. The output is the same line, but no refund was sent: Geidea already reports the amount refunded (`totalRefundedAmount`), so the provider answers "refunded" without calling the Refund API. This is the query-first rule that stands in for the idempotency key Geidea lacks. To confirm, the merchant portal shows a single refund on the order.

4. On staging, Geidea also posts a refund callback to the webhook. It must be answered 200 and change nothing (the order stays `confirmed`). Note its body and `detailedStatus` (DECISIONS.md assumes `Refunded`).

A failure prints `Refund failed: SERVICE_UNAVAILABLE` after the warn or error log: `Geidea refund found no paid order` means the payment was never captured at Geidea; `Geidea refused the call` gives Geidea's response codes.

A refund for any other business reason is not built yet (Sprint 4). A partial refund made in the merchant portal is reported on the next status check as "Geidea reports a partial refund made outside JAZLA".

## Troubleshooting

Failures log `Geidea call failed` or `Geidea refused the call` with Geidea's codes and messages; set `GEIDEA_SESSION_DIAGNOSTICS=true` (never in production) to see what was sent.

| responseCode / detailedResponseCode                      | Geidea's message                           | Cause and fix                                                                                                                            |
| -------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 110 / 078                                                | Invalid return url                         | The return URL is not public https (http or localhost is refused). Use an https tunnel or staging origin as `PAYMENTS_PUBLIC_BASE_URL`.  |
| 110 / 111                                                | Apple pay is toggled off for this merchant | Seen when `hideWallets` was sent with Apple Pay off. We no longer send it; keep Apple Pay disabled on the merchant account.              |
| — (401 in our log: `Rejected payment webhook signature`) | —                                          | The callback body or signature differs from the DECISIONS.md assumption: send the raw callback body (no card data) to the backend owner. |
