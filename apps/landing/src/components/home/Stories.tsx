"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, IconButton, Link } from "@jazlah/ui";
import { CaretLeftIcon, CaretRightIcon, PauseIcon, PlayGlyphIcon, StorefrontIcon, XIcon } from "@jazlah/icons";
import { text, type StoryGroup, type StoryGroups } from "@/catalog";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";
import { usePublicList } from "../catalog/usePublicList";
import { Forward, SectionHeader } from "../SectionHeader";

type Story = StoryGroup["stories"][number];
const PHOTO_MS = 6000;

function Media({ story, playing }: { story: Story; playing?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (playing) void video.current?.play().catch(() => {});
    else video.current?.pause();
  }, [playing]);
  if (!story.mediaUrl) return null;
  return story.mediaKind === "video" ? (
    <video ref={video} aria-label={story.caption || story.authorName} src={story.mediaUrl} muted playsInline preload="metadata" className="absolute inset-0 size-full object-cover" />
  ) : (
    <img src={story.mediaUrl} alt="" className="absolute inset-0 size-full object-cover" />
  );
}

/** Butchers' stories as tall 9:16 cards. Hidden when nobody has a live story. */
export function Stories({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const list = usePublicList<StoryGroups>("/stories/");
  const [open, setOpen] = useState<number | null>(null);
  const groups = (list.data?.items ?? [])
    .map((g) => ({ ...g, stories: (g.stories ?? []).filter((s) => s.mediaUrl) }))
    .filter((g) => g.stories.length > 0);
  if (!groups.length) return null;
  return (
    <section className="wrap pt-section" aria-labelledby="stories-title">
      <SectionHeader id="stories-title" title={t.stories} lead={t.storiesLead} />
      <ul className="rail">
        {groups.map((g, i) => {
          const { name, from } = author(g, lang);
          return (
            <li key={g.key} data-reveal style={{ "--i": Math.min(i, 6) } as object}>
              <Button aria-label={t.storyOpen(name)} className="story-card lift" onClick={() => setOpen(i)}>
                <Media story={g.stories[0]} />
                <span className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-s8 p-s12 text-start">
                  <Avatar group={g} name={name} />
                  <span className="min-w-0 leading-heading">
                    <bdi className="line-clamp-2 text-web-sm font-bold">{name}</bdi>
                    {from && <bdi className="block truncate text-web-xs text-white/85">{from}</bdi>}
                  </span>
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
      {open !== null && <Viewer lang={lang} groups={groups} start={open} close={() => setOpen(null)} />}
    </section>
  );
}
/** A customer goes by first name, with the butcher they bought from beneath it. */
function author(group: StoryGroup, lang: Locale) {
  const vendor = text((group.vendor ?? group.stories[0]?.vendor)?.name, lang);
  return group.authorType === "customer"
    ? { name: group.authorName, from: vendor }
    : { name: text(group.vendor?.name, lang) || group.authorName, from: "" };
}
function Avatar({ group, name }: { group: StoryGroup; name: string }) {
  const logo = group.vendor?.logoUrl;
  return (
    <span className="grid size-s36 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-gold-bright bg-gold-soft font-bold text-primary">
      {group.authorType === "customer" ? (
        <span aria-hidden>{name.trim().charAt(0)}</span>
      ) : logo ? (
        <img src={logo} alt="" className="size-full object-cover" />
      ) : (
        <StorefrontIcon aria-hidden size={18} />
      )}
    </span>
  );
}

function Viewer({
  lang,
  groups,
  start,
  close,
}: {
  lang: Locale;
  groups: StoryGroup[];
  start: number;
  close: () => void;
}) {
  const t = landing[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState({ g: start, s: 0 });
  const [paused, setPaused] = useState(false);
  const group = groups[at.g],
    story = group.stories[at.s];
  const time = story.mediaKind === "video" ? (story.durationMs ?? PHOTO_MS) : PHOTO_MS;
  useEffect(() => {
    ref.current?.showModal();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);
  const next = useCallback(() => {
    if (at.s + 1 < groups[at.g].stories.length) setAt({ g: at.g, s: at.s + 1 });
    else if (at.g + 1 < groups.length) setAt({ g: at.g + 1, s: 0 });
    else ref.current?.close();
  }, [at, groups]);
  const prev = () => {
    if (at.s > 0) setAt({ g: at.g, s: at.s - 1 });
    else if (at.g > 0) setAt({ g: at.g - 1, s: 0 });
  };
  const { name, from } = author(group, lang);
  const link = story.link;
  const href =
    link?.kind === "product" && link.id
      ? url(lang, `products/${link.id}/`)
      : group.vendor
        ? url(lang, "products/") + "?vendor=" + encodeURIComponent(group.vendor.id)
        : null;
  const round = "grid size-touch place-items-center rounded-control bg-primary-night/60 text-white hover:bg-primary-night";
  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        if ((e.key === "ArrowRight") === (lang === "en")) next();
        else prev();
      }}
      aria-label={name}
      data-paused={paused}
      className="story-view"
    >
      <div key={story.id} className="absolute inset-0">
        <Media story={story} playing={!paused} />
      </div>
      <div className="inverse absolute inset-x-0 top-0 bg-gradient-to-b from-primary-night/90 to-transparent p-s12 pb-s40">
        <div aria-hidden className="flex gap-s4" style={{ "--story-time": time + "ms" } as object}>
          {group.stories.map((s, i) => (
            <span
              key={s.id + at.g}
              className="story-bar"
              data-state={i < at.s ? "done" : i === at.s ? "on" : "next"}
              onAnimationEnd={next}
            >
              <span />
            </span>
          ))}
        </div>
        <div className="mt-s8 flex items-center gap-s8">
          <Avatar group={group} name={name} />
          <span className="min-w-0 flex-1 leading-heading">
            <bdi className="block truncate font-bold">{name}</bdi>
            {from && <bdi className="block truncate text-web-sm text-white/85">{from}</bdi>}
          </span>
          <IconButton label={paused ? t.play : t.pause} className={round} onClick={() => setPaused(!paused)}>
            {paused ? <PlayGlyphIcon aria-hidden size={18} /> : <PauseIcon aria-hidden size={18} />}
          </IconButton>
          <IconButton label={store[lang].close} className={round} onClick={() => ref.current?.close()}>
            <XIcon aria-hidden size={20} />
          </IconButton>
        </div>
      </div>
      <div className="inverse absolute inset-x-0 bottom-0 grid gap-s12 bg-gradient-to-t from-primary-night to-transparent p-s16 pt-s64">
        {story.caption && <p className="text-web-lg font-medium">{story.caption}</p>}
        <div className="flex items-center gap-s8">
          <IconButton label={t.prev} className={round} onClick={prev}>
            <CaretLeftIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
          {href && (
            <Link href={href} className="action-inverse flex-1">
              {link?.kind === "product" ? t.storyProduct : t.storyStore}
              <Forward />
            </Link>
          )}
          <IconButton label={t.next} className={round + " ms-auto"} onClick={next}>
            <CaretRightIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
        </div>
      </div>
    </dialog>
  );
}
