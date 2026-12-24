"use client";
import { useMemo } from "react";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { BffError, CLIENT_SETTINGS_KEY } from "@/client";
import { dedupeById } from "@/features/shared/useBffPages";
import { isUuid } from "@/features/checkout/helpers";
import type {
  CharitySacrifice,
  CharitySacrificePage,
  CharitySacrificeStatus,
  CharityStats,
} from "./helpers";

async function charityCatalog<T>(
  path: string,
  client: QueryClient,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(`/bff/catalog${path}`, {
    signal,
    headers: { accept: "application/json" },
  });
  if (!res.ok) {
    let code = "CATALOG_ERROR";
    const ct = res.headers.get("content-type") ?? "";
    if (ct.includes("application/json")) {
      const data: unknown = await res.json().catch(() => null);
      if (
        data &&
        typeof data === "object" &&
        "code" in data &&
        typeof data.code === "string"
      ) {
        code = data.code;
      }
    }
    if (code === "FEATURE_DISABLED") {
      void client.invalidateQueries({
        queryKey: CLIENT_SETTINGS_KEY,
        refetchType: "active",
      });
    }
    throw new BffError(code, res.status, res.headers.get("Retry-After"));
  }
  return (await res.json()) as T;
}

export function useCharityStats(enabled = true) {
  const client = useQueryClient();
  return useQuery({
    queryKey: ["public", "charity", "stats"],
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
    queryFn: ({ signal }) =>
      charityCatalog<CharityStats>("/charity/stats/", client, signal),
  });
}

export function useCharitySacrifices(
  status: CharitySacrificeStatus,
  options?: { enabled?: boolean; limit?: number },
) {
  const client = useQueryClient();
  const limit = options?.limit ?? 12;
  const query = useInfiniteQuery<CharitySacrificePage>({
    queryKey: ["public", "charity", "sacrifices", status, limit],
    enabled: options?.enabled ?? true,
    retry: false,
    refetchOnWindowFocus: false,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ status, limit: String(limit) });
      if (typeof pageParam === "string" && pageParam) {
        params.set("cursor", pageParam);
      }
      return charityCatalog<CharitySacrificePage>(
        `/charity/sacrifices/?${params.toString()}`,
        client,
        signal,
      );
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const items = useMemo(
    () => (query.data ? dedupeById<CharitySacrifice>(query.data.pages) : []),
    [query.data],
  );

  return { ...query, items };
}

/** Reads the sacrifices of one status page by page. */
export function useCharityPages() {
  const client = useQueryClient();
  return (status: CharitySacrificeStatus) =>
    (cursor: string | undefined, signal: AbortSignal) =>
      charityCatalog<CharitySacrificePage>(
        `/charity/sacrifices/?${new URLSearchParams({ status, limit: "50", ...(cursor && { cursor }) })}`,
        client,
        signal,
      );
}

export const charitySacrificeKey = (id: string) =>
  ["public", "charity", "sacrifice", id] as const;

export function useCharitySacrifice(id: string, enabled = true) {
  const client = useQueryClient();
  return useQuery({
    queryKey: charitySacrificeKey(id),
    enabled: enabled && isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      charityCatalog<CharitySacrifice>(
        `/charity/sacrifices/${id}/`,
        client,
        signal,
      ),
  });
}
