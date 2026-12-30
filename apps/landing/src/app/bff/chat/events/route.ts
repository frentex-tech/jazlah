import type { NextRequest } from "next/server";
import createClient from "openapi-fetch";
import type { paths } from "@jazlah/api-client";
import { isIP } from "node:net";
import { config } from "@/server/config";
import { read, rotate } from "@/server/session";
import { streamChat } from "@/server/chat-relay";
export const dynamic = "force-dynamic";
function deny(status: number) {
  return new Response(null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function GET(req: NextRequest) {
  try {
    const { site, api, apiTimeoutMs } = config(),
      source = req.headers.get("sec-fetch-site");
    if (
      req.headers.get("host") !== new URL(site).host ||
      (source !== null && source !== "same-origin") ||
      (req.headers.has("origin") && req.headers.get("origin") !== site)
    )
      return deny(403);
    let session = await read(req.cookies.get("__Host-jazla_sid")?.value ?? "");
    if (!session?.tokens) return deny(401);
    const ip = req.headers.get("x-jazla-ip") ?? "";
    const client = createClient<paths>({
      baseUrl: api,
      headers: isIP(ip) ? { "X-Forwarded-For": ip } : {},
      fetch: (input) =>
        fetch(input, {
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(apiTimeoutMs),
        }),
    });
    const check = (token: string) =>
      client.GET("/v1/customer/chat/unread", {
        headers: { Authorization: "Bearer " + token },
      });
    let result = await check(session.tokens.accessToken);
    if (result.error?.code === "ACCESS_TOKEN_EXPIRED") {
      session = await rotate(session, async (refreshToken) => {
        const next = await client.POST("/v1/public/auth/refresh", {
          body: { refreshToken },
        });
        if (!next.data) throw Error("Refresh failed");
        return next.data;
      });
      if (!session?.tokens) return deny(401);
      result = await check(session.tokens.accessToken);
    }
    if (!result.data) return deny(result.response.status);
    return streamChat(session.id, api, session.tokens.accessToken, req.signal);
  } catch {
    return deny(503);
  }
}
