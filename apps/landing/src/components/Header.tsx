"use client";
import { useState } from "react";
import { usePublicList } from "./catalog/usePublicList";
import { IconButton, Link, MenuDrawer, TextField } from "@jazlah/ui";
import {
  ArrowRightIcon,
  BellIcon,
  Logo,
  HouseIcon,
  ReceiptIcon,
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
import { NotificationsBell } from "@/features/notifications/Notifications";
import { notificationsCopy } from "@/content/notifications";
import { text, type Categories } from "@/catalog";
import { ProductImage } from "./catalog/ProductImage";

import { LanguageLink } from "./LanguageLink";
import { StoreLink } from "./PartnerStores";
import { CollectionState } from "./catalog/CollectionState";
import { Forward, SectionHeader } from "./SectionHeader";

export function CategoriesNav({
  lang,
  mode = "bar",
}: {
  lang: Locale;
  mode?: "tiles" | "drawer" | "bar";
}) {
  const list = usePublicList<Categories>("/categories/");
  const items = list.data?.items;
  const t = store[lang],
    tiles = mode === "tiles",
    bar = mode === "bar";
  if (!items?.length)
    return !items && tiles ? (
      <div className="wrap pt-section">
        <CollectionState
          loading={list.isPending}
          retry={list.refetch}
          lang={lang}
        />
      </div>
    ) : null;
  const limit = tiles ? 8 : 4;
  const links = items.map((cat) => (
    <Link
      data-category
      key={cat.id}
      href={url(lang, "products/") + "?category=" + encodeURIComponent(cat.id)}
      className={
        tiles
          ? "group relative isolate flex min-h-s112 min-w-0 items-end overflow-hidden rounded-image bg-primary-deep text-white md:min-h-s160"
          : bar
            ? "inline-flex min-h-touch min-w-0 items-center hover:underline"
            : "nav-item border-b border-border"
      }
    >
      {!bar && (
        <span
          className={
            tiles
              ? "absolute inset-0 -z-10"
              : "h-s40 w-s56 shrink-0 overflow-hidden rounded-control"
          }
        >
          <ProductImage
            alt=""
            category={tiles}
            src={cat.imageUrl}
            className="motion-safe:transition-transform motion-safe:group-hover:scale-zoom"
          />
        </span>
      )}
      <span
        className={
          tiles
            ? "flex w-full items-center justify-between gap-s4 bg-gradient-to-t from-ink via-ink/80 to-transparent px-s12 pb-s12 pt-s40 font-semibold md:text-web-lg"
            : "flex min-w-0 flex-1 items-center justify-between gap-s8"
        }
      >
        <bdi className={bar ? "truncate" : "min-w-0 break-words"}>
          {text(cat.name, lang)}
        </bdi>
        {!bar && <Forward />}
      </span>
    </Link>
  ));
  const grid = tiles
    ? "grid grid-cols-2 gap-s12 md:grid-cols-4 md:gap-s20"
    : "grid";
  const content = (
    <nav
      aria-label={tiles ? t.categories : t.browse}
      className={bar ? "flex min-w-0 flex-1 gap-s16 xl:gap-s32" : "min-w-0"}
    >
      <div className={bar ? "contents" : grid}>{links.slice(0, limit)}</div>
      {items.length > limit &&
        (bar ? (
          <Link
            className="action-link text-header-fg shrink-0"
            href={url(lang, "products/") + "?category=all"}
          >
            {t.viewAll}
          </Link>
        ) : (
          <details>
            <summary className="flex min-h-touch cursor-pointer items-center font-semibold text-primary">
              {t.viewAll} ({items.length})
            </summary>
            <div className={grid}>{links.slice(limit)}</div>
          </details>
        ))}
    </nav>
  );
  return tiles ? (
    <section className="wrap pt-section">
      <SectionHeader title={t.categories} />
      {content}
    </section>
  ) : (
    content
  );
}
export function Header({ lang, path }: { lang: Locale; path: PagePath }) {
  const t = common[lang],
    s = store[lang],
    p = products[lang];
  const [drawer, setDrawer] = useState(false),
    [search, setSearch] = useState(false);
  const field = (
    <form
      role="search"
      action={url(lang, "products/")}
      className="on-light relative flex min-w-0 flex-1 items-center text-ink lg:max-w-search"
    >
      <div className="min-w-0 flex-1">
        <TextField
          name="q"
          className="pe-touch focus:border-ink focus:ring-2 focus:ring-ink"
          type="search"
          minLength={2}
          maxLength={100}
          label={p.search}
          labelHidden
          hiddenReason="Search landmark"
          placeholder={p.searchPlaceholder}
        />
      </div>
      <span className="absolute end-0">
        <IconButton type="submit" label={p.search}>
          <MagnifyingGlassIcon size={22} />
        </IconButton>
      </span>
    </form>
  );
  const language = <LanguageLink lang={lang} />;
  const catalogPage = path === "products/";
  const logo = (
    <Link
      href={url(lang)}
      aria-label={t.siteName + " " + t.home}
      className="shrink-0"
    >
      <Logo width={88} height={87} aria-hidden className="h-s48 w-auto lg:h-s56" />
    </Link>
  );
  const toggle = (
    <IconButton
      className="header-icon" label={p.search}
      aria-expanded={catalogPage ? undefined : search}
      onClick={() =>
        catalogPage
          ? document.getElementById("catalog-search")?.focus()
          : setSearch(!search)
      }
    >
      <MagnifyingGlassIcon size={22} />
    </IconButton>
  );
  return (
    <header className="sticky top-0 z-30 bg-header-bg text-header-fg shadow-header">
      <Link
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:text-ink"
      >
        {t.skip}
      </Link>
      <div className="inverse wrap flex h-s64 lg:h-s80 items-center gap-s8 lg:justify-between lg:gap-s16 xl:gap-s24">
        <div className="flex-1 lg:hidden">
          <IconButton
            className="header-icon" data-testid="menu-open"
            label={t.menu}
            onClick={() => setDrawer(true)}
          >
            <ListIcon size={22} />
          </IconButton>
        </div>

        {logo}
        <div className="hidden lg:contents">
          <div className="min-w-0 max-w-sm">
            <DeliveryLocation lang={lang} />
          </div>
          {catalogPage ? (
            <Link
              href="#catalog-search"
              className="action-link text-header-fg flex-1 justify-center"
            >
              <MagnifyingGlassIcon size={22} />
              {p.search}
            </Link>
          ) : (
            field
          )}
          <AccountMenu lang={lang} />
          {language}
        </div>
        <div className="flex flex-1 items-center justify-end lg:flex-none">
          <div className="lg:hidden">{toggle}</div>
          <NotificationsBell lang={lang} />
          <CartBadgeLink lang={lang} />
        </div>
      </div>
      <div className="inverse wrap pb-s8 lg:hidden">
        <DeliveryLocation lang={lang} />
      </div>
      {!drawer && search && (
        <div className="wrap pb-s12 lg:hidden">{field}</div>
      )}
      <div className="inverse hidden border-t border-header-fg/20 lg:block">
        <div className="wrap flex min-h-s48 items-center gap-s20 text-web-sm font-semibold xl:gap-s32">
          <Link
            className="header-nav-link"
            aria-current={path === "" ? "page" : undefined}
            href={url(lang)}
          >
            {t.home}
          </Link>
          <Link
            className="header-nav-link"
            aria-current={catalogPage ? "page" : undefined}
            href={url(lang, "products/")}
          >
            {t.nav.products}
          </Link>
          <CategoriesNav lang={lang} />
          <Link
            className="header-nav-link shrink-0"
            aria-current={path === "orders/" ? "page" : undefined}
            href={url(lang, "orders/")}
          >
            {s.orders}
          </Link>
          <StoreLink lang={lang} />
        </div>
      </div>
      {drawer && (
        <MenuDrawer label={t.menu} close={() => setDrawer(false)}>
          <div>
            <div className="inverse sticky top-0 z-10 -mx-s16 mb-s12 flex h-s64 items-center gap-s12 bg-header-bg px-s16 text-header-fg">
              <IconButton className="header-icon" label={s.close} onClick={() => setDrawer(false)}>
                <XIcon size={22} />
              </IconButton>
              {logo}
              <div className="ms-auto">{language}</div>
              <NotificationsBell lang={lang} />
              <CartBadgeLink lang={lang} />
            </div>
            {field}
            <div className="mt-s8">
              <DeliveryLocation lang={lang} />
            </div>
            <nav aria-label={t.menu}>
              <Link
                className="nav-item"
                href={url(lang)}
                aria-current={path === "" ? "page" : undefined}
              >
                <HouseIcon size={22} />
                {t.home}
              </Link>
              <Link
                aria-current={catalogPage ? "page" : undefined}
                className="action-primary mb-s12 w-full justify-between"
                href={url(lang, "products/") + "?category=all"}
              >
                {s.start}
                <ArrowRightIcon size={22} className="rtl:rotate-180" />
              </Link>
            </nav>
            <CategoriesNav lang={lang} mode="drawer" />
            <StoreLink lang={lang} onClick={() => setDrawer(false)} />
            <div className="my-s12 flex flex-wrap items-center justify-around gap-s8 rounded-card bg-primary-soft px-s8 py-s4 text-primary">
              <AccountMenu lang={lang} />
              <Link className="nav-item" href={url(lang, "orders/")}>
                <ReceiptIcon size={22} />
                {s.orders}
              </Link>
              <Link className="nav-item" href={url(lang, "notifications/")}>
                <BellIcon size={22} />
                {notificationsCopy[lang].title}
              </Link>
            </div>
            <nav
              aria-label={t.footer.company}
              className="flex flex-wrap gap-x-s20 text-web-sm"
            >
              <Link className="nav-item" href={url(lang, "about/")}>
                {t.nav.about}
              </Link>
              <Link className="nav-item" href={url(lang, "contact/")}>
                {t.nav.contact}
              </Link>
            </nav>
            <nav
              aria-label={t.footer.legal}
              className="flex flex-wrap gap-x-s16 border-t border-border text-web-sm"
            >
              <Link className="nav-item" href={url(lang, "privacy/")}>
                {t.footer.privacy}
              </Link>
              <Link className="nav-item" href={url(lang, "terms/")}>
                {t.footer.terms}
              </Link>
              <Link className="nav-item" href={url(lang, "delete-account/")}>
                {t.footer.deleteAccount}
              </Link>
            </nav>
          </div>
        </MenuDrawer>
      )}
    </header>
  );
}
