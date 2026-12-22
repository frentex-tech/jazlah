"use client";
import { useMemo } from "react";
import { useInfiniteQuery, type QueryKey } from "@tanstack/react-query";
import type { paths } from "@jazlah/api-client";
import { useBff } from "@/client";
import type { routes } from "@/routes";

type RoutePath = keyof typeof routes;
type GetPath = {
  [P in RoutePath]: "get" extends (typeof routes)[P][number] ? P : never;
}[RoutePath];

type GetOutput<P extends GetPath> = paths[P] extends {
  get: { responses: infer R };
}
  ? R[keyof R & (200 | 201)] extends {
      content: { "application/json": infer D };
    }
    ? D
    : never
  : never;

export type PagedBffPath = {
  [P in GetPath]: GetOutput<P> extends {
    items: readonly (infer Item)[];
    nextCursor: string | null;
  }
    ? Item extends { id: string }
      ? P
      : never
    : never;
}[GetPath];

type PageMap = {
  [P in PagedBffPath]: {
    items: readonly (GetOutput<P> extends { items: readonly (infer Item)[] }
      ? Item & { id: string }
      : never)[];
    nextCursor: string | null;
  };
};

type ItemOf<P extends PagedBffPath> = PageMap[P]["items"][number];

export function dedupeById<T extends { id: string }>(
  pages: readonly { items: readonly T[] }[],
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const page of pages) {
    for (const item of page.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export function useBffPages<P extends PagedBffPath>(options: {
  path: P;
  queryKey: QueryKey;
  params?: Record<string, string | number | undefined>;
  limit?: number;
  enabled?: boolean;
}) {
  const request = useBff();
  const query = useInfiniteQuery<PageMap[P]>({
    queryKey: options.queryKey,
    enabled: options.enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const search = new URLSearchParams();
      if (options.params) {
        for (const [k, v] of Object.entries(options.params)) {
          if (v !== undefined && v !== "") search.set(k, String(v));
        }
      }
      if (options.limit !== undefined)
        search.set("limit", String(options.limit));
      if (typeof pageParam === "string" && pageParam)
        search.set("cursor", pageParam);
      return request(options.path, "get", {
        query: search.size ? search : undefined,
        signal,
      }) as Promise<PageMap[P]>;
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const items = useMemo(
    () => (query.data ? dedupeById<ItemOf<P>>(query.data.pages) : []),
    [query.data],
  );

  return {
    ...query,
    items,
  };
}
