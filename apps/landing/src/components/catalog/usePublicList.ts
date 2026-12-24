"use client";
import { useMemo } from "react";
import { QueryClient, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { catalog, type Vendors } from "@/catalog";
// Public navigation outlives private session resets. Never put customer data here.
const publicLists = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60000, retry: false, refetchOnWindowFocus: false },
  },
});
export function usePublicList<T>(path: string | null) {
  return useQuery(
    {
      queryKey: ["public", path],
      enabled: !!path,
      queryFn: ({ signal }) => catalog<T>(path!, signal),
    },
    publicLists,
  );
}

export function useVendors() {
  const query = useInfiniteQuery(
    {
      queryKey: ["public", "vendors"],
      initialPageParam: null as string | null,
      queryFn: ({ pageParam, signal }) =>
        catalog<Vendors>(
          "/vendors/?limit=50" +
            (pageParam ? "&cursor=" + encodeURIComponent(pageParam) : ""),
          signal,
        ),
      getNextPageParam: (page) => page.nextCursor,
    },
    publicLists,
  );
  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items), [query.data]);
  return { query, items };
}
