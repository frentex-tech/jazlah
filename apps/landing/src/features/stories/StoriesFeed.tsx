"use client";

import { useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadMore,
  Skeleton,
} from "@jazlah/ui";
import { StorefrontIcon, WarningCircleIcon } from "@jazlah/icons";
import { catalog, text } from "@/catalog";
import { storiesCopy } from "@/content/stories";
import { useMe } from "@/features/customer/session";
import { formatRiyadhDate, loadErrorText } from "@/features/shared/display";
import { dedupeById, useBffPages } from "@/features/shared/useBffPages";
import type { Locale } from "@/site";
import {
  StoryMedia,
  StoryViewer,
  type PublicStory,
  type StoryGroup,
} from "./StoryViewer";

type PublicStoryPage = components["schemas"]["PublicStoryPageResponseDto"];
type CustomerStory = components["schemas"]["StoryResponseDto"];

function toGroup(story: PublicStory): StoryGroup {
  return {
    key: story.id,
    authorType: story.authorType,
    authorName: story.authorName,
    vendor: story.vendor,
    stories: [story],
  };
}

function storyStatusBadge(
  story: CustomerStory,
  t: (typeof storiesCopy)[Locale],
): { label: string; tone: "neutral" | "success" | "warning" | "danger" } {
  if (story.status === "approved" && story.isExpired) {
    return { label: t.statuses.expired, tone: "neutral" };
  }
  switch (story.status) {
    case "approved":
      return { label: t.statuses.approved, tone: "success" };
    case "pending":
      return { label: t.statuses.pending, tone: "warning" };
    case "rejected":
      return { label: t.statuses.rejected, tone: "danger" };
    case "hidden":
      return { label: t.statuses.hidden, tone: "neutral" };
  }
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

  const items = useMemo(
    () =>
      feed.data
        ? dedupeById(feed.data.pages).filter((s) => Boolean(s.mediaUrl))
        : [],
    [feed.data],
  );

  const groups = useMemo(() => items.map(toGroup), [items]);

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
    <div className="wrap grid gap-s32 py-s24 md:py-s32">
      <header className="grid gap-s8">
        <h1 className="display text-web-3xl text-ink">{t.feedTitle}</h1>
        <p className="text-web-base text-ink-muted">{t.feedSubtitle}</p>
      </header>

      {feed.isPending ? (
        <div className="grid grid-cols-2 gap-s12 sm:grid-cols-3 md:grid-cols-4">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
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
      ) : items.length === 0 ? (
        <EmptyState
          icon={<StorefrontIcon aria-hidden size={32} />}
          title={t.feedEmptyTitle}
          description={t.feedEmptyBody}
        />
      ) : (
        <section aria-label={t.feedTitle} className="grid gap-s20">
          <ul className="grid grid-cols-2 gap-s12 sm:grid-cols-3 md:grid-cols-4">
            {items.map((story, idx) => {
              const vendorName = text(story.vendor?.name, lang);
              const displayName =
                story.authorType === "customer"
                  ? story.authorName
                  : vendorName || story.authorName;
              return (
                <li key={story.id} className="min-w-0">
                  <Button
                    aria-label={t.openStory(displayName)}
                    className="group block w-full text-start"
                    onClick={() => setOpenIndex(idx)}
                  >
                    <span className="story-card">
                      <StoryMedia story={story} playing={false} />
                    </span>
                    <bdi className="mt-s8 block truncate text-web-sm font-semibold text-ink">
                      {displayName}
                    </bdi>
                    {story.caption && (
                      <p className="mt-s4 line-clamp-2 text-web-xs text-ink-muted">
                        {story.caption}
                      </p>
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
            <p className="text-web-sm text-ink-muted">{t.myStoriesEmpty}</p>
          ) : (
            <div className="grid gap-s12">
              <ul className="grid gap-s12 sm:grid-cols-2 lg:grid-cols-3">
                {myStories.items.map((story) => {
                  const badge = storyStatusBadge(story, t);
                  return (
                    <li key={story.id} className="min-w-0">
                      <Card>
                        <div className="flex items-start gap-s12">
                          <div className="relative h-s80 w-s64 shrink-0 overflow-hidden rounded-control bg-surface-muted">
                            <StoryMedia story={story} playing={false} />
                          </div>
                          <div className="grid min-w-0 flex-1 gap-s4">
                            <div className="flex flex-wrap items-center gap-s8">
                              <Badge tone={badge.tone}>{badge.label}</Badge>
                              <span className="text-web-xs text-ink-muted">
                                {formatRiyadhDate(lang, story.createdAt)}
                              </span>
                            </div>
                            {story.orderNumber && (
                              <p className="text-web-xs font-medium text-ink">
                                {t.orderLabel(story.orderNumber)}
                              </p>
                            )}
                            {story.caption && (
                              <p className="line-clamp-2 text-web-sm text-ink-muted">
                                {story.caption}
                              </p>
                            )}
                            {(story.status === "rejected" ||
                              story.status === "hidden") &&
                              story.rejectionReason && (
                                <p
                                  role="note"
                                  className="text-web-xs font-medium text-danger"
                                >
                                  {t.rejectionReasonLabel}:{" "}
                                  {story.rejectionReason}
                                </p>
                              )}
                            {story.status === "approved" && (
                              <p className="text-web-xs text-ink-muted">
                                {t.viewsLabel(story.viewCount)}
                              </p>
                            )}
                          </div>
                        </div>
                      </Card>
                    </li>
                  );
                })}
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

      {openIndex !== null && groups.length > 0 && (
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
