"use client";
import type { ReactNode } from "react";
import { useBff } from "@/client";
import { ordersCopy } from "@/content/orders";
import { RecordId, type ReadPage } from "@/features/shared/RecordId";
import type { Locale } from "@/site";

/** The id of the signed-in customer's order an address names, by its number or by the id itself. */
export function OrderId({
  lang,
  value,
  children,
}: {
  lang: Locale;
  value: string;
  children: (id: string) => ReactNode;
}) {
  const request = useBff();
  const list =
    (scope: "current" | "past"): ReadPage =>
    (cursor, signal) =>
      request("/v1/customer/orders", "get", {
        query: new URLSearchParams({ scope, ...(cursor && { cursor }) }),
        signal,
      });
  return (
    <RecordId
      kind="order"
      value={value}
      lists={[list("current"), list("past")]}
      copy={ordersCopy[lang].error}
    >
      {children}
    </RecordId>
  );
}
