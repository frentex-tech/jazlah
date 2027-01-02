import { validFeedQuery } from "@/features/feed/filters";
import { closeChat } from "@/server/chat-relay";
import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";
import createClient from "openapi-fetch";
import type { paths, components } from "@jazlah/api-client";
import { localPath, routes } from "@/routes";
import { config } from "@/server/config";
import { consume, create, read, rotate, valid } from "@/server/session";

const cookie = "__Host-jazla_sid";
function reply(data: unknown, status = 200, retry?: string | null) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (retry) headers.set("Retry-After", retry);
  return status === 204
    ? new NextResponse(null, { status, headers })
    : NextResponse.json(data, { status, headers });
}
function setCookie(response: NextResponse, id = "", maxAge = 0) {
  response.cookies.set(cookie, id, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return response;
}
const expired = () => setCookie(reply({ code: "SESSION_EXPIRED" }, 401));
const DETAIL_KEYS = [
  "minimumPoints",
  "maximumPoints",
  "balanceHalalas",
  "complaintId",
  "status",
  "feature",
  "remainingShares",
  "reason",
  "date",
  "start",
  "remaining",
  "bookingId",
  "max",
  "action",
  "paymentId",
  "messageAr",
  "messageEn",
  "prepaidHalalas",
] as const;
type AllowedDetailKey = (typeof DETAIL_KEYS)[number];
type ErrorDetails = Partial<Record<AllowedDetailKey, string | number | boolean>>;

function pickDetails(raw: unknown): ErrorDetails | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  const out: ErrorDetails = {};
  let count = 0;
  for (const key of DETAIL_KEYS) {
    const value = record[key];
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      out[key] = value;
      count++;
    }
  }
  return count > 0 ? out : undefined;
}

