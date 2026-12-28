"use client";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePublicList } from "./catalog/usePublicList";
import { IconButton, Link, MenuDrawer, TextField } from "@jazlah/ui";
import {
  CaretDownIcon,
  HandHeartIcon,
  ListIcon,
  MagnifyingGlassIcon,
  StorefrontIcon,
  Logo,
  XIcon,
} from "@jazlah/icons";
import { url, type Locale, type PagePath } from "@/site";
import { common } from "@/content/common";
import { products } from "@/content/products";
import { store } from "@/content/store";
import { feed } from "@/content/feed";
import { ChatBadgeLink } from "@/features/chat/Badge";
import { AccountMenu, useMe } from "@/features/customer/session";
import { customer } from "@/content/customer";
import { landing } from "@/content/landing";
import { ordersCopy } from "@/content/orders";
import { DeliveryLocation } from "@/features/customer/DeliveryLocation";
import { CartBadgeLink } from "@/features/cart/useCart";
import { NotificationsBell } from "@/features/notifications/Notifications";
import { text, type Categories } from "@/catalog";
import { categoryPath } from "@/links";
import { ProductImage } from "./catalog/ProductImage";

import { useFeature } from "@/features/settings/useFeatures";
import { useAdhaSeason } from "@/features/adha/api";
import { LanguageLink } from "./LanguageLink";
import { NoticeStrip } from "./NoticeStrip";
import { TabBar } from "./TabBar";
import { CollectionState } from "./catalog/CollectionState";
import { SectionHeader } from "./SectionHeader";

/** Marks the categories that wrapped out of the one-line bar, so they are neither half shown nor focusable. */
function useWholeLinks(count: number) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = bar.current;
    if (!nav || !count) return;
    const links = [...nav.querySelectorAll<HTMLElement>("[data-category]")];
    const mark = () => {
      const top = links[0]?.offsetTop;
      const room = parseFloat(getComputedStyle(nav).width) - 2 * parseFloat(getComputedStyle(nav).paddingInlineStart);
      for (const link of links)
        link.style.visibility = link.offsetTop > top || link.offsetWidth > room + 1 ? "hidden" : "";
    };
    // The links too: they change width when the font arrives.
    const watch = new ResizeObserver(mark);
    [nav, ...links].forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [count]);
  return bar;
}

