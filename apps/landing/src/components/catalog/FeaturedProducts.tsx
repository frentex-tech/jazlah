"use client";
import { Link } from "@jazlah/ui";
import { products } from "@/content/products";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
import type { CardPage, Categories } from "@/catalog";
import { usePublicList } from "./usePublicList";
import { CardSkeletons, ProductCard, GRID } from "./ProductCard";
import { SectionHeader, Forward } from "../SectionHeader";
import { CollectionState } from "./CollectionState";

export function FeaturedProducts({ lang }: { lang: Locale }) {
  const categories = usePublicList<Categories>("/categories/");
  const first = categories.data?.items[0];
  const list = usePublicList<CardPage>(
    categories.isPending
      ? null
      : "/products/?limit=20" +
          (first ? "&categoryId=" + encodeURIComponent(first.id) : ""),
  );
  // Preserve the existing first-category selection without claiming a sales rank.
  const items = list.data?.items
    .slice()
    .sort((a, b) => (b.minPriceHalalas ?? 0) - (a.minPriceHalalas ?? 0))
    .slice(0, 8);
  const t = products[lang];
  return (
    <section
      className="wrap catalog-frame py-section"
      aria-labelledby="featured-title"
    >
      <div
        className={
          items?.length && items.length <= 2 ? "mx-auto max-w-feature" : ""
        }
      >
        <SectionHeader title={t.featured.title} id="featured-title">
          <Link
            className="action-link"
            href={url(lang, "products/") + "?category=all"}
          >
            {store[lang].viewAll}
            <Forward />
          </Link>
        </SectionHeader>
        {list.isError ? (
          <CollectionState lang={lang} loading={false} retry={list.refetch} />
        ) : items?.length === 0 ? (
          <p
            role="status"
            className="rounded-card bg-surface-muted p-s24 text-center"
          >
            {t.none.title}
          </p>
        ) : (
          <ul dir={lang === "ar" ? "rtl" : "ltr"} className={GRID} data-count={items?.length} aria-busy={!items}>
            {items ? (
              items.map((product) => (
                <li key={product.id}>
                  <ProductCard lang={lang} product={product} />
                </li>
              ))
            ) : (
              <CardSkeletons count={4} />
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
