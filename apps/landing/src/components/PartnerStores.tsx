"use client";
import { Link, Button } from "@jazlah/ui";
import { useState } from "react";
import { StorefrontIcon } from "@jazlah/icons";
import { useVendors } from "./catalog/usePublicList";
import { CollectionState } from "./catalog/CollectionState";
import { text, type Vendor } from "@/catalog";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
import { SectionHeader, Forward } from "./SectionHeader";
function StoreCard({ vendor, lang }: { vendor: Vendor; lang: Locale }) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = [vendor.logoUrl, vendor.coverUrl].find(
    (s) => s && !failed.includes(s),
  );
  return (
    <Link
      className="profile flex min-w-0 items-center gap-s16 rounded-card border border-border bg-white p-s16 hover:border-primary md:p-s20"
      href={url(lang, "products/") + "?vendor=" + encodeURIComponent(vendor.id)}
    >
      <span className="grid size-s64 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-soft text-primary">
        {src ? (
          <img
            src={src}
            loading="lazy"
            alt=""
            className={
              src === vendor.logoUrl
                ? "size-full object-contain"
                : "size-full object-cover"
            }
            onError={() => setFailed((prev) => [...prev, src])}
          />
        ) : (
          <StorefrontIcon aria-hidden size={28} />
        )}
      </span>
      <span className="min-w-0">
        <bdi className="block text-web-lg font-bold">
          {text(vendor.name, lang)}
        </bdi>
        {vendor.city && (
          <bdi className="block text-web-sm text-ink-2">{vendor.city}</bdi>
        )}
        <span className="action-link text-web-sm">
          {store[lang].visit}
          <Forward />
        </span>
      </span>
    </Link>
  );
}
export function StoreLink({
  lang,
  onClick,
  hero = false,
}: {
  lang: Locale;
  onClick?: () => void;
  hero?: boolean;
}) {
  const { items } = useVendors();
  return items?.length ? (
    <Link
      className="inline-flex min-h-touch items-center gap-s8 font-semibold hover:underline"
      onClick={onClick}
      href={url(lang) + "#stores"}
    >
      <StorefrontIcon aria-hidden size={22} />
      {hero ? store[lang].browseStores : store[lang].partners}
    </Link>
  ) : null;
}
export function PartnerStores({ lang }: { lang: Locale }) {
  const { query: list, items } = useVendors();
  const [expanded, setExpanded] = useState(false);
  const t = store[lang];
  if (!items?.length && list.isSuccess) return null;
  return (
    <section
      id="stores"
      className="bg-surface-muted py-section"
      aria-labelledby="stores-title"
    >
      <div className="wrap">
        <div
          className={
            items?.length === 1
              ? "mx-auto max-w-profile"
              : items?.length === 2
                ? "mx-auto max-w-feature"
                : ""
          }
        >
          <SectionHeader id="stores-title" title={t.partners}>
            {items && (items.length > 6 || list.hasNextPage) && (
              <Button
                variant="ghost"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? t.less : t.viewAll}
              </Button>
            )}
          </SectionHeader>
          {items ? (
            <>
              <div
                className={
                  "grid gap-s16 " +
                  (items.length === 1
                    ? ""
                    : items.length === 2
                      ? "md:grid-cols-2"
                      : "md:grid-cols-2 lg:grid-cols-3")
                }
              >
                {items.slice(0, expanded ? items.length : 6).map((v) => (
                  <StoreCard key={v.id} vendor={v} lang={lang} />
                ))}
              </div>
              {expanded && list.hasNextPage && (
                <div className="mt-s16 text-center">
                  {list.isFetchNextPageError && <p role="alert">{t.failed}</p>}
                  <Button
                    variant="secondary"
                    loading={list.isFetchingNextPage}
                    onClick={() => void list.fetchNextPage()}
                  >
                    {t.moreStores}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <CollectionState
              lang={lang}
              loading={list.isPending}
              retry={list.refetch}
            />
          )}
        </div>
      </div>
    </section>
  );
}
