import { QueryClient } from "@tanstack/react-query";
import { BffError, bffClient } from "../src/client";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { NextRequest } from "next/server";
import { GET as handle } from "../src/app/bff/[...parts]/route";
import { db } from "../src/server/session";
import { config } from "../src/server/config";

after(() => {
  db().disconnect();
});

test("mock customer API and shared Redis", async (t) => {
  const { api, site } = config();
  assert.equal(api, "http://127.0.0.1:3999");
  let refresh = 0,
    logout = 0,
    fail = false,
    limited = false,
    dev = true;
  const tokens = (n: number) => ({
    accessToken: "mock-access-" + n,
    refreshToken: "mock-refresh-" + n,
    accessTokenExpiresInSeconds: 900,
    refreshTokenExpiresInSeconds: 86400,
  });
  const upstream = createServer(async (req, res) => {
    assert.equal(req.headers["x-forwarded-for"], "203.0.113.9");
    assert.equal(req.headers.forwarded, undefined);
    assert.equal(req.headers.cookie, undefined);
    let raw = "";
    for await (const piece of req) raw += piece;
    const input = JSON.parse(raw || "{}");
    function json(data: unknown, status = 200) {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    }
    if (limited) {
      res.setHeader("Retry-After", "37");
      return json({ code: "RATE_LIMITED" }, 429);
    }
    switch (req.url) {
      case "/v1/public/auth/otp/request":
        assert.deepEqual(input, { audience: "customer", phone: "fixture" });
        return json({
          devCode: dev ? "fixture" : undefined,
          expiresInSeconds: 300,
          resendAfterSeconds: 60,
        });
      case "/v1/public/auth/otp/verify":
        assert.equal(input.devicePlatform, "web");
        assert.equal(input.audience, "customer");
        return json({
          ...tokens(0),
          principal: { id: "customer" },
          profileComplete: false,
        });
      case "/v1/customer/me":
        if (req.method === "DELETE") {
          res.writeHead(204);
          return res.end();
        }
        return req.headers.authorization === "Bearer mock-access-0"
          ? json({ code: "ACCESS_TOKEN_EXPIRED" }, 401)
          : json({ id: "customer", phone: "fixture" });
      case "/v1/public/auth/refresh":
        refresh++;
        assert.equal(input.refreshToken, tokens(0).refreshToken);
        if (fail) return res.destroy();
        await new Promise((resolve) => setTimeout(resolve, 100));
        return json(tokens(1));
      case "/v1/public/auth/logout":
        logout++;
        assert.equal(input.refreshToken, tokens(1).refreshToken);
        res.writeHead(204);
        return res.end();
      default:
        assert.fail("Unexpected request");
    }
  }).listen(3999, "127.0.0.1");
  t.after(() => {
    upstream.close();
  });
  await once(upstream, "listening");
  let cookie = "",
    csrf = "";
  async function call(
    path: string,
    method = "GET",
    extra: Record<string, string> = {},
  ) {
    const req = new NextRequest(site + "/bff/" + path + "/", {
      method,
      headers: {
        host: new URL(site).host,
        origin: site,
        cookie,
        "x-csrf-token": csrf,
        "x-jazla-ip": "203.0.113.9",
        "x-forwarded-for": "192.0.2.1",
        forwarded: "for=192.0.2.2",
        ...extra,
      },
      body:
        method === "POST"
          ? JSON.stringify({
              phone: "fixture",
              code: "fixture",
              audience: "admin",
            })
          : undefined,
    });
    const r = await handle(req, {
      params: Promise.resolve({ parts: path.split("/") }),
    });
    assert.equal(r.headers.get("cache-control"), "no-store");
    const raw = await r.text();
    assert.doesNotMatch(
      raw,
      /mock-access|mock-refresh|accessToken|refreshToken/,
    );
    return {
      status: r.status,
      data: JSON.parse(raw || "null"),
      headers: r.headers,
    };
  }
  async function login() {
    cookie = "";
    const guest = await call("session");
    cookie = guest.headers.get("set-cookie")!.split(";")[0];
    csrf = guest.data.csrf;
    const otp = "auth/otp/request";
    assert.equal((await call(otp)).status, 404);
    assert.equal((await call("admin/users")).status, 404);
    assert.equal((await call(otp, "POST", { "x-csrf-token": "" })).status, 403);
    assert.equal(
      (await call(otp, "POST", { origin: "https://foreign.invalid" })).status,
      403,
    );
    assert.equal(
      (await call(otp, "POST", { host: "foreign.invalid" })).status,
      403,
    );
    limited = true;
    const rate = await call(otp, "POST");
    limited = false;
    assert.equal(rate.status, 429);
    assert.equal(rate.headers.get("retry-after"), "37");
    dev = true;
    assert.equal((await call(otp, "POST")).data.devCode, "fixture");
    dev = false;
    assert.equal("devCode" in (await call(otp, "POST")).data, false);
    const login = await call("auth/otp/verify", "POST");
    const set = login.headers.get("set-cookie")!;
    for (const attr of [
      /^__Host-jazla_sid=/,
      /HttpOnly/,
      /Secure/,
      /SameSite=lax/i,
      /Path=\//,
      /Max-Age=86400/,
    ])
      assert.match(set, attr);
    assert.doesNotMatch(set, /Domain/i);
    assert.notEqual(set.split(";")[0], cookie);
    cookie = set.split(";")[0];
    csrf = login.data.csrf;
    const key = "jazla:web:sid:" + cookie.split("=")[1];
    assert.doesNotMatch((await db().get(key))!, /mock-refresh|mock-access/);
    assert.ok((await db().ttl(key)) > 86390);
  }
  await login();
  const results = await Promise.all(
    Array.from({ length: 8 }, () => call("me")),
  );
  assert.ok(results.every((r) => r.status === 200));
  assert.equal(refresh, 1);
  assert.equal((await call("auth/logout", "POST")).status, 204);
  assert.equal(logout, 1);
  assert.equal((await call("me")).status, 401);
  await login();
  fail = true;
  assert.equal((await call("me")).status, 401);
  assert.equal((await call("me")).status, 401);
  assert.equal(refresh, 2);
  fail = false;
  await login();
  assert.equal((await call("auth/otp/request", "POST")).status, 200);
  const verified = await call("auth/otp/verify", "POST");
  cookie = verified.headers.get("set-cookie")!.split(";")[0];
  csrf = verified.data.csrf;
  assert.equal(
    (await call("me", "DELETE", { "x-csrf-token": "" })).status,
    403,
  );
  assert.equal((await call("me", "DELETE")).status, 204);
  assert.equal((await call("me")).status, 401);
});

