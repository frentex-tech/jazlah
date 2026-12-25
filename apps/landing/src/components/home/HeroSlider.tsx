"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button, IconButton, Link } from "@jazlah/ui";
import { CaretLeftIcon, CaretRightIcon, PauseIcon, PlayGlyphIcon } from "@jazlah/icons";
import { Dunes } from "@jazlah/ui/dunes";
import { formatNumber } from "@jazlah/ui/format";
import type { Banners } from "@/catalog";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { contentLink } from "@/features/shared/contentLink";
import { useFeature } from "@/features/settings/useFeatures";
import { url, type Locale } from "@/site";
import { usePublicList } from "../catalog/usePublicList";

const STAY = 3250;
/** Copies kept on each side, so a wide screen always shows a neighbour. */
const EDGE = 2;
/** The `reveal` duration a slide takes to move, with a little room. */
const MOVE = 750;
/** A finger has to travel this far to change the slide. */
const SWIPE = 48;

/** Finished 3:1 designs across the whole page; phones have their own 4:3 size. The dashboard's banners replace the built-in ones as soon as there are any. */
export function HeroSlider({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const occasionsOn = useFeature("occasions") === true;
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, by: 0, on: false });
  // Runs one past either end, onto a copy, before it comes back to the real slide.
  const [at, setAt] = useState(0);
  const [jump, setJump] = useState(false);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(true);
  // Only the first banner loads with the page; the others wait until it has finished.
  const [loaded, setLoaded] = useState(false);
  const live = usePublicList<Banners>("/banners/").data?.items?.filter((b) => b.imageArUrl) ?? [];

  const all = url(lang, "products/");
  const slides = live.length
    ? live.map((b, i) => ({
        key: b.id,
        src: (lang === "en" && b.imageEnUrl) || b.imageArUrl,
        // The phone image in the same language as the wide one, so no visitor gets a mix.
        phone: (lang === "en" && b.imageEnUrl ? b.phoneImageEnUrl : b.phoneImageArUrl) ?? undefined,
        href: contentLink(lang, b.link, { occasions: occasionsOn })?.href ?? null,
        label: t.slide(formatNumber(i + 1)),
      }))
    : (["points", "cut", "stores"] as const).map((key) => ({
        key: key as string,
        src: `/images/banners/${key}.webp`,
        phone: `/images/banners/${key}-phone.webp`,
        href: key === "stores" ? "#stores" : all,
        label: t.slides[key],
      }));
  // One phone image is enough for the taller size; a banner without one is shown whole inside it.
  const tall = slides.some((s) => s.phone);
  const count = slides.length;
  const edge = count > 1 ? EDGE : 0;
  const index = ((at % count) + count) % count;
  const shown = Array.from({ length: count + edge * 2 }, (_, i) => (((i - edge) % count) + count) % count);

  useEffect(() => setStill(matchMedia("(prefers-reduced-motion: reduce)").matches), []);

  useEffect(() => {
    const done = () => setLoaded(true);
    if (document.readyState === "complete") return done();
    addEventListener("load", done, { once: true });
    return () => removeEventListener("load", done);
  }, []);

  const go = (n: number) => {
    // Already on a copy: let it settle first.
    if (at !== index) return;
    setJump(false);
    setAt(still ? ((n % count) + count) % count : n);
  };
  // From a copy, swap to the same real slide without a movement.
  useEffect(() => {
    if (at === index) return;
    const timer = setTimeout(() => {
      setJump(true);
      setAt(index);
    }, MOVE);
    return () => clearTimeout(timer);
  }, [at, index]);

  const auto = !still && !paused && !held && count > 1;
  useEffect(() => {
    if (!auto || at !== index) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setJump(false);
      setAt(at + 1);
    }, STAY);
    return () => clearInterval(timer);
  }, [auto, at, index]);

  const pull = (by: number) => {
    drag.current.by = by;
    track.current?.style.setProperty("--drag", by + "px");
  };
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" || count < 2) return;
    drag.current = { x: e.clientX, by: 0, on: true };
    setHeld(true);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current.on) pull(e.clientX - drag.current.x);
  };
  const onPointerEnd = (e: PointerEvent) => {
    if (!drag.current.on) return;
    const by = drag.current.by;
    drag.current.on = false;
    track.current?.style.removeProperty("--drag");
    setHeld(false);
    if (e.type === "pointerup" && Math.abs(by) > SWIPE) go(index + (by < 0 === (lang === "en") ? 1 : -1));
  };

  const control = "grid size-touch place-items-center rounded-control text-ink hover:text-primary md:bg-primary-deep md:text-white md:hover:bg-primary md:hover:text-white";
  return (
    <section
      className="relative"
      aria-roledescription="carousel"
      aria-label={t.banners}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <h1 className="sr-only">{store[lang].headline}</h1>
      <div className="stage meets-page inverse" data-phone={tall} role="group" aria-label={t.banners}>
        <div
          ref={track}
          className="stage-track"
          data-jump={jump}
          style={{ "--at": at + edge } as object}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={(e) => {
            // The end of a swipe is not a tap on the banner.
            if (Math.abs(drag.current.by) > 8) e.preventDefault();
            drag.current.by = 0;
          }}
        >
          {shown.map((n, i) => {
            const { key, src, phone, href, label } = slides[n];
            const current = i === at + edge;
            const show = loaded || current;
            const fit = "size-full object-cover" + (tall && !phone ? " max-md:object-contain" : "");
            return (
              <div
                key={i - edge + key}
                role={current ? "group" : undefined}
                aria-hidden={!current || undefined}
                aria-label={current ? t.slide(formatNumber(n + 1)) : undefined}
                className="slide"
              >
                {href ? (
                  <Link href={href} aria-label={label} tabIndex={current ? undefined : -1} draggable={false} className="block size-full">
                    <picture>
                      {phone && <source media="(width < 768px)" srcSet={show ? phone : undefined} />}
                      <img src={show ? src : undefined} alt="" draggable={false} fetchPriority={n ? "auto" : "high"} className={fit} />
                    </picture>
                  </Link>
                ) : (
                  <picture>
                    {phone && <source media="(width < 768px)" srcSet={show ? phone : undefined} />}
                    <img src={show ? src : undefined} alt={label} draggable={false} fetchPriority={n ? "auto" : "high"} className={fit} />
                  </picture>
                )}
              </div>
            );
          })}
        </div>
        <Dunes ridge="page" />
      </div>
      {count > 1 && (
        <div
          className="stage-controls"
          data-auto={auto}
          style={{ "--stage-time": STAY + "ms" } as object}
        >
          <IconButton label={t.prev} className={control + " max-md:hidden"} onClick={() => go(index - 1)}>
            <CaretLeftIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
          {slides.map(({ key }, i) => (
            <Button
              key={key}
              aria-label={t.slide(formatNumber(i + 1))}
              aria-current={i === index}
              className="grid place-items-center md:hidden"
              onClick={() => go(i)}
            >
              <span className="stage-dot block" data-on={i === index} />
            </Button>
          ))}
          <IconButton label={t.next} className={control + " max-md:hidden"} onClick={() => go(index + 1)}>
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
