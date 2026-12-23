"use client";
import { useRef } from "react";
import { IconButton, Link } from "@jazlah/ui";
import { Dunes } from "@jazlah/ui/dunes";
import { CaretRightIcon } from "@jazlah/icons";
import { landing } from "@/content/landing";
import { products } from "@/content/products";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
import type { CardPage, Categories } from "@/catalog";
import { usePublicList } from "./usePublicList";
import { CardSkeletons, ProductCard } from "./ProductCard";
import { Forward } from "../SectionHeader";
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
  const shelf = useRef<HTMLUListElement>(null);
  /** One screen further, or back to the start from the end. */
  const next = () => {
    const el = shelf.current;
    if (!el) return;
    const end = Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 40;
    const step = lang === "ar" ? -el.clientWidth : el.clientWidth;
    el.scrollTo({
      left: end ? 0 : el.scrollLeft + step,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };
  return (
    <section className="shelf-land" aria-labelledby="featured-title">
      <Dunes ridge="shelf" className="dunes-above" />
      <div className="wrap">
        <div className="mb-s20 flex items-end justify-between gap-s12 md:mb-s28">
          <h2 id="featured-title" className="section-title">{t.featured.title}</h2>
          <Link className="action-link shrink-0" href={url(lang, "products/") + "?category=all"}>
            {store[lang].viewAll}
            <Forward />
          </Link>
        </div>
        {list.isError ? (
          <CollectionState lang={lang} loading={false} retry={list.refetch} />
        ) : items?.length === 0 ? (
          <p
            role="status"
            className="rounded-card bg-white p-s24 text-center"
          >
            {t.none.title}
          </p>
        ) : (
          <div className="relative">
          <ul ref={shelf} className="shelf" aria-busy={!items}>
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
          {items && items.length > 4 && (
            <div className="shelf-next">
              <IconButton label={landing[lang].next} className="grid size-touch place-items-center rounded-full border border-border bg-surface text-ink shadow-pop hover:bg-primary hover:text-white" onClick={next}>
                <CaretRightIcon aria-hidden size={20} className="rtl:rotate-180" />
              </IconButton>
            </div>
          )}
          </div>
        )}
      </div>
      <Dunes ridge="deep" />
    </section>
  );
}