test("logout clears private queries before navigation", async (t) => {
  const cache = new QueryClient();
  cache.setQueryData(["me"], { phone: "fixture" });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { documentElement: { lang: "en" } },
  });
  t.after(() => Reflect.deleteProperty(globalThis, "document"));
  t.mock.method(globalThis, "fetch", async (url: string) =>
    url === "/bff/session/"
      ? Response.json({ authenticated: true, csrf: "fixture" })
      : new Response(null, { status: 204 }),
  );
  await bffClient(cache)("/v1/public/auth/logout", "post");
  assert.equal(cache.getQueryCache().getAll().length, 0);
});

test("Phase 7 BFF handlers: orders and notifications", async (t) => {
  const { api, site } = config();
  assert.equal(api, "http://127.0.0.1:3999");
  const orderId = "7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b";
  const missingId = "00000000-0000-4000-8000-000000000000";
  const notifId = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
  let cancelConflict = false;
  const upstream = createServer(async (req, res) => {
    let raw = "";
    for await (const piece of req) raw += piece;
    const json = (data: unknown, status = 200) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const u = new URL(req.url ?? "/", api);
    if (u.pathname === "/v1/public/auth/otp/verify") {
      return json({
        accessToken: "p7-access",
        refreshToken: "p7-refresh",
        accessTokenExpiresInSeconds: 900,
        refreshTokenExpiresInSeconds: 86400,
        principal: { id: "customer" },
        profileComplete: true,
      });
    }
    assert.equal(req.headers.authorization, "Bearer p7-access");
    if (u.pathname === "/v1/customer/orders" && req.method === "GET") {
      return json({
        items: [{ id: orderId, number: "JZ-261221-0001", status: "confirmed" }],
        nextCursor: u.searchParams.get("scope") === "current" ? "next-1" : null,
      });
    }
    if (u.pathname === `/v1/customer/orders/${orderId}` && req.method === "GET") {
      return json({ id: orderId, number: "JZ-261221-0001", status: "confirmed", canCancel: true });
    }
    if (u.pathname === `/v1/customer/orders/${missingId}` && req.method === "GET") {
      return json({ code: "NOT_FOUND" }, 404);
    }
    if (u.pathname === `/v1/customer/orders/${orderId}/cancel` && req.method === "POST") {
      assert.ok(req.headers["idempotency-key"]);
      const body = JSON.parse(raw || "{}");
      assert.equal(body.reason, "changed_mind");
      if (cancelConflict) return json({ code: "CANCEL_NOT_ALLOWED" }, 409);
      return json({ id: orderId, status: "cancelled", canCancel: false });
    }
    if (u.pathname === "/v1/customer/notifications" && req.method === "GET") {
      return json({ items: [{ id: notifId, readAt: null }], nextCursor: null });
    }
    if (u.pathname === "/v1/customer/notifications/unread-count" && req.method === "GET") {
      return json({ count: 3 });
    }
    if (u.pathname === `/v1/customer/notifications/${notifId}/read` && req.method === "POST") {
      res.writeHead(204);
      return res.end();
    }
    if (u.pathname === `/v1/customer/notifications/${missingId}/read` && req.method === "POST") {
      return json({ code: "NOT_FOUND" }, 404);
    }
    if (u.pathname === "/v1/customer/notifications/read-all" && req.method === "POST") {
      res.writeHead(204);
      return res.end();
    }
    return json({ code: "NOT_FOUND" }, 404);
  }).listen(3999, "127.0.0.1");
  t.after(() => {
    upstream.close();
  });
  await once(upstream, "listening");

  let cookie = "",
    csrf = "";
  async function call(
    path: string,
    method = "GET",
    extra: Record<string, string> = {},
    body?: unknown,
  ) {
    const [pathname, search] = path.split("?");
    const req = new NextRequest(
      site + "/bff/" + pathname + "/" + (search ? "?" + search : ""),
      {
        method,
        headers: {
          host: new URL(site).host,
          origin: site,
          cookie,
          "x-csrf-token": csrf,
          ...extra,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      },
    );
    const r = await handle(req, {
      params: Promise.resolve({ parts: pathname.split("/") }),
    });
    const text = await r.text();
    return {
      status: r.status,
      headers: r.headers,
      data: text ? JSON.parse(text) : undefined,
    };
  }

  // Unauthenticated → 401 for all Phase 7 endpoints
  for (const [p, m] of [
    ["orders", "GET"],
    [`orders/${orderId}`, "GET"],
    [`orders/${orderId}/cancel`, "POST"],
    ["notifications", "GET"],
    ["notifications/unread-count", "GET"],
    [`notifications/${notifId}/read`, "POST"],
    ["notifications/read-all", "POST"],
  ] as const) {
    assert.equal((await call(p, m)).status, 401, `${m} ${p} should 401 without session`);
  }

  // Authenticate
  const boot = await call("session");
  cookie = boot.headers.get("set-cookie")!.split(";")[0];
  csrf = boot.data.csrf;
  const auth = await call("auth/otp/verify", "POST", {}, { phone: "+966500000001", code: "1234" });
  assert.equal(auth.status, 200);
  cookie = auth.headers.get("set-cookie")!.split(";")[0];
  csrf = auth.data.csrf;

  // Happy paths
  const list = await call("orders?scope=current");
  assert.equal(list.status, 200);
  assert.equal(list.data.items.length, 1);
  assert.equal(list.data.nextCursor, "next-1");

  const detail = await call(`orders/${orderId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.canCancel, true);

  // API error mapping (404)
  const missing = await call(`orders/${missingId}`);
  assert.equal(missing.status, 404);
  assert.equal(missing.data.code, "NOT_FOUND");

  // CSRF missing on mutations → 403
  assert.equal(
    (await call(`orders/${orderId}/cancel`, "POST", { "x-csrf-token": "" }, { reason: "changed_mind", refundTo: "wallet" })).status,
    403,
  );
  assert.equal((await call(`notifications/${notifId}/read`, "POST", { "x-csrf-token": "" })).status, 403);
  assert.equal((await call("notifications/read-all", "POST", { "x-csrf-token": "" })).status, 403);

  // Cancel happy path & 409 error mapping
  const cancelled = await call(
    `orders/${orderId}/cancel`,
    "POST",
    { "idempotency-key": "3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90" },
    { reason: "changed_mind", refundTo: "wallet" },
  );
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.status, "cancelled");

  cancelConflict = true;
  const conflict = await call(
    `orders/${orderId}/cancel`,
    "POST",
    { "idempotency-key": "3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a91" },
    { reason: "changed_mind", refundTo: "wallet" },
  );
  assert.equal(conflict.status, 409);
  assert.equal(conflict.data.code, "CANCEL_NOT_ALLOWED");

  // Notifications happy paths & 404 error mapping
  const notifs = await call("notifications");
  assert.equal(notifs.status, 200);
  assert.equal(notifs.data.items.length, 1);

  const unread = await call("notifications/unread-count");
  assert.equal(unread.status, 200);
  assert.equal(unread.data.count, 3);

  assert.equal((await call(`notifications/${notifId}/read`, "POST")).status, 204);
  const missingNotif = await call(`notifications/${missingId}/read`, "POST");
  assert.equal(missingNotif.status, 404);
  assert.equal(missingNotif.data.code, "NOT_FOUND");

  assert.equal((await call("notifications/read-all", "POST")).status, 204);
});

test("Foundation BFF: public story view, details allowlist, charity channel", async (t) => {
  const { api, site } = config();
  const storyId = "11111111-1111-4111-8111-111111111111";
  const sacrificeId = "22222222-2222-4222-8222-222222222222";
  const complaintId = "33333333-3333-4333-8333-333333333333";
  let storyViews = 0;
  const seen = { charityBody: null as Record<string, unknown> | null };

  const upstream = createServer(async (req, res) => {
    let raw = "";
    for await (const piece of req) raw += piece;
    const json = (data: unknown, status = 200) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const u = new URL(req.url ?? "/", api);
    if (u.pathname === "/v1/public/auth/otp/verify") {
      return json({
        accessToken: "f-access",
        refreshToken: "f-refresh",
        accessTokenExpiresInSeconds: 900,
        refreshTokenExpiresInSeconds: 86400,
        principal: { id: "customer" },
        profileComplete: true,
      });
    }
    if (u.pathname === `/v1/public/stories/${storyId}/views` && req.method === "POST") {
      assert.equal(req.headers.authorization, undefined);
      storyViews++;
      res.writeHead(204);
      return res.end();
    }
    if (u.pathname === "/v1/customer/charity/contributions" && req.method === "POST") {
      assert.equal(req.headers.authorization, "Bearer f-access");
      seen.charityBody = JSON.parse(raw || "{}");
      if (seen.charityBody?.shares === 99) {
        return json(
          {
            code: "CHARITY_SHARES_UNAVAILABLE",
            message: "raw upstream message must not leak",
            details: {
              remainingShares: 3,
              minimumPoints: 100,
              maximumPoints: 500,
              balanceHalalas: 2500,
              complaintId,
              status: "open",
              feature: "charity",
              secretField: "drop-me",
              message: "also-drop",
            },
          },
          409,
        );
      }
      return json({ id: "contrib-1", status: "pending_payment" }, 201);
    }
    return json({ code: "NOT_FOUND" }, 404);
  }).listen(3999, "127.0.0.1");
  t.after(() => {
    upstream.close();
  });
  await once(upstream, "listening");

  let cookie = "",
    csrf = "";
  async function call(
    path: string,
    method = "GET",
    extra: Record<string, string> = {},
    body?: unknown,
  ) {
    const req = new NextRequest(site + "/bff/" + path + "/", {
      method,
      headers: {
        host: new URL(site).host,
        origin: site,
        cookie,
        "x-csrf-token": csrf,
        ...extra,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const r = await handle(req, {
      params: Promise.resolve({ parts: path.split("/") }),
    });
    const text = await r.text();
    return {
      status: r.status,
      headers: r.headers,
      data: text ? JSON.parse(text) : undefined,
    };
  }

  // Without guest session, public write is refused
  assert.equal((await call(`stories/${storyId}/views`, "POST")).status, 401);

  // Bootstrap guest session
  const boot = await call("session");
  cookie = boot.headers.get("set-cookie")!.split(";")[0];
  csrf = boot.data.csrf;

  // Origin & CSRF still enforced on public write
  assert.equal(
    (await call(`stories/${storyId}/views`, "POST", { "x-csrf-token": "" })).status,
    403,
  );
  assert.equal(
    (await call(`stories/${storyId}/views`, "POST", { origin: "https://evil.invalid" })).status,
    403,
  );

  // Guest session + origin + CSRF passes for story view
  assert.equal((await call(`stories/${storyId}/views`, "POST")).status, 204);
  assert.equal(storyViews, 1);

  // Any other signed-out write is still refused
  assert.equal(
    (await call("stories", "POST", {}, { orderId: storyId, mediaId: storyId })).status,
    401,
  );
  assert.equal(
    (
      await call("charity/contributions", "POST", {}, {
        sacrificeId,
        shares: 1,
        intention: "self",
        paymentMethod: "mada",
        locale: "ar",
      })
    ).status,
    401,
  );

  // Sign in
  const auth = await call("auth/otp/verify", "POST", {}, { phone: "+966500000001", code: "1234" });
  cookie = auth.headers.get("set-cookie")!.split(";")[0];
  csrf = auth.data.csrf;

  // Charity contribution validates locale
  assert.equal(
    (
      await call("charity/contributions", "POST", {}, {
        sacrificeId,
        shares: 1,
        intention: "self",
        paymentMethod: "mada",
        locale: "fr",
      })
    ).status,
    400,
  );

  // Charity contribution forces channel: "web"
  const okContrib = await call("charity/contributions", "POST", {}, {
    sacrificeId,
    shares: 1,
    intention: "self",
    paymentMethod: "mada",
    locale: "ar",
    channel: "app",
  });
  assert.equal(okContrib.status, 201);
  assert.equal(seen.charityBody?.channel, "web");
  assert.equal(seen.charityBody?.locale, "ar");

  // Error details allowlist strips raw message and unknown keys
  const refused = await call("charity/contributions", "POST", {}, {
    sacrificeId,
    shares: 99,
    intention: "self",
    paymentMethod: "mada",
    locale: "en",
  });
  assert.equal(refused.status, 409);
  assert.equal(refused.data.code, "CHARITY_SHARES_UNAVAILABLE");
  assert.equal("message" in refused.data, false);
  assert.deepEqual(refused.data.details, {
    minimumPoints: 100,
    maximumPoints: 500,
    balanceHalalas: 2500,
    complaintId,
    status: "open",
    feature: "charity",
    remainingShares: 3,
  });
});

test("bffClient exposes BffError.details and refetches settings on FEATURE_DISABLED", async (t) => {
  const cache = new QueryClient();
  let invalidated = 0;
  cache.setQueryData(["client-settings"], { features: { charity: true } });
  const origInvalidate = cache.invalidateQueries.bind(cache);
  t.mock.method(cache, "invalidateQueries", (filters?: Parameters<typeof origInvalidate>[0]) => {
    if (Array.isArray(filters?.queryKey) && filters.queryKey[0] === "client-settings") {
      invalidated++;
    }
    return origInvalidate(filters);
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { documentElement: { lang: "ar" } },
  });
  t.after(() => Reflect.deleteProperty(globalThis, "document"));
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { code: "FEATURE_DISABLED", details: { feature: "charity" } },
      { status: 404 },
    ),
  );
  await assert.rejects(
    () => bffClient(cache)("/v1/customer/wallet", "get"),
    (err: unknown) => {
      assert.ok(err instanceof BffError);
      assert.equal(err.code, "FEATURE_DISABLED");
      assert.deepEqual(err.details, { feature: "charity" });
      return true;
    },
  );
  assert.equal(invalidated, 1);
});
