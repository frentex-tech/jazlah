"use client";
import { useQuery } from "@tanstack/react-query";
import { StorefrontIcon } from "@jazlah/icons";
import { Link } from "@jazlah/ui";
import { catalog, text, type Vendors } from "@/catalog";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
export function PartnerStores({ lang }: { lang: Locale }) {
  const { data } = useQuery({
    queryKey: ["store-vendors"],
    queryFn: ({ signal }) => catalog<Vendors>("/vendors/?limit=50", signal),
  });
  if (!data?.items.length) return null;
  return (
    <section>
      <h2 className="display mb-s20 text-web-3xl">{store[lang].partners}</h2>
      <div className="flex gap-s16 overflow-x-auto">
        {data.items.map((v) => (
          <Link
            key={v.id}
            className="flex shrink-0 items-center gap-s12 rounded-card border border-border px-s24 py-s16 font-medium hover:border-primary"
            href={url(lang, "products/") + "?vendor=" + v.id}
          >
            <StorefrontIcon size={24} aria-hidden />
            {text(v.name, lang)}
          </Link>
        ))}
      </div>
    </section>
  );
}
