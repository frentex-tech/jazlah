"use client";

import { useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadMore,
  Skeleton,
} from "@jazlah/ui";
import { PlayGlyphIcon, StorefrontIcon, WarningCircleIcon } from "@jazlah/icons";
import { catalog } from "@/catalog";
import { storiesCopy } from "@/content/stories";
import { useMe } from "@/features/customer/session";
import { loadErrorText } from "@/features/shared/display";
import { dedupeById, useBffPages } from "@/features/shared/useBffPages";
import type { Locale } from "@/site";
import { MyStoryCard } from "./MyStoryCard";
import {
  StoryMedia,
  StoryViewer,
  storyAuthor,
  type PublicStory,
  type StoryGroup,
} from "./StoryViewer";

type PublicStoryPage = components["schemas"]["PublicStoryPageResponseDto"];

const GRID = "grid grid-cols-2 gap-x-s12 gap-y-s24 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-s20";

function toGroup(story: PublicStory): StoryGroup {
  return {
    key: story.id,
    authorType: story.authorType,
    authorName: story.authorName,
    vendor: story.vendor,
    stories: [story],
  };
}

export function StoriesFeed({ lang }: { lang: Locale }) {
  const t = storiesCopy[lang];
  const me = useMe();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const feed = useInfiniteQuery<PublicStoryPage>({
    queryKey: ["public", "stories", "feed"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      catalog<PublicStoryPage>(
        "/stories/feed/?limit=20" +
          (typeof pageParam === "string" && pageParam
            ? "&cursor=" + encodeURIComponent(pageParam)
            : ""),
        signal,
      ),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    retry: false,
  });

  const groups = useMemo(
    () => (feed.data ? dedupeById(feed.data.pages).filter((s) => s.mediaUrl).map(toGroup) : []),
    [feed.data],
  );

  const myStories = useBffPages({
    path: "/v1/customer/stories",
    queryKey: ["customer", "stories"],
    limit: 20,
    enabled: Boolean(me.data),
  });

  const errorText = loadErrorText(
    { description: t.feedErrorBody, rateLimited: t.rateLimited },
    feed.error,
  );

  return (
    <div className="grid grid-cols-1 gap-s32">
      <header className="grid gap-s8">
        <h1 className="display text-web-3xl text-ink">{t.feedTitle}</h1>
        <p className="text-web-base text-ink-2">{t.feedSubtitle}</p>
      </header>

      {feed.isPending ? (
        <ul aria-hidden className={GRID}>
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="shimmer aspect-portrait rounded-card bg-surface-muted" />
          ))}
        </ul>
      ) : feed.isError && !feed.data ? (
        <ErrorState
          icon={<WarningCircleIcon aria-hidden size={32} />}
          title={t.feedErrorTitle}
          description={errorText}
          action={
            <Button variant="secondary" onClick={() => feed.refetch()}>
              {t.retry}
            </Button>
          }
        />
      ) : groups.length === 0 && !feed.hasNextPage ? (
        <EmptyState
          icon={<StorefrontIcon aria-hidden size={32} />}
          title={t.feedEmptyTitle}
          description={t.feedEmptyBody}
        />
      ) : (
        <section aria-label={t.feedTitle} className="grid gap-s20">
          <ul className={GRID}>
            {groups.map((group, i) => {
              const { name, from } = storyAuthor(group, lang);
              const story = group.stories[0];
              return (
                <li key={group.key} className="min-w-0">
                  <Button
                    aria-label={t.openStory(name)}
                    className="group block w-full text-start"
                    onClick={() => setOpenIndex(i)}
                  >
                    <span className="relative block aspect-portrait overflow-hidden rounded-card bg-surface-muted">
                      <StoryMedia story={story} />
                      {story.mediaKind === "video" && (
                        <span
                          aria-hidden
                          className="absolute bottom-s8 start-s8 grid size-s36 place-items-center rounded-control bg-primary-night/60 text-white"
                        >
                          <PlayGlyphIcon size={18} />
                        </span>
                      )}
                    </span>
                    <bdi className="mt-s8 block truncate font-semibold">{name}</bdi>
                    {from && <bdi className="block truncate text-web-sm font-normal text-ink-2">{from}</bdi>}
                    {story.caption && (
                      <bdi className="mt-s4 line-clamp-2 text-web-sm font-normal text-ink-2">{story.caption}</bdi>
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>

          <LoadMore
            hasMore={Boolean(feed.hasNextPage)}
            loading={feed.isFetchingNextPage}
            error={feed.isError && feed.data ? errorText : undefined}
            label={t.loadMore}
            loadingLabel={t.loadingMore}
            retryLabel={t.retry}
            onLoadMore={() => void feed.fetchNextPage()}
          />
        </section>
      )}

      {me.data && (
        <section
          aria-labelledby="my-stories-heading"
          className="grid gap-s16 border-t border-border pt-s24"
        >
          <h2 id="my-stories-heading" className="display text-web-2xl text-ink">
            {t.myStoriesTitle}
          </h2>

          {myStories.isPending ? (
            <Skeleton />
          ) : myStories.isError && !myStories.data ? (
            <ErrorState
              icon={<WarningCircleIcon aria-hidden size={32} />}
              title={t.myStoriesError}
              description={loadErrorText(
                { description: t.feedErrorBody, rateLimited: t.rateLimited },
                myStories.error,
              )}
              action={
                <Button variant="secondary" onClick={() => myStories.refetch()}>
                  {t.retry}
                </Button>
              }
            />
          ) : myStories.items.length === 0 ? (
            <p className="text-web-sm text-ink-2">{t.myStoriesEmpty}</p>
          ) : (
            <div className="grid gap-s12">
              <ul className="grid grid-cols-1 gap-s12 sm:grid-cols-2 lg:grid-cols-3">
                {myStories.items.map((story) => (
                  <li key={story.id} className="min-w-0">
                    <MyStoryCard lang={lang} story={story} />
                  </li>
                ))}
              </ul>
              <LoadMore
                hasMore={Boolean(myStories.hasNextPage)}
                loading={myStories.isFetchingNextPage}
                error={
                  myStories.isError && myStories.data
                    ? loadErrorText(
                        {
                          description: t.myStoriesError,
                          rateLimited: t.rateLimited,
                        },
                        myStories.error,
                      )
                    : undefined
                }
                label={t.loadMore}
                loadingLabel={t.loadingMore}
                retryLabel={t.retry}
                onLoadMore={() => void myStories.fetchNextPage()}
              />
            </div>
          )}
        </section>
      )}

      {openIndex !== null && (
        <StoryViewer
          lang={lang}
          groups={groups}
          start={openIndex}
          close={() => setOpenIndex(null)}
        />
      )}
    </div>
  );
}