function failure(
  response: Response,
  error?: components["schemas"]["ErrorResponseDto"],
) {
  const fields = Array.isArray(error?.details)
    ? error.details.map((d) => d.field)
    : undefined;
  const details = pickDetails(error?.details);
  return reply(
    {
      code: error?.code ?? "UPSTREAM_ERROR",
      ...(fields ? { fields } : {}),
      ...(details ? { details } : {}),
    },
    response.status,
    response.headers.get("Retry-After"),
  );
}
async function handle(
  req: NextRequest,
  { params }: { params: Promise<{ parts: string[] }> },
) {
  try {
    const { api, site, apiTimeoutMs } = config();
    const method = req.method.toLowerCase();
    const parts = (await params).parts;
    if (parts.some((p) => !/^[a-zA-Z0-9_-]+$/.test(p)))
      return reply({ code: "NOT_FOUND" }, 404);
    const path = "/bff/" + parts.join("/");
    const bootstrap = path === "/bff/session" && method === "get";
    const match = (Object.keys(routes) as (keyof typeof routes)[]).find(
      (k) =>
        routes[k].some((m) => m === method) &&
        new RegExp(
          "^" + localPath(k).replace("{id}", "[a-fA-F0-9-]{36}") + "$",
        ).test(path),
    );
    if (!bootstrap && !match) return reply({ code: "NOT_FOUND" }, 404);
    if (
      req.headers.get("host") !== new URL(site).host ||
      (method !== "get" && req.headers.get("origin") !== site)
    )
      return reply({ code: "ORIGIN_REJECTED" }, 403);
    const session = await read(req.cookies.get(cookie)?.value ?? "");
    if (bootstrap) {
      if (session)
        return reply({ csrf: session.csrf, authenticated: !!session.tokens });
      const guest = await create();
      return setCookie(
        reply({ csrf: guest.csrf, authenticated: false }),
        guest.id,
        guest.ttl,
      );
    }
    if (!match) return reply({ code: "NOT_FOUND" }, 404);
    if (method === "get" && parts[0] === "feed" &&
        ["listings", "buy-requests"].includes(parts[1]) &&
        !validFeedQuery(parts[1], parts[2], req.nextUrl.searchParams))
      return reply({ code: "VALIDATION_FAILED" }, 400);
    const publicRead =
      match.startsWith("/v1/public/coverage/") ||
      match === "/v1/public/settings/client";
    const publicWrite =
      match === "/v1/public/stories/{id}/views" && method === "post";
    if (match === "/v1/customer/me" && method === "get" && !session?.tokens)
      return reply({ code: "UNAUTHORIZED" }, 401);
    if (!publicRead && !session) return expired();
    if (method !== "get" && req.headers.get("x-csrf-token") !== session?.csrf)
      return reply({ code: "CSRF_REJECTED" }, 403);
    const headers = new Headers();
    const ip = req.headers.get("x-jazla-ip") ?? "";
    if (isIP(ip)) headers.set("X-Forwarded-For", ip);
    for (const name of ["accept-language", "idempotency-key"]) {
      const value = req.headers.get(name);
      if (value) headers.set(name, value);
    }
    const send = (input: Request) =>
      fetch(input, {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(apiTimeoutMs),
      });
    const client = createClient<paths>({ baseUrl: api, headers, fetch: send });
    const refresh = (snapshot: NonNullable<typeof session>) =>
      rotate(snapshot, async (refreshToken) => {
        const result = await client.POST("/v1/public/auth/refresh", {
          body: { refreshToken },
        });
        if (!result.data) throw failure(result.response, result.error);
        return result.data;
      });
    if (match === "/v1/public/auth/logout" && session) {
      const last = await consume(session);
      closeChat(session.id);
      if (!last?.tokens) return setCookie(reply(null, 204));
      try {
        const { response, error } = await client.POST(match, {
          body: { refreshToken: last.tokens.refreshToken },
        });
        return setCookie(
          response.ok ? reply(null, 204) : failure(response, error),
        );
      } catch {
        return setCookie(reply({ code: "LOGOUT_UNCONFIRMED" }, 502));
      }
    }
    let body: string | undefined;
    if (method !== "get" && req.body) {
      body = (await req.text()) || undefined;
      if (body) {
        try {
          JSON.parse(body);
        } catch {
          return reply({ code: "INVALID_JSON" }, 400);
        }
        headers.set("content-type", "application/json");
      }
    }
    if (
      match === "/v1/public/auth/otp/request" ||
      match === "/v1/public/auth/otp/verify"
    ) {
      if (!session) return reply({ code: "ALREADY_AUTHENTICATED" }, 409);
      const input = JSON.parse(body ?? "{}");
      if (typeof input?.phone !== "string")
        return reply({ code: "VALIDATION_FAILED" }, 400);
      const phone = input.phone;
      if (session.tokens) {
        const identity = (token: string) =>
          client.GET("/v1/customer/me", {
            headers: { Authorization: "Bearer " + token },
          });
        let current = await identity(session.tokens.accessToken);
        if (current.error?.code === "ACCESS_TOKEN_EXPIRED") {
          const rotated = await refresh(session).catch(() => null);
          if (!rotated?.tokens) return expired();
          current = await identity(rotated.tokens.accessToken);
        }
        if (!current.data) return failure(current.response, current.error);
        if (current.data.phone !== phone)
          return reply({ code: "FORBIDDEN" }, 403);
      }
      if (match === "/v1/public/auth/otp/request") {
        const { response, data, error } = await client.POST(match, {
          body: { phone, audience: "customer" },
        });
        if (!data) return failure(response, error);
        const { devCode, expiresInSeconds, resendAfterSeconds } = data;
        return reply({ devCode, expiresInSeconds, resendAfterSeconds });
      }
      const { response, data, error } = await client.POST(match, {
        body: {
          phone,
          audience: "customer",
          code: input.code,
          devicePlatform: "web",
        },
      });
      if (!data) return failure(response, error);
      if (!valid(data) || !(await consume(session))) return expired();
      closeChat(session.id);
      const next = await create(data);
      return setCookie(
        reply({
          csrf: next.csrf,
          principal: data.principal,
          profileComplete: data.profileComplete,
        }),
        next.id,
        next.ttl,
      );
    }
    if (
      method === "post" &&
      (match === "/v1/customer/orders" ||
        match === "/v1/customer/orders/{id}/payments" ||
        match === "/v1/customer/charity/contributions")
    ) {
      const input = JSON.parse(body ?? "null");
      if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input) ||
        (input.locale !== "ar" && input.locale !== "en")
      )
        return reply({ code: "VALIDATION_FAILED" }, 400);
      body = JSON.stringify({ ...input, channel: "web" });
    }
    if (!publicRead && !publicWrite && !session?.tokens) return expired();
    const url = new URL(
      match.replace(
        "{id}",
        parts[localPath(match).split("/").indexOf("{id}") - 2] ?? "",
      ),
      api,
    );
    if (match === "/v1/customer/conversations/{id}/messages/{messageId}") {
      const messageId = req.nextUrl.searchParams.get("messageId") ?? "";
      if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(messageId))
        return reply({ code: "VALIDATION_FAILED" }, 400);
      url.pathname = url.pathname.slice(0, url.pathname.lastIndexOf("/") + 1) + messageId;
    } else if (method === "get") url.search = req.nextUrl.search;
    if (method === "delete" && match === "/v1/customer/me") {
      const reason = req.nextUrl.searchParams.get("reason");
      if (reason) url.searchParams.set("reason", reason);
    }
    const call = (token?: string) => {
      if (token) headers.set("Authorization", "Bearer " + token);
      return send(new Request(url, { method: req.method, headers, body }));
    };
    let response = await call(
      publicRead || publicWrite ? undefined : session?.tokens?.accessToken,
    );
    if (response.status === 401 && session?.tokens && !publicRead && !publicWrite) {
      const error = await response.json().catch(() => null);
      if (error?.code !== "ACCESS_TOKEN_EXPIRED")
        return failure(response, error);
      let rotated;
      try {
        rotated = await refresh(session);
      } catch (e) {
        if (e instanceof NextResponse && e.status === 429)
          return setCookie(
            reply(
              { code: "SESSION_EXPIRED" },
              429,
              e.headers.get("Retry-After"),
            ),
          );
        return expired();
      }
      if (!rotated?.tokens) return expired();
      response = await call(rotated.tokens.accessToken);
      if (response.ok && method === "delete" && match === "/v1/customer/me") {
        await consume(rotated);
        closeChat(rotated.id);
        return setCookie(reply(null, 204));
      }
      return setCookie(
        await resultResponse(response),
        session.id,
        rotated.tokens.refreshTokenExpiresInSeconds,
      );
    }
    if (
      response.ok &&
      method === "delete" &&
      match === "/v1/customer/me" &&
      session
    ) {
      await consume(session);
      closeChat(session.id);
      return setCookie(reply(null, 204));
    }
    return await resultResponse(response);
  } catch {
    return reply({ code: "UPSTREAM_UNAVAILABLE" }, 502);
  }
}
async function resultResponse(response: Response) {
  if (response.status === 204) return reply(null, 204);
  const data = await response.json().catch(() => null);
  return response.ok ? reply(data, response.status) : failure(response, data);
}
export {
  handle as GET,
  handle as POST,
  handle as PATCH,
  handle as PUT,
  handle as DELETE,
  handle as HEAD,
};
