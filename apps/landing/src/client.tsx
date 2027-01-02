"use client";
import { useState, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import type { paths, components } from "@jazlah/api-client";
import { routes, localPath } from "./routes";

export const CLIENT_SETTINGS_KEY = ["client-settings"] as const;

export function DataProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
type Path = keyof typeof routes;
type Method<P extends Path> = (typeof routes)[P][number];
type Body<T> = T extends {
  requestBody: { content: { "application/json": infer B } };
}
  ? Omit<B, "audience" | "devicePlatform">
  : never;
type Output<T> = T extends { responses: infer R }
  ? R[keyof R & (200 | 201)] extends {
      content: { "application/json": infer D };
    }
    ? D
    : void
  : never;
type Result<
  P extends Path,
  M extends Method<P>,
> = P extends "/v1/public/auth/otp/verify"
  ? Pick<
      components["schemas"]["SignedInResponseDto"],
      "principal" | "profileComplete"
    > & { csrf: string }
  : P extends "/v1/public/auth/logout"
    ? void
    : Output<paths[P][M]>;
export type BffErrorDetails = Partial<{
  minimumPoints: number;
  maximumPoints: number;
  balanceHalalas: number;
  complaintId: string;
  status: string;
  feature: string;
  remainingShares: number;
  reason: string;
  date: string;
  start: string;
  remaining: number;
  bookingId: string;
  max: number;
  action: string;
  paymentId: string;
}>;
export class BffError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly retryAfter: string | null,
    readonly fields: string[] = [],
    readonly details?: BffErrorDetails,
  ) {
    super(code);
  }
}
/** Public data has no customer in it, so it outlives the session: removing a query that is on screen leaves it loading forever. */
const isPublic = (key: readonly unknown[]) =>
  key[0] === "public" || key[0] === CLIENT_SETTINGS_KEY[0];
function dropPrivate(client: QueryClient, keepMe = false) {
  client.removeQueries({
    predicate: (q) =>
      !isPublic(q.queryKey) && !(keepMe && q.queryKey[0] === "me"),
  });
  if (!keepMe) client.getMutationCache().clear();
}
const sessions = new WeakMap<QueryClient, Promise<string>>();
export function useBff() {
  return bffClient(useQueryClient());
}
export function bffClient(client: QueryClient) {
  return async function request<P extends Path, M extends Method<P>>(
    path: P,
    method: M,
    options: {
      id?: string;
      query?: URLSearchParams;
      body?: P extends "/v1/public/auth/logout" ? never : Body<paths[P][M]>;
      idempotencyKey?: string;
      signal?: AbortSignal;
    } = {},
  ): Promise<Result<P, M>> {
    const headers = new Headers({
      "Content-Type": "application/json",
      "Accept-Language": document.documentElement.lang,
    });
    if (options.idempotencyKey)
      headers.set("Idempotency-Key", options.idempotencyKey);
    const logout = path === "/v1/public/auth/logout";
    try {
      if (method !== "get") {
        if (!sessions.has(client))
          sessions.set(
            client,
            fetch("/bff/session/", { cache: "no-store" })
              .then(async (r) => {
                if (!r.ok)
                  throw new BffError(
                    "SESSION_UNAVAILABLE",
                    r.status,
                    r.headers.get("Retry-After"),
                  );
                const data = await r.json();
                if (!data.authenticated) {
                  dropPrivate(client, true);
                  client.setQueryData(["me"], null);
                }
                return data.csrf;
              })
              .catch((error) => {
                sessions.delete(client);
                throw error;
              }),
          );
        headers.set("X-CSRF-Token", (await sessions.get(client))!);
      }
      if (path.includes("{id}") && !/^[\da-f-]{36}$/i.test(options.id ?? ""))
        throw Error("Invalid id");
      const url =
        localPath(path).replace("{id}", options.id ?? "") +
        "/" +
        (options.query ? "?" + options.query : "");
      const res = await fetch(url, {
        method: method.toUpperCase(),
        headers,
        cache: "no-store",
        body: JSON.stringify(options.body),
        signal: options.signal,
      });
      const data = res.status === 204 ? undefined : await res.json();
      if (!res.ok) {
        if (
          (res.status === 401 && !path.includes("/otp/")) ||
          data.code === "SESSION_EXPIRED" ||
          data.code === "CSRF_REJECTED"
        ) {
          if (path === "/v1/customer/me" && method === "get")
            dropPrivate(client, true);
          else dropPrivate(client);
          sessions.delete(client);
        }
        if (data?.code === "FEATURE_DISABLED") {
          void client.invalidateQueries({
            queryKey: CLIENT_SETTINGS_KEY,
            refetchType: "active",
          });
        }
        throw new BffError(
          data.code,
          res.status,
          res.headers.get("Retry-After"),
          data.fields,
          data.details,
        );
      }
      if (path === "/v1/public/auth/otp/verify") {
        sessions.set(client, Promise.resolve(data.csrf));
        dropPrivate(client, true);
        // The header stays mounted while the customer completes the profile.
        if (!data.profileComplete)
          void client.resetQueries({ queryKey: ["me"] });
        else client.removeQueries({ queryKey: ["me"] });
      }
      if (path === "/v1/customer/me" && method === "delete") {
        dropPrivate(client);
        sessions.delete(client);
      }
      return data;
    } finally {
      if (logout) {
        dropPrivate(client);
        sessions.delete(client);
      }
    }
  };
}
