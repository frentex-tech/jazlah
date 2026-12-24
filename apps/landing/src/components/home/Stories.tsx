"use client";
import { useState } from "react";
import { Button } from "@jazlah/ui";
import type { StoryGroups } from "@/catalog";
import { landing } from "@/content/landing";
import {
  StoryMedia,
  StoryViewer,
  storyAuthor,
} from "@/features/stories/StoryViewer";
import type { Locale } from "@/site";
import { usePublicList } from "../catalog/usePublicList";

/** Butchers' and customers' stories as small thumbnails; tapping one opens it full size. Hidden when nobody has a live story. */
export function Stories({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const list = usePublicList<StoryGroups>("/stories/");
  const [open, setOpen] = useState<number | null>(null);
  const groups = (list.data?.items ?? [])
    .map((g) => ({ ...g, stories: (g.stories ?? []).filter((s) => s.mediaUrl) }))
    .filter((g) => g.stories.length > 0);
  if (!groups.length) return null;
  return (
    <section className="wrap pt-s20 md:pt-s32" aria-labelledby="stories-title">
      <h2 id="stories-title" className="sr-only">
        {t.stories}
      </h2>
      <ul className="rail">
        {groups.map((g, i) => {
          const { name } = storyAuthor(g, lang);
          return (
            <li key={g.key} className="w-story shrink-0 snap-start md:w-story-lg">
              <Button
                aria-label={t.storyOpen(name)}
                className="group block w-full"
                onClick={() => setOpen(i)}
              >
                <span className="story-card">
                  <StoryMedia story={g.stories[0]} />
                </span>
                <bdi className="mt-s4 block truncate text-center text-web-xs font-medium">
                  {name}
                </bdi>
              </Button>
            </li>
          );
        })}
      </ul>
      {open !== null && (
        <StoryViewer
          lang={lang}
          groups={groups}
          start={open}
          close={() => setOpen(null)}
        />
      )}
    </section>
  );
}
