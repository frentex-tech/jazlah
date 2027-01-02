# Customer website runtime

```
Browser → Caddy (TLS, replace X-Jazla-IP) → Next standalone
  /ar/ and /en/ → prerendered server pages and local assets
  /bff/catalog/.../ → 30-second Next data cache → public catalog (except `/bff/catalog/vendors/{id}/visit-slots/` and `/bff/catalog/feed/.../`, which use `no-store`)
  /bff/session/ → encrypted anonymous session and synchronizer token
  /bff/.../ → method and path allowlist → Redis → Nest /v1
                                          ↳ one trusted X-Forwarded-For hop
```

Caddy is the only public entry point. The legacy GET proxy supports old bundles and rollback. No cookies or bearer tokens pass through that proxy. Production startup requires SITE_ORIGIN (canonical HTTPS origin without trailing slash), API_ORIGIN (internal Nest origin), REDIS_URL and SESSION_ENCRYPTION_KEY (32 random bytes encoded as hex). Optional API_TIMEOUT_MS sets the upstream BFF request timeout in milliseconds (integer 100–120000, default 6000; raise on staging when the API cold-starts). Generate the key outside the repository. All replicas share it. Key replacement expires sessions. See [production instructions](../../deploy/production/README.md).

## Phase 4

Use useBff() within the existing DataProvider. Pass a generated path from src/routes.ts, lowercase method and options including body, id, query, signal or idempotencyKey. For example, request('/v1/customer/me', 'get') calls /bff/me/. Map BffError.code to localized content and honor retryAfter. Keep order keys stable across ambiguous submissions. Never automatically retry a mutation. Run pnpm generate:api in apps/landing after a contract change.

The first mutation bootstraps a 15-minute guest cookie and obtains a CSRF token. OTP verification replaces both. Only the API decides whether the request response includes devCode. Never persist or log it. The browser receives principal and profileComplete after verification. Clear private queries on logout, identity change or expiry. No refresh endpoint is exposed.

Redis stores AES-256-GCM records bound to the session ID under jazla:web:sid: with the upstream refresh lifetime. On ACCESS_TOKEN_EXPIRED a compare-and-set replaces the ciphertext with a 15-second lock. Waiters read the replacement. A crash or ambiguous refresh leaves no reusable token. Never restore historical Redis sessions from backup with the same encryption key. Logout consumes the latest record before revocation. A failed upstream logout is reported even though local access is gone.

CI uses loopback HTTP fixtures and isolated Redis. It checks the production server before a separate gallery build. No customer UI or payment integration is exercised against live providers.

## Customer chat

Only visible chat pages open /bff/chat/events/ (30 seconds of grace when hidden). Allow unbuffered SSE with an idle timeout over 25 seconds. The Next worker shares one websocket to API_ORIGIN/rt per session across up to five tabs. Use sticky routing with multiple workers to share connections and close immediately on logout. Other workers check Redis on heartbeat. Events contain identifiers only. The browser reconciles through authenticated reads and polls every 15 seconds during outages. Never log cookies, credentials, chat payloads or location queries.
