"use client";
import { Link } from "@jazlah/ui";

import { useEffect, useState } from "react";
import { url, type Locale } from "@/site";
import { products } from "@/content/products";
import { catalog, type Card, type CardPage, type Categories } from "@/catalog";
import { CardSkeletons, ProductCard } from "./ProductCard";
import { BUTTON_QUIET } from "./StatePanel";

// The home page's taste of the catalog, from the first category in display order (the carcasses). If the catalog
// does not answer, the section leaves the page: the home never shows an error.
// shortcut: "the 8 dearest of its newest 20" stands in for a choice (whole animals, not offal), replace with the
// catalog's "featured" mark when it has one.
export function FeaturedProducts({ lang }: { lang: Locale }) {
  const t = products[lang].featured;
  const [items, setItems] = useState<Card[] | "loading" | "none">("loading");
  useEffect(() => {
    catalog<Categories>("/categories/")
      .then((c) =>
        catalog<CardPage>(
          `/products/?limit=20${c.items[0] ? `&categoryId=${c.items[0].id}` : ""}`,
        ),
      )
      .then(
        (p) => {
          const dearest = [...p.items]
            .sort((a, b) => (b.minPriceHalalas ?? 0) - (a.minPriceHalalas ?? 0))
            .slice(0, 8);
          setItems(dearest.length ? dearest : "none");
        },
        () => setItems("none"),
      );
  }, []);
  if (items === "none") return null;
  return (
    <section
      aria-labelledby="featured-title"
      className="col-span-full grid grid-cols-subgrid content-start"
    >
      <div className="col-span-full flex min-h-s56 flex-wrap items-center gap-s16">
        <div>
          <h2 id="featured-title" className="display text-web-3xl text-ink">
            {products[lang].title}
          </h2>
        </div>
        <Link href={url(lang, "products/")} className={BUTTON_QUIET}>
          {t.all}
        </Link>
      </div>
      <ul
        className="mt-s16 col-span-full grid grid-cols-subgrid gap-y-s16"
        aria-busy={items === "loading"}
      >
        {items === "loading" ? (
          <CardSkeletons count={4} />
        ) : (
          items.map((p) => (
            <li className="min-w-0" key={p.id}>
              <ProductCard lang={lang} product={p} />
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
