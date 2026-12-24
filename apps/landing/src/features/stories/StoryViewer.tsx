"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { components } from "@jazlah/api-client";
import { IconButton, Link } from "@jazlah/ui";
import {
  CaretLeftIcon,
  CaretRightIcon,
  PauseIcon,
  PlayGlyphIcon,
  StorefrontIcon,
  XIcon,
} from "@jazlah/icons";
import { text } from "@/catalog";
import { storePath } from "@/links";
import { useBff } from "@/client";
import { Forward } from "@/components/SectionHeader";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { url, type Locale } from "@/site";

export type PublicStory = components["schemas"]["PublicStoryResponseDto"];
export type StoryGroup = components["schemas"]["StoryGroupResponseDto"];

const PHOTO_MS = 6000;

/** A customer goes by first name, with the butcher they bought from beneath it. */
export function storyAuthor(group: StoryGroup, lang: Locale) {
  const vendor = text((group.vendor ?? group.stories[0]?.vendor)?.name, lang);
  return group.authorType === "customer"
    ? { name: group.authorName, from: vendor }
    : { name: text(group.vendor?.name, lang) || group.authorName, from: "" };
}

export function StoryMedia({
  story,
  playing = false,
}: {
  story: Pick<PublicStory, "mediaUrl" | "mediaKind" | "caption" | "authorName">;
  playing?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [broken, setBroken] = useState<string | null>(null);

  useEffect(() => {
    if (playing) void video.current?.play().catch(() => {});
    else video.current?.pause();
  }, [playing]);

  if (!story.mediaUrl || broken === story.mediaUrl) return null;

  return story.mediaKind === "video" ? (
    <video
      ref={video}
      aria-label={story.caption || story.authorName}
      src={story.mediaUrl}
      muted
      playsInline
      preload="metadata"
      className="absolute inset-0 size-full object-cover"
    />
  ) : (
    <img
      src={story.mediaUrl}
      alt=""
      onError={() => setBroken(story.mediaUrl)}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

function Avatar({ group, name }: { group: StoryGroup; name: string }) {
  const logo = group.vendor?.logoUrl;
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <span className="grid size-s36 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-gold-bright bg-gold-soft font-bold text-primary">
      {group.authorType === "customer" ? (
        <span aria-hidden>{name.trim().charAt(0)}</span>
      ) : logo && !logoFailed ? (
        <img
          src={logo}
          alt=""
          onError={() => setLogoFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <StorefrontIcon aria-hidden size={18} />
      )}
    </span>
  );
}

export function StoryViewer({
  lang,
  groups: current,
  start,
  close,
}: {
  lang: Locale;
  groups: StoryGroup[];
  start: number;
  close: () => void;
}) {
  const t = landing[lang];
  const request = useBff();
  // The stories as they were on opening: a refreshed list must not move or remove the one being watched.
  const [groups] = useState(current);
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState({ g: start, s: 0 });
  const [paused, setPaused] = useState(false);

  const group = groups[at.g];
  const story = group.stories[at.s];
  const time =
    story.mediaKind === "video" ? (story.durationMs ?? PHOTO_MS) : PHOTO_MS;

  useEffect(() => {
    ref.current?.showModal();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  // Count a view once each time a story is opened; never delay playback and ignore failures on purpose.
  const countedIdRef = useRef<string | null>(null);
  useEffect(() => {
    const id = story.id;
    if (countedIdRef.current === id) return;
    countedIdRef.current = id;
    void request("/v1/public/stories/{id}/views", "post", { id }).catch(() => {
      // View counting is best-effort telemetry and must never interrupt or alter the story viewer.
    });
  }, [request, story.id]);

  const next = useCallback(() => {
    if (at.s + 1 < groups[at.g].stories.length) setAt({ g: at.g, s: at.s + 1 });
    else if (at.g + 1 < groups.length) setAt({ g: at.g + 1, s: 0 });
    else ref.current?.close();
  }, [at, groups]);

  const prev = () => {
    if (at.s > 0) setAt({ g: at.g, s: at.s - 1 });
    else if (at.g > 0) setAt({ g: at.g - 1, s: 0 });
  };

  const { name, from } = storyAuthor(group, lang);
  const link = story.link;
  const vendor = group.vendor ?? story.vendor;
  const href =
    link?.kind === "product" && link.id
      ? url(lang, `products/${link.id}/`)
      : link?.kind === "store" && link.id && link.id !== vendor?.id
        ? url(lang, `stores/${link.id}/`)
        : vendor
          ? url(lang, storePath(vendor))
          : null;

  const round =
    "grid size-touch place-items-center rounded-control bg-primary-night/60 text-white hover:bg-primary-night";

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
        <StoryMedia story={story} playing={!paused} />
      </div>
      <div className="inverse absolute inset-x-0 top-0 bg-gradient-to-b from-primary-night/90 to-transparent p-s12 pb-s40">
        <div
          aria-hidden
          className="flex gap-s4"
          style={{ "--story-time": time + "ms" } as object}
        >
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
            {from && (
              <bdi className="block truncate text-web-sm text-white/85">
                {from}
              </bdi>
            )}
          </span>
          <IconButton
            label={paused ? t.play : t.pause}
            className={round}
            onClick={() => setPaused(!paused)}
          >
            {paused ? (
              <PlayGlyphIcon aria-hidden size={18} />
            ) : (
              <PauseIcon aria-hidden size={18} />
            )}
          </IconButton>
          <IconButton
            label={store[lang].close}
            className={round}
            onClick={() => ref.current?.close()}
          >
            <XIcon aria-hidden size={20} />
          </IconButton>
        </div>
      </div>
      <div className="inverse absolute inset-x-0 bottom-0 grid gap-s12 bg-gradient-to-t from-primary-night to-transparent p-s16 pt-s64">
        {story.caption && (
          <p className="text-web-lg font-medium">{story.caption}</p>
        )}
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
          <IconButton
            label={t.next}
            className={round + " ms-auto"}
            onClick={next}
          >
            <CaretRightIcon aria-hidden size={18} className="rtl:rotate-180" />
          </IconButton>
        </div>
      </div>
    </dialog>
  );
}
