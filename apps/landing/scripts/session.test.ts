import { QueryClient } from "@tanstack/react-query";
import { bffClient } from "../src/client";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { NextRequest } from "next/server";
import { GET as handle } from "../src/app/bff/[...parts]/route";
import { db } from "../src/server/session";
import { config } from "../src/server/config";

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
    db().disconnect();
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
