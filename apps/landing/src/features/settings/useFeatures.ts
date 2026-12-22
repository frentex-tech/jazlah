"use client";
import { useQuery } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import { CLIENT_SETTINGS_KEY, useBff } from "@/client";

export { CLIENT_SETTINGS_KEY };

export type Feature =
  keyof components["schemas"]["ClientSettingsResponseDto"]["features"];

export function useClientSettings(options?: {
  staleTime?: number;
  enabled?: boolean;
}) {
  const request = useBff();
  return useQuery({
    queryKey: CLIENT_SETTINGS_KEY,
    enabled: options?.enabled ?? true,
    queryFn: ({ signal }) =>
      request("/v1/public/settings/client", "get", { signal }),
    staleTime: options?.staleTime ?? 60_000,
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
