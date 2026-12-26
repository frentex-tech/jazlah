"use client";

import { useQuery } from "@tanstack/react-query";
import { catalog, NotFoundError } from "@/catalog";
import { useFeature } from "@/features/settings/useFeatures";
import type { PublicAdhaSeason } from "./helpers";

export function useAdhaSeason() {
  const adhaOn = useFeature("adha") === true;
  const query = useQuery({
    queryKey: ["public", "adha", "season"],
    enabled: adhaOn,
    retry: false,
    staleTime: 60_000,
    queryFn: ({ signal }) => catalog<PublicAdhaSeason>("/adha-season/", signal),
  });
  const isNotFound = query.error instanceof NotFoundError;
  const season = query.data ?? null;
  const isOpen = adhaOn && season !== null && season.phase !== "closed";
  return { ...query, adhaOn, season, isOpen, isNotFound };
}
