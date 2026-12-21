"use client";
import { Button } from "@jazlah/ui";
import type { Locale } from "@/site";
import { products } from "@/content/products";
import { store } from "@/content/store";
export function CollectionState({
  lang,
  retry,
  loading,
}: {
  lang: Locale;
  retry: () => void;
  loading: boolean;
}) {
  return loading ? (
    <div
      aria-busy="true"
      className="h-s112 rounded-card bg-surface-muted motion-safe:animate-pulse"
    />
  ) : (
    <div className="flex flex-wrap items-center gap-s12">
      <span role="alert">{store[lang].failed}</span>
      <Button variant="secondary" onClick={() => retry()}>
        {products[lang].error.retry}
      </Button>
    </div>
  );
}