export function CategoriesNav({
  lang,
  mode = "bar",
}: {
  lang: Locale;
  mode?: "tiles" | "drawer" | "bar";
}) {
  const list = usePublicList<Categories>("/categories/");
  const here = usePathname();
  const items = list.data?.items;
  const t = store[lang],
    tiles = mode === "tiles",
    bar = mode === "bar";
  const row = useWholeLinks(bar ? (items?.length ?? 0) : 0);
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
  const shown = Math.min(items.length, limit);
  const links = items.map((cat) => (
    <Link
      data-category
      key={cat.id}
      href={url(lang, categoryPath(cat, items))}
      aria-current={bar && here === url(lang, categoryPath(cat, items)) ? "page" : undefined}
      className={
        bar
          ? "header-nav-link shrink-0"
          : "category-tile group relative isolate flex min-w-0 items-end overflow-hidden rounded-card bg-primary-deep text-white " +
            (tiles ? "h-s160 lg:h-auto" : "h-s88")
      }
    >
      {!bar && (
        <span className="absolute inset-0 -z-10">
          <ProductImage
            alt=""
            category
            src={cat.imageUrl}
            className="motion-safe:transition-transform motion-safe:duration-reveal motion-safe:group-hover:scale-zoom"
          />
        </span>
      )}
      <bdi
        className={
          bar
            ? undefined
            : "w-full break-words bg-gradient-to-t from-primary-night to-transparent px-s14 pb-s12 pt-s40 font-bold leading-heading " +
              (tiles ? "font-display text-web-lg md:p-s20 md:pt-s64 md:text-web-2xl" : "text-web-sm")
        }
      >
        {text(cat.name, lang)}
      </bdi>
    </Link>
  ));
  const grid = tiles ? "category-grid" : "grid grid-cols-2 gap-s10";
  const content = (
    <nav
      aria-label={tiles ? t.categories : t.browse}
      ref={row}
      className={bar ? "-m-s8 flex h-s64 min-w-0 flex-1 flex-wrap gap-x-s28 gap-y-s16 overflow-hidden p-s8" : "min-w-0"}
    >
      <div
        className={bar ? "contents" : grid}
        data-rows={shown > 4 ? 2 : 1}
        style={tiles ? ({ "--columns": shown > 4 ? Math.ceil(shown / 2) : shown } as object) : undefined}
      >
        {links.slice(0, limit)}
      </div>
      {!bar && items.length > limit && (
        <details>
          <summary className="flex min-h-touch cursor-pointer items-center font-semibold text-primary">
            {t.viewAll} ({items.length})
          </summary>
          <div className={grid + " pt-s8"}>{links.slice(limit)}</div>
        </details>
      )}
    </nav>
  );
  return tiles ? (
    <section className="wrap py-section" aria-labelledby="categories-title">
      <SectionHeader id="categories-title" title={landing[lang].today.title} />
      <div className="today">
        <Link className="ram-tile group" href={url(lang, "products/")}>
          <span className="ram-photo">
            <Image src="/images/cutouts/ram.webp" alt="" width={810} height={693} sizes="(min-width: 1024px) 34rem, 24rem" />
          </span>
          <span className="display w-min text-web-4xl leading-none lg:text-web-5xl">{landing[lang].today.whole}</span>
          <span className="mt-s8 max-w-s160 font-medium">{landing[lang].today.wholeText}</span>
        </Link>
        {content}
      </div>
    </section>
  ) : (
    content
  );
}
/** The account block at the top of the menu: a welcome for visitors, shortcuts for members. */
function MenuAccount({ lang }: { lang: Locale }) {
  const me = useMe();
  const t = landing[lang],
    c = customer[lang];
  if (me.data)
    return (
      <div className="rounded-card border border-border bg-surface p-s8">
        <AccountMenu lang={lang} />
      </div>
    );
  return (
    <div className="inverse rounded-card bg-primary-deep p-s20 text-white">
      <p className="display text-web-xl">{t.welcome}</p>
      <p className="mt-s4 text-web-sm text-white/85">{t.welcomeText}</p>
      <div className="mt-s16 flex gap-s8">
        <Link className="action-inverse flex-1 px-s8" href={url(lang, "login/")}>
          {c.login}
        </Link>
        <Link className="action flex-1 border border-white/50 px-s8 hover:bg-white/10" href={url(lang, "signup/")}>
          {c.signup}
        </Link>
      </div>
    </div>
  );
}

/** The company and help pages: one list for the phone menu and the desktop bar. */
function useInfoLinks(lang: Locale) {
  const t = common[lang],
    me = useMe();
  const links: { path: PagePath; label: string }[] = [
    { path: "track/", label: ordersCopy[lang].track.title },
    { path: "about/", label: t.nav.about },
    { path: "faq/", label: t.nav.faq },
    { path: "contact/", label: t.nav.contact },
    { path: "partners/", label: t.joinVendor },
    { path: "privacy/", label: t.footer.privacy },
    { path: "terms/", label: t.footer.terms },
  ];
  if (me.data) links.push({ path: "delete-account/", label: t.footer.deleteAccount });
  return links;
}

