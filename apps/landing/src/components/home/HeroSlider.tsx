"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, IconButton, Link } from "@jazlah/ui";
import { CaretLeftIcon, CaretRightIcon, PauseIcon, PlayGlyphIcon } from "@jazlah/icons";
import { formatNumber } from "@jazlah/ui/format";
import type { Banner, Banners } from "@/catalog";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
import { usePublicList } from "../catalog/usePublicList";

const STAY = 6500;

function bannerHref(banner: Banner, lang: Locale) {
  const { kind, id, url: href } = banner.link ?? {};
  const all = url(lang, "products/");
  if (kind === "product" && id) return url(lang, `products/${id}/`);
  if (kind === "category" && id) return all + "?category=" + encodeURIComponent(id);
  if (kind === "store" && id) return all + "?vendor=" + encodeURIComponent(id);
  if (kind === "url" && href && /^https:\/\//.test(href)) return href;
  return all + "?category=all";
}

/** Slides authored for Jazla. Banners from the dashboard come after the first one, so the page keeps its heading. */
export function HeroSlider({ lang }: { lang: Locale }) {
  const t = landing[lang],
    s = store[lang];
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(true);
  const banners = usePublicList<Banners>("/banners/").data?.items?.filter((b) => b.imageArUrl) ?? [];

  const all = url(lang, "products/") + "?category=all";
  const authored = [
    { key: "lamb", photo: "/images/board-dark.webp", href: all, title: s.headline, text: s.lead, ...t.slides.lamb },
    { key: "cut", photo: "/images/prep.webp", href: all, ...t.slides.cut },
    { key: "stores", photo: "/images/herd.webp", href: "#stores", ...t.slides.stores },
  ].map(({ key, photo, href, title, sub, text, cta }, i) => {
    const Heading = i ? "h2" : "h1";
    return {
      key,
      node: (
        <article className="inverse absolute inset-0 isolate text-white">
          <div className="slide-photo">
            <Image src={photo} alt="" fill priority={!i} sizes="(min-width: 768px) 800px, 100vw" className="object-cover" />
          </div>
          <div className="slide-copy">
            <Heading className="slide-title">{title}</Heading>
            <p className="text-web-lg font-bold text-gold-bright md:text-web-2xl">{sub}</p>
            <p className="max-w-md text-web-base text-white/90 md:text-web-lg">{text}</p>
            <Link className="action-gold mt-s8" href={href}>
              {cta}
            </Link>
          </div>
        </article>
      ),
    };
  });
  const slides: { key: string; node: ReactNode }[] = [
    authored[0],
    ...banners.map((b) => ({
      key: b.id,
      node: (
        <Link href={bannerHref(b, lang)} aria-label={t.banners} className="absolute inset-0 block bg-surface-muted">
          <img src={(lang === "en" && b.imageEnUrl) || b.imageArUrl} alt="" className="size-full object-cover" />
        </Link>
      ),
    })),
    ...authored.slice(1),
  ];
  const count = slides.length;

  const go = useCallback(
    (to: number) => {
      const el = track.current;
      const slide = el?.children[(to + count) % count] as HTMLElement | undefined;
      if (!el || !slide) return;
      el.scrollTo({
        left: slide.offsetLeft - (el.clientWidth - slide.clientWidth) / 2,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    },
    [count],
  );
  useEffect(() => setStill(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  // The slide nearest the middle is the current one, however the visitor got there.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) setIndex(Array.prototype.indexOf.call(el.children, e.target));
      },
      { root: el, threshold: 0.6 },
    );
    Array.from(el.children).forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [count]);
  const auto = !still && !paused && !held;
  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => {
      if (!document.hidden) go(index + 1);
    }, STAY);
    return () => clearTimeout(timer);
  }, [auto, go, index]);

  const arrow = "grid size-touch place-items-center rounded-control border border-border-strong bg-surface text-ink hover:border-primary hover:bg-primary hover:text-white";
  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.banners}
      className="pt-s16 md:pt-s24"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div ref={track} className="stage" data-auto={auto} tabIndex={0} role="group" aria-label={t.banners}>
        {slides.map(({ key, node }, i) => (
          <div key={key} role="group" aria-label={t.slide(formatNumber(i + 1))} className="slide">
            {node}
          </div>
        ))}
      </div>
      <div className="wrap mt-s12 flex items-center justify-between gap-s16">
        <div className="flex items-center" style={{ "--stage-time": STAY + "ms" } as object}>
          {slides.map(({ key }, i) => (
            <Button
              key={key}
              aria-label={t.slide(formatNumber(i + 1))}
              aria-current={i === index}
              className="grid place-items-center"
              onClick={() => go(i)}
            >
              <span className="stage-dot block" data-on={i === index} />
            </Button>
          ))}
        </div>
        <div className="flex gap-s8">
          {!still && (
            <IconButton label={paused ? t.play : t.pause} className={arrow} onClick={() => setPaused(!paused)}>
              {paused ? <PlayGlyphIcon aria-hidden size={18} /> : <PauseIcon aria-hidden size={18} />}
            </IconButton>
          )}
          <IconButton label={t.prev} className={arrow + " max-md:hidden"} onClick={() => go(index - 1)}>
            <CaretLeftIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
          <IconButton label={t.next} className={arrow + " max-md:hidden"} onClick={() => go(index + 1)}>
            <CaretRightIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
        </div>
      </div>
    </section>
  );
}
