"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, IconButton, Link } from "@jazlah/ui";
import { CaretLeftIcon, CaretRightIcon, PauseIcon, PlayGlyphIcon } from "@jazlah/icons";
import { formatNumber } from "@jazlah/ui/format";
import type { Banner, Banners } from "@/catalog";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
import { usePublicList } from "../catalog/usePublicList";

const STAY = 3250;
/** Copies kept on each side, so a wide screen always shows a neighbour. */
const EDGE = 2;
const useBrowserLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

function bannerHref(banner: Banner, lang: Locale) {
  const { kind, id, url: href } = banner.link ?? {};
  const all = url(lang, "products/");
  if (kind === "product" && id) return url(lang, `products/${id}/`);
  if (kind === "category" && id) return all + "?category=" + encodeURIComponent(id);
  if (kind === "store" && id) return all + "?vendor=" + encodeURIComponent(id);
  if (kind === "url" && href && /^https:\/\//.test(href)) return href;
  return all + "?category=all";
}

/** Finished 3:1 designs, shown whole on every screen. The dashboard's banners replace the built-in ones as soon as there are any. */
export function HeroSlider({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(true);
  const [ready, setReady] = useState(false);
  const live = usePublicList<Banners>("/banners/").data?.items?.filter((b) => b.imageArUrl) ?? [];

  const all = url(lang, "products/") + "?category=all";
  const slides = live.length
    ? live.map((b, i) => ({
        key: b.id,
        src: (lang === "en" && b.imageEnUrl) || b.imageArUrl,
        href: bannerHref(b, lang),
        label: t.slide(formatNumber(i + 1)),
      }))
    : (["stores", "cut", "points"] as const).map((key) => ({
        key: key as string,
        src: `/images/banners/${key}.webp`,
        href: key === "stores" ? "#stores" : all,
        label: t.slides[key],
      }));
  const count = slides.length;
  const edge = ready && count > 1 ? EDGE : 0;
  const shown = Array.from({ length: count + edge * 2 }, (_, i) => (((i - edge) % count) + count) % count);

  /** Centre the nth child of the track. */
  const show = useCallback((n: number, smooth: boolean) => {
    const el = track.current;
    const slide = el?.children[n] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({
      left: slide.offsetLeft - (el.clientWidth - slide.clientWidth) / 2,
      behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant",
    });
  }, []);
  useEffect(() => {
    setReady(true);
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  // Start on the first real slide once the copies are in place, and again when the list changes.
  useBrowserLayout(() => show(edge, false), [edge, count, show]);

  // Follow the slide nearest the middle. When it is a copy, move to the real one after the scroll settles.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let settle: ReturnType<typeof setTimeout>;
    const nearest = () => {
      const middle = el.scrollLeft + el.clientWidth / 2;
      const gaps = Array.from(el.children, (c) =>
        Math.abs((c as HTMLElement).offsetLeft + c.clientWidth / 2 - middle),
      );
      return gaps.indexOf(Math.min(...gaps));
    };
    const onScroll = () => {
      setIndex((((nearest() - edge) % count) + count) % count);
      clearTimeout(settle);
      settle = setTimeout(() => {
        const n = nearest();
        const real = ((((n - edge) % count) + count) % count) + edge;
        if (real !== n) show(real, false);
      }, 140);
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(settle);
      el.removeEventListener("scroll", onScroll);
    };
  }, [count, edge, show]);

  const auto = !still && !paused && !held && count > 1;
  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => {
      if (!document.hidden) show(index + edge + 1, true);
    }, STAY);
    return () => clearTimeout(timer);
  }, [auto, edge, index, show]);

  const control = "grid size-touch place-items-center rounded-control text-ink hover:bg-primary-soft hover:text-primary";
  return (
    <section
      className="pt-s16 md:pt-s24"
      aria-roledescription="carousel"
      aria-label={t.banners}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <h1 className="sr-only">{store[lang].headline}</h1>
      <div ref={track} className="stage" data-auto={auto} tabIndex={0} role="group" aria-label={t.banners}>
        {shown.map((n, i) => {
          const { key, src, href, label } = slides[n];
          const copy = i < edge || i >= edge + count;
          return (
            <div
              key={i - edge + key}
              role={copy ? undefined : "group"}
              aria-hidden={copy || undefined}
              aria-label={copy ? undefined : t.slide(formatNumber(n + 1))}
              className="slide"
            >
              <Link href={href} aria-label={label} tabIndex={copy ? -1 : undefined} className="block size-full">
                <img src={src} alt="" fetchPriority={n ? "auto" : "high"} className="size-full object-cover" />
              </Link>
            </div>
          );
        })}
      </div>
      {count > 1 && (
        <div
          className="mt-s4 flex items-center justify-center"
          style={{ "--stage-time": STAY + "ms" } as object}
        >
          <IconButton label={t.prev} className={control + " max-md:hidden"} onClick={() => show(index + edge - 1, true)}>
            <CaretLeftIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
          {slides.map(({ key }, i) => (
            <Button
              key={key}
              aria-label={t.slide(formatNumber(i + 1))}
              aria-current={i === index}
              className="grid place-items-center"
              onClick={() => show(i + edge, true)}
            >
              <span className="stage-dot block" data-on={i === index} />
            </Button>
          ))}
          <IconButton label={t.next} className={control + " max-md:hidden"} onClick={() => show(index + edge + 1, true)}>
            <CaretRightIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
          {!still && (
            <IconButton label={paused ? t.play : t.pause} className={control} onClick={() => setPaused(!paused)}>
              {paused ? <PlayGlyphIcon aria-hidden size={16} /> : <PauseIcon aria-hidden size={16} />}
            </IconButton>
          )}
        </div>
      )}
    </section>
  );
}
