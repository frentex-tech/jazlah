"use client";
import { Link, Button } from "@jazlah/ui";
import { useState } from "react";
import { LightMark, MapPinIcon, StorefrontIcon } from "@jazlah/icons";
import { useVendors } from "./catalog/usePublicList";
import { CollectionState } from "./catalog/CollectionState";
import { text, type Vendor } from "@/catalog";
import { store } from "@/content/store";
import { landing } from "@/content/landing";
import { VENDOR_APPLY_URL, url, type Locale } from "@/site";
import { SectionHeader, Forward } from "./SectionHeader";
function StoreCard({ vendor, lang }: { vendor: Vendor; lang: Locale }) {
  const [failed, setFailed] = useState<string[]>([]);
  const ok = (src?: string | null) => (src && !failed.includes(src) ? src : null);
  const cover = ok(vendor.coverUrl),
    logo = ok(vendor.logoUrl);
  const fail = (src: string) => () => setFailed((prev) => [...prev, src]);
  const name = text(vendor.name, lang);
  return (
    <Link
      className="profile lift group block min-w-0 overflow-hidden rounded-card border border-border bg-surface"
      href={url(lang, "products/") + "?vendor=" + encodeURIComponent(vendor.id)}
    >
      <span className="zoom-media relative block aspect-cover bg-primary-deep">
        {cover ? (
          <img src={cover} loading="lazy" alt="" className="size-full object-cover" onError={fail(cover)} />
        ) : (
          <LightMark aria-hidden width={746} height={345} className="absolute inset-0 m-auto h-auto w-1/2 opacity-60" />
        )}
      </span>
      <span className="block px-s16">
        <span className="relative -mt-s40 grid size-s72 shrink-0 place-items-center overflow-hidden rounded-image border-4 border-surface bg-gold-soft text-primary">
          {logo ? (
            <img src={logo} loading="lazy" alt="" className="size-full object-contain" onError={fail(logo)} />
          ) : (
            <StorefrontIcon aria-hidden size={30} />
          )}
        </span>
      </span>
      <span className="flex items-center justify-between gap-s12 p-s16 pt-s12">
        <span className="grid min-w-0 gap-s4">
          <bdi className="text-web-xl font-bold leading-heading">{name}</bdi>
          {vendor.city && (
            <span className="inline-flex items-center gap-s4 text-web-sm text-ink-2">
              <MapPinIcon aria-hidden size={16} className="shrink-0" />
              <bdi>{vendor.city}</bdi>
            </span>
          )}
        </span>
        <span className="grid size-touch shrink-0 place-items-center rounded-control bg-primary-soft text-primary motion-safe:transition-colors group-hover:bg-primary group-hover:text-white">
          <Forward />
        </span>
      </span>
    </Link>
  );
}
/** The last card on the shelf: an invitation for the next butcher. */
function JoinCard({ lang }: { lang: Locale }) {
  const t = landing[lang].join;
  return (
    <div className="inverse col-span-full flex flex-wrap items-center justify-between gap-s20 rounded-card bg-primary p-s24 text-white md:px-s40">
      <div>
        <h3 className="text-web-2xl leading-heading">{t.title}</h3>
        <p className="mt-s4 max-w-s62ch text-white/90">{t.text}</p>
      </div>
      <Link className="action-inverse" href={VENDOR_APPLY_URL}>
        {t.cta}
        <Forward />
      </Link>
    </div>
  );
}
export function StoreLink({
  lang,
  onClick,
  className = "",
}: {
  lang: Locale;
  onClick?: () => void;
  className?: string;
}) {
  const { items } = useVendors();
  return items?.length ? (
    <Link
      className={className}
      onClick={onClick}
      href={url(lang) + "#stores"}
    >
      <StorefrontIcon aria-hidden size={22} className="shrink-0 lg:hidden" />
      {store[lang].partners}
    </Link>
  ) : null;
}
export function PartnerStores({ lang }: { lang: Locale }) {
  const { query: list, items } = useVendors();
  const [expanded, setExpanded] = useState(false);
  const t = store[lang];
  if (!items?.length && list.isSuccess) return null;
  return (
    <section id="stores" className="wrap py-section" aria-labelledby="stores-title">
        <div>
          <SectionHeader id="stores-title" title={landing[lang].storesTitle} lead={landing[lang].storesLead}>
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
              <div className="grid gap-s16 md:grid-cols-2 md:gap-s20 lg:grid-cols-3">
                {items.slice(0, expanded ? items.length : 6).map((v) => (
                  <StoreCard key={v.id} vendor={v} lang={lang} />
                ))}
                <JoinCard lang={lang} />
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
    </section>
  );
}
