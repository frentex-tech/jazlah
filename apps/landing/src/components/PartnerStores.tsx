"use client";
import { Link, Button } from "@jazlah/ui";
import { useState } from "react";
import { StorefrontIcon } from "@jazlah/icons";
import { StoreCard } from "@/features/stores/StoreCard";
import { useVendors } from "./catalog/usePublicList";
import { CollectionState } from "./catalog/CollectionState";
import { store } from "@/content/store";
import { landing } from "@/content/landing";
import { url, type Locale } from "@/site";
import { SectionHeader, Forward } from "./SectionHeader";
/** The last card on the shelf: an invitation for the next butcher. */
export function JoinCard({ lang, after, heading: Heading = "h3" }: { lang: Locale; after: number; heading?: "h2" | "h3" }) {
  const t = landing[lang].join;
  return (
    <div className={"join-card inverse " + (after % 2 ? "" : "md:col-span-2 ") + ["lg:col-span-3", "lg:col-span-2", "lg:col-span-1"][after % 3]}>
      <div>
        <Heading className="text-web-2xl leading-heading">{t.title}</Heading>
        <p className="mt-s4 max-w-s62ch text-white/90">{t.text}</p>
      </div>
      <Link className="action-gold" href={url(lang, "partners/")}>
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
              <div className="grid gap-x-s20 gap-y-s28 md:grid-cols-2 lg:grid-cols-3">
                {items.slice(0, expanded ? items.length : 6).map((v) => (
                  <StoreCard key={v.id} vendor={v} lang={lang} />
                ))}
                <JoinCard lang={lang} after={expanded ? items.length : Math.min(items.length, 6)} />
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
