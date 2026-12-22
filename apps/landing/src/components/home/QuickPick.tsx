"use client";
import Image from "next/image";
import { useState } from "react";
import { Button, Link } from "@jazlah/ui";
import { text, type Categories } from "@/catalog";
import { landing } from "@/content/landing";
import { url, type Locale } from "@/site";
import { usePublicList, useVendors } from "../catalog/usePublicList";
import { Forward } from "../SectionHeader";

type Option = { id: string; label: string };

function Options({ name, legend, options, value, pick }: { name: string; legend: string; options: Option[]; value: string; pick: (id: string) => void }) {
  return (
    <div role="group" aria-labelledby={name} className="min-w-0">
      <p id={name} className="mb-s8 text-web-sm font-semibold text-ink-2">{legend}</p>
      <div className="flex flex-wrap gap-s8">
        {options.map((o) => (
          <Button key={o.id} className="pick" aria-pressed={value === o.id} onClick={() => pick(o.id)}>
            <bdi>{o.label}</bdi>
          </Button>
        ))}
      </div>
    </div>
  );
}

/** Pick a kind of meat and a butcher, then open the products page already filtered. */
export function QuickPick({ lang }: { lang: Locale }) {
  const t = landing[lang].pick;
  const categories = usePublicList<Categories>("/categories/").data?.items ?? [];
  const vendors = useVendors().items ?? [];
  const [category, setCategory] = useState("all");
  const [vendor, setVendor] = useState("all");
  const list = (items: { id: string; name: Categories["items"][number]["name"] }[], all: string) => [
    { id: "all", label: all },
    ...items.slice(0, 6).map((i) => ({ id: i.id, label: text(i.name, lang) })),
  ];
  const query = new URLSearchParams({ category, ...(vendor !== "all" && { vendor }) });
  return (
    <section className="wrap" aria-labelledby="pick-title">
      <div data-reveal className="grid overflow-hidden rounded-banner border border-border bg-surface lg:grid-cols-2">
        <div className="relative aspect-cover lg:order-last lg:aspect-auto">
          <Image src="/images/steaks-dark.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="grid content-center gap-s20 p-s20 md:p-s32 lg:min-h-pick lg:p-s48">
          <div>
            <h2 id="pick-title" className="section-title">{t.title}</h2>
            <p className="mt-s4 text-ink-2">{t.lead}</p>
          </div>
          {categories.length > 0 && (
            <Options name="pick-kind" legend={t.kind} options={list(categories, t.allKinds)} value={category} pick={setCategory} />
          )}
          {vendors.length > 1 && (
            <Options name="pick-store" legend={t.store} options={list(vendors, t.allStores)} value={vendor} pick={setVendor} />
          )}
          <Link className="action-primary w-full sm:w-auto sm:justify-self-start sm:px-s40" href={url(lang, "products/") + "?" + query}>
            {t.cta}
            <Forward />
          </Link>
        </div>
      </div>
    </section>
  );
}
