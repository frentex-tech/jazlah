"use client";
import { useState } from "react";
import { Button, Link } from "@jazlah/ui";
import type { StoryGroups } from "@/catalog";
import { landing } from "@/content/landing";
import { StoryMedia, StoryViewer, storyAuthor } from "@/features/stories/StoryViewer";
import { url, type Locale } from "@/site";
import { usePublicList } from "../catalog/usePublicList";
import { Forward } from "../SectionHeader";

/** Butchers' and customers' stories as small circles; tapping one opens it full size. Hidden when nobody has a live story. */
export function Stories({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const [open, setOpen] = useState<number | null>(null);
  const list = usePublicList<StoryGroups>("/stories/");
  const groups = (list.data?.items ?? [])
    .map((g) => ({ ...g, stories: (g.stories ?? []).filter((s) => s.mediaUrl) }))
    .filter((g) => g.stories.length > 0);
  if (!groups.length) return null;
  return (
    <section className="wrap pt-s20 md:pt-s32" aria-labelledby="stories-title">
      <h2 id="stories-title" className="sr-only">{t.stories}</h2>
      <ul className="rail story-rail">
        {groups.map((g, i) => {
          const { name } = storyAuthor(g, lang);
          return (
            <li key={g.key} className="w-story shrink-0 snap-start md:w-story-lg">
              <Button aria-label={t.storyOpen(name)} className="group block w-full" onClick={() => setOpen(i)}>
                <span className="story-card">
                  <StoryMedia story={g.stories[0]} />
                </span>
                <bdi className="mt-s8 block truncate text-center text-web-sm font-semibold">{name}</bdi>
                <span className="block text-center text-web-xs text-ink-2">{g.authorType === "customer" ? t.storyCustomer : t.storyButcher}</span>
              </Button>
            </li>
          );
        })}
        <li className="w-story shrink-0 snap-start md:w-story-lg">
          <Link href={url(lang, "stories/")} className="group block w-full">
            <span className="story-card story-all">
              <Forward />
            </span>
            <span className="mt-s8 block text-center text-web-sm font-semibold">{t.storiesAll}</span>
          </Link>
        </li>
      </ul>
      {open !== null && groups[open] && (
        <StoryViewer lang={lang} groups={groups} start={open} close={() => setOpen(null)} />
      )}
    </section>
  );
}
