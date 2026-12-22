"use client";
import { useQuery } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import { useBff } from "@/client";

export type Feature =
  keyof components["schemas"]["ClientSettingsResponseDto"]["features"];

export const CLIENT_SETTINGS_KEY = ["client-settings"] as const;

export function useClientSettings() {
  const request = useBff();
  return useQuery({
    queryKey: CLIENT_SETTINGS_KEY,
    queryFn: ({ signal }) =>
      request("/v1/public/settings/client", "get", { signal }),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useFeature(name: Feature): boolean | undefined {
  const settings = useClientSettings();
  if (settings.isError) return false;
  if (settings.isPending || !settings.data) return undefined;
  const features = settings.data.features;
  if (!features || typeof features !== "object") return false;
  return features[name] === true;
}

export { FeatureGate } from "./FeatureGate";
