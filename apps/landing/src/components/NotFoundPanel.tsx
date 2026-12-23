"use client";
import { IconButton, Link, TextField } from "@jazlah/ui";
import { MagnifyingGlassIcon } from "@jazlah/icons";
import { usePublicList } from "@/components/catalog/usePublicList";
import { ProductImage } from "@/components/catalog/ProductImage";
import { text, type Categories } from "@/catalog";
import { products } from "@/content/products";
import { systemCopy } from "@/content/system";
import { url, type Locale } from "@/site";

export function NotFoundPanel({
  lang,
  heading: Heading = "h1",
}: {
  lang: Locale;
  heading?: "h1" | "h2";
}) {
  const t = systemCopy[lang].notFound;
  const p = products[lang];
  const categories = usePublicList<Categories>("/categories/");
  const items = categories.data?.items?.slice(0, 8) ?? [];

  return (
    <div className="wrap py-s48 md:py-s64">
      <div className="mx-auto max-w-2xl text-center">
        <Heading className="display text-web-3xl text-ink md:text-web-4xl">
          {t.title}
        </Heading>
        <p className="mt-s12 text-web-lg text-ink-2">{t.body}</p>
        <form
          role="search"
          aria-label={t.search}
          action={url(lang, "products/")}
          className="finder mx-auto mt-s24 max-w-search"
        >
          <div className="relative flex min-w-0 flex-1 items-center">
            <TextField
              name="q"
              className="field-bare pe-touch"
              type="search"
              minLength={2}
              maxLength={100}
              label={p.search}
              labelHidden
              hiddenReason="Search landmark"
              placeholder={p.searchPlaceholder}
            />
            <span className="absolute end-s4">
              <IconButton className="header-icon" type="submit" label={p.search}>
                <MagnifyingGlassIcon size={22} />
              </IconButton>
            </span>
          </div>
        </form>
        <div className="mt-s24 flex flex-wrap items-center justify-center gap-s12">
          <Link className="action-primary" href={url(lang)}>
            {t.home}
          </Link>
          <Link className="action-outline" href={url(lang, "products/") + "?category=all"}>
            {t.products}
          </Link>
          <Link className="action-outline" href={url(lang, "orders/")}>
            {t.orders}
          </Link>
        </div>
      </div>
      {items.length > 0 && (
        <section className="mt-s48" aria-label={t.categories}>
          <h2 className="display mb-s20 text-center text-web-2xl text-ink">
            {t.categories}
          </h2>
          <nav aria-label={t.categories} className="grid grid-cols-2 gap-s12 md:grid-cols-4 md:gap-s20">
            {items.map((cat) => (
              <Link
                key={cat.id}
                href={url(lang, "products/") + "?category=" + encodeURIComponent(cat.id)}
                className="group relative isolate flex aspect-landscape min-w-0 items-end overflow-hidden rounded-card bg-primary-deep text-white"
              >
                <span className="absolute inset-0 -z-10">
                  <ProductImage
                    alt=""
                    category
                    src={cat.imageUrl}
                    className="motion-safe:transition-transform motion-safe:duration-reveal motion-safe:group-hover:scale-zoom"
                  />
                </span>
                <bdi className="w-full break-words bg-gradient-to-t from-primary-night to-transparent px-s14 pb-s12 pt-s40 font-bold leading-heading text-web-sm md:text-web-base">
                  {text(cat.name, lang)}
                </bdi>
              </Link>
            ))}
          </nav>
        </section>
      )}
    </div>
  );
}
