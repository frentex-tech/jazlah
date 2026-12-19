"use client";
import { useState } from "react";
import { usePublicList } from "./catalog/usePublicList";
import { IconButton, Link, MenuDrawer, TextField } from "@jazlah/ui";
import {
  ArrowRightIcon,
  StoreLogo,
  ListIcon,
  XIcon,
  MagnifyingGlassIcon,
} from "@jazlah/icons";
import { url, type Locale, type PagePath } from "@/site";
import { common } from "@/content/common";
import { products } from "@/content/products";
import { store } from "@/content/store";
import { AccountMenu } from "@/features/customer/session";
import { DeliveryLocation } from "@/features/customer/DeliveryLocation";
import { CartBadgeLink } from "@/features/cart/useCart";
import { text, type Categories } from "@/catalog";
import { ProductImage } from "./catalog/ProductImage";

export function CategoriesNav({
  lang,
  tiles = false,
}: {
  lang: Locale;
  tiles?: boolean;
}) {
  const data = usePublicList<Categories>("/categories/");
  if (!data?.items.length) return null;
  return (
    <nav
      aria-label={tiles ? store[lang].categories : store[lang].browse}
      className={
        tiles
          ? "grid grid-cols-2 gap-s16 md:grid-cols-4"
          : "wrap hidden items-center gap-s32 overflow-x-auto text-web-sm lg:flex"
      }
    >
      {data.items.map((cat, i) => (
        <Link
          key={cat.id}
          href={url(lang, "products/") + "?category=" + cat.id}
          className={
            tiles
              ? "block font-medium hover:text-primary"
              : "inline-flex items-center whitespace-nowrap hover:text-primary"
          }
        >
          {tiles && (
            <span className="mb-s8 block aspect-landscape overflow-hidden rounded-image">
              <ProductImage
                src={
                  "/images/" +
                  ["lamb-raw", "cuts", "steaks-dark", "butcher-block"][i % 4] +
                  ".jpg"
                }
                alt=""
              />
            </span>
          )}
          {text(cat.name, lang)}
        </Link>
      ))}
    </nav>
  );
}

export function Header({ lang, path }: { lang: Locale; path: PagePath }) {
  const t = common[lang],
    s = store[lang],
    p = products[lang],
    other = lang === "ar" ? "en" : "ar";
  const [drawer, setDrawer] = useState(false),
    [search, setSearch] = useState(false);
  const field = (
    <form
      role="search"
      action={url(lang, "products/")}
      className="flex min-w-0 flex-1 items-center gap-s4 lg:max-w-search"
    >
      <div className="min-w-0 flex-1">
        <TextField
          name="q"
          type="search"
          minLength={2}
          maxLength={100}
          label={p.search}
          labelHidden
          hiddenReason="Search landmark"
          placeholder={p.searchPlaceholder}
        />
      </div>
      <IconButton type="submit" label={p.search}>
        <MagnifyingGlassIcon size={22} />
      </IconButton>
    </form>
  );
  const language = (
    <Link
      href={url(other, path)}
      data-lang-switch
      hrefLang={other}
      lang={other}
      title={t.switchLang}
      className="inline-flex items-center text-web-sm"
    >
      {t.switchLabel}
    </Link>
  );
  const toggle = (
    <IconButton
      label={p.search}
      aria-expanded={search}
      onClick={() => setSearch(!search)}
    >
      <MagnifyingGlassIcon size={22} />
    </IconButton>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white text-ink">
      <Link
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:bg-white"
      >
        {t.skip}
      </Link>
      <div className="wrap flex h-header items-center gap-s8 lg:justify-between lg:gap-s24">
        <div className="flex-1 lg:hidden">
          <IconButton
            data-testid="menu-open"
            label={t.menu}
            onClick={() => setDrawer(true)}
          >
            <ListIcon size={22} />
          </IconButton>
        </div>
        <Link
          href={url(lang)}
          aria-label={t.siteName + " " + t.home}
          className="shrink-0"
        >
          <StoreLogo aria-hidden className="h-s52 w-auto" />
        </Link>
        <div className="hidden lg:contents">
          <div className="min-w-0 max-w-sm">
            <DeliveryLocation lang={lang} />
          </div>
          {field}
          <AccountMenu lang={lang} />
          {language}
        </div>
        <div className="flex flex-1 items-center justify-end lg:flex-none">
          <div className="lg:hidden">{toggle}</div>
          <CartBadgeLink lang={lang} />
        </div>
      </div>
      {!drawer && search && (
        <div className="wrap pb-s12 lg:hidden">{field}</div>
      )}
      <CategoriesNav lang={lang} />
      {drawer && (
        <MenuDrawer label={t.menu} close={() => setDrawer(false)}>
          <div className="mb-s16 flex items-center justify-between">
            <IconButton label={s.close} onClick={() => setDrawer(false)}>
              <XIcon size={22} />
            </IconButton>
            {toggle}
            <AccountMenu lang={lang} />
            <CartBadgeLink lang={lang} />
          </div>
          {search && field}
          <nav
            aria-label={t.menu}
            className="flex gap-s24 border-b border-border"
          >
            <Link href={url(lang)}>{t.home}</Link>
            <Link href={url(lang, "products/")}>{t.nav.products}</Link>
            <Link href={url(lang, "orders/")}>{s.orders}</Link>
          </nav>
          <DeliveryLocation lang={lang} />
          <Link
            href={url(lang, "products/")}
            className="my-s16 flex items-center gap-s12 rounded-card border border-border bg-white p-s12 hover:border-primary"
          >
            <span className="size-s80 shrink-0 overflow-hidden rounded-image">
              <ProductImage src="/images/cuts.jpg" alt="" eager />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-web-lg font-bold text-primary">
                {s.start}
              </span>
              <span className="block text-web-sm text-ink-2">
                {s.startLine}
              </span>
            </span>
            <ArrowRightIcon
              aria-hidden
              size={22}
              className="shrink-0 text-primary rtl:rotate-180"
            />
          </Link>
          <CategoriesNav lang={lang} tiles />
          <nav
            aria-label={t.footer.legal + " · " + t.footer.company}
            className="mt-s24 grid border-t border-border pt-s16"
          >
            <Link href={url(lang, "about/")}>{t.nav.about}</Link>
            <Link href={url(lang, "contact/")}>{t.nav.contact}</Link>
            <Link href={url(lang, "privacy/")}>{t.footer.privacy}</Link>
            <Link href={url(lang, "terms/")}>{t.footer.terms}</Link>
            {language}
          </nav>
        </MenuDrawer>
      )}
    </header>
  );
}
