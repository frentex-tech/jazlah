"use client";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { BffError, CLIENT_SETTINGS_KEY, useBff } from "@/client";
import { isUuid } from "@/features/checkout/helpers";
import { useBffPages } from "@/features/shared/useBffPages";
import type {
  OccasionAvailability,
  OccasionDetail,
  OccasionFulfilment,
  OccasionProducts,
  OccasionTypes,
} from "./helpers";

async function occasionCatalog<T>(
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

export const occasionDetailKey = (id: string) =>
  ["customer", "occasions", "detail", id] as const;

export const occasionListKey = () => ["customer", "occasions", "list"] as const;

export function useOccasionTypes(enabled = true) {
  const client = useQueryClient();
  return useQuery<OccasionTypes>({
    queryKey: ["public", "occasions", "types"],
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
    queryFn: ({ signal }) =>
      occasionCatalog<OccasionTypes>("/occasions/types/", client, signal),
  });
}

export function useOccasionProducts(enabled = true) {
  const request = useBff();
  return useQuery<OccasionProducts>({
    queryKey: ["customer", "occasions", "products"],
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
    queryFn: ({ signal }) =>
      request("/v1/customer/occasions/products", "get", { signal }),
  });
}

export function useOccasionAvailability(
  fulfilment: OccasionFulfilment,
  addressId: string | null,
  enabled = true,
) {
  const request = useBff();
  const canQuery =
    enabled && (fulfilment === "pickup" || (fulfilment === "delivery" && isUuid(addressId)));

  return useQuery<OccasionAvailability>({
    queryKey: ["customer", "occasions", "availability", fulfilment, addressId ?? ""],
    enabled: canQuery,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => {
      const query = new URLSearchParams({ fulfilment });
      if (fulfilment === "delivery" && addressId) {
        query.set("addressId", addressId);
      }
      return request("/v1/customer/occasions/availability", "get", {
        query,
        signal,
      });
    },
  });
}

export function useOccasionRequests(enabled = true, limit = 20) {
  return useBffPages({
    path: "/v1/customer/occasions",
    queryKey: [...occasionListKey(), limit],
    limit,
    enabled,
  });
}

export function useOccasionDetail(id: string, enabled = true) {
  const request = useBff();
  return useQuery<OccasionDetail>({
    queryKey: occasionDetailKey(id),
    enabled: enabled && isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/occasions/{id}", "get", { id, signal }),
  });
}