/** Those pages on desktop: opens on click or Enter, closes on Escape, a click outside, or tabbing out. */
function HelpMenu({ lang, path }: { lang: Locale; path?: PagePath }) {
  const links = useInfoLinks(lang);
  const box = useRef<HTMLDetailsElement>(null);
  // The browser owns the open state: a visitor can open the menu before React is ready to hear about it.
  useEffect(() => {
    const menu = box.current;
    if (!menu) return;
    const outside = (e: Event) => {
      if (!menu.contains(e.target as Node)) menu.open = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !menu.open) return;
      menu.open = false;
      menu.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <details ref={box} className="help-menu relative shrink-0">
      <summary className="header-nav-link cursor-pointer list-none" data-on={links.some((l) => l.path === path)}>
        {landing[lang].help}
        <CaretDownIcon aria-hidden size={14} weight="bold" className="help-caret" />
      </summary>
      <nav aria-label={landing[lang].help} className="help-panel on-light">
        {links.map((l) => (
          <Link
            key={l.path}
            className="header-nav-link w-full"
            aria-current={l.path === path ? "page" : undefined}
            href={url(lang, l.path)}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </details>
  );
}

function Menu({ lang, close }: { lang: Locale; close: () => void }) {
  const t = common[lang],
    s = store[lang];
  const more = useInfoLinks(lang);
  const feedOn = useFeature("feed");
  const charityOn = useFeature("charity") === true;
  const kitchensOn = useFeature("kitchens") === true;
  const adhaOpen = useAdhaSeason().isOpen;
  const occasionsOn = useFeature("occasions") === true;
  return (
    <MenuDrawer label={t.menu} close={close}>
      <div className="site-bar inverse sticky top-0 z-10 flex h-s64 items-center gap-s8 px-s16">
        <Logo aria-hidden className="h-s48 w-auto" />
        <div className="ms-auto">
          <LanguageLink lang={lang} icon />
        </div>
        <IconButton className="header-icon" label={s.close} onClick={close}>
          <XIcon size={24} />
        </IconButton>
      </div>
      <div className="grid gap-s20 p-s16">
        <MenuAccount lang={lang} />
        <nav aria-label={landing[lang].shop} className="grid gap-s4">
          <Link className="nav-item px-s12" href={url(lang, "stores/")} onClick={close}>
            <StorefrontIcon aria-hidden size={22} className="shrink-0 text-primary" />
            {t.nav.stores}
          </Link>
          {feedOn && <Link className="nav-item px-s12" href={url(lang, "feed/")} onClick={close}>{feed[lang].title}</Link>}
          {kitchensOn && (
            <Link className="nav-item px-s12" href={url(lang, "dishes/")} onClick={close}>
              <StorefrontIcon aria-hidden size={22} className="shrink-0 text-primary" />
              {t.nav.dishes}
            </Link>
          )}
          {adhaOpen && (
            <Link className="nav-item px-s12" href={url(lang, "adha/")} onClick={close}>
              <StorefrontIcon aria-hidden size={22} className="shrink-0 text-primary" />
              {t.nav.adha}
            </Link>
          )}
          {charityOn && (
            <Link className="nav-item px-s12" href={url(lang, "charity/")} onClick={close}>
              <HandHeartIcon aria-hidden size={22} className="shrink-0 text-primary" />
              {t.nav.charity}
            </Link>
          )}
          {occasionsOn && (
            <Link className="nav-item px-s12" href={url(lang, "occasions/")} onClick={close}>
              <StorefrontIcon aria-hidden size={22} className="shrink-0 text-primary" />
              {t.nav.occasions}
            </Link>
          )}
        </nav>
        <CategoriesNav lang={lang} mode="drawer" />
        <nav aria-label={t.footer.company} className="grid grid-cols-2 gap-x-s16 px-s8 text-web-sm">
          {more.map((l) => (
            <Link key={l.path} className="inline-flex items-center text-ink-2 hover:text-primary" href={url(lang, l.path)}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </MenuDrawer>
  );
}

export function Header({ lang, path }: { lang: Locale; path?: PagePath }) {
  const t = common[lang],
    s = store[lang],
    p = products[lang];
  const here = usePathname();
  const charityOn = useFeature("charity") === true;
  const kitchensOn = useFeature("kitchens") === true;
  const adhaOpen = useAdhaSeason().isOpen;
  const occasionsOn = useFeature("occasions") === true;
  const feedOn = useFeature("feed");
  const [drawer, setDrawer] = useState(false);
  return (
    <>
    <header className="site-header sticky z-30 text-ink">
      <Link
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-s12 focus:text-ink"
      >
        {t.skip}
      </Link>
      <NoticeStrip lang={lang} />
      <div className="site-bar inverse">
      <div className="wrap flex flex-wrap items-center gap-x-s4 pb-s12 pt-s8 lg:flex-nowrap lg:gap-x-s24 lg:py-s12">
        <div className="lg:hidden">
          <IconButton
            className="header-icon"
            data-testid="menu-open"
            label={t.menu}
            onClick={() => setDrawer(true)}
          >
            <ListIcon size={26} />
          </IconButton>
        </div>
        <Link href={url(lang)} aria-label={t.siteName + " " + t.home} className="shrink-0">
          <Logo width={88} height={87} aria-hidden className="h-s48 w-auto lg:h-s64" />
        </Link>
        <div className="finder on-light order-last mt-s8 w-full lg:order-none lg:mx-auto lg:mt-0 lg:max-w-finder lg:flex-1">
          <DeliveryLocation lang={lang} />
          <span aria-hidden className="h-s24 shrink-0 border-s border-border-strong" />
          <form
            role="search"
            action={url(lang, "products/")}
            className="relative flex min-w-0 flex-1 items-center"
          >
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
          </form>
        </div>
        <div className="ms-auto flex shrink-0 items-center lg:ms-0 lg:gap-s4">
          <LanguageLink lang={lang} icon />
          <ChatBadgeLink lang={lang} />
          <NotificationsBell lang={lang} />
          <CartBadgeLink lang={lang} />
          <div className="ms-s8 hidden lg:block">
            <AccountMenu lang={lang} />
          </div>
        </div>
      </div>
      <div className={"site-nav wrap hidden items-center text-web-base font-medium lg:flex " + (feedOn ? "gap-s12 xl:gap-s24" : "gap-s28")}>
        <Link className="header-nav-link shrink-0" aria-current={path === "" ? "page" : undefined} href={url(lang)}>
          {t.home}
        </Link>
        <Link
          className="header-nav-link shrink-0"
          aria-current={here === url(lang, "products/") ? "page" : undefined}
          href={url(lang, "products/")}
        >
          {t.nav.products}
        </Link>
        {feedOn && (
          <Link className="header-nav-link shrink-0" aria-current={path?.startsWith("feed/") ? "page" : undefined} href={url(lang, "feed/")}>
            {feed[lang].title}
          </Link>
        )}
        <CategoriesNav lang={lang} />
        <Link
          className="header-nav-link shrink-0"
          aria-current={path?.startsWith("stores/") ? "page" : undefined}
          href={url(lang, "stores/")}
        >
          {t.nav.stores}
        </Link>
        {kitchensOn && (
          <Link
            className="header-nav-link shrink-0"
            aria-current={path === "dishes/" ? "page" : undefined}
            href={url(lang, "dishes/")}
          >
            {t.nav.dishes}
          </Link>
        )}
        {adhaOpen && (
          <Link
            className="header-nav-link shrink-0"
            aria-current={path === "adha/" ? "page" : undefined}
            href={url(lang, "adha/")}
          >
            {t.nav.adha}
          </Link>
        )}
        {charityOn && (
          <Link
            className="header-nav-link shrink-0"
            aria-current={path?.startsWith("charity/") ? "page" : undefined}
            href={url(lang, "charity/")}
          >
            {t.nav.charity}
          </Link>
        )}
        {occasionsOn && (
          <Link
            className="header-nav-link shrink-0"
            aria-current={path?.startsWith("occasions/") ? "page" : undefined}
            href={url(lang, "occasions/")}
          >
            {t.nav.occasions}
          </Link>
        )}
        <Link
          className="header-nav-link shrink-0"
          aria-current={path === "orders/" ? "page" : undefined}
          href={url(lang, "orders/")}
        >
          {s.orders}
        </Link>
        <HelpMenu lang={lang} path={path} />
      </div>
      </div>
      {drawer && <Menu lang={lang} close={() => setDrawer(false)} />}
    </header>
    <TabBar lang={lang} path={path} />
    </>
  );
}
