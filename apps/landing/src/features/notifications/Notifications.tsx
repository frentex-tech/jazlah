"use client";
import { useEffect, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  Skeleton,
} from "@jazlah/ui";
import { BellIcon, WarningCircleIcon } from "@jazlah/icons";
import { formatNumber } from "@jazlah/ui/format";
import { BffError, useBff } from "@/client";
import { Guard } from "@/features/customer/session";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { notificationsCopy } from "@/content/notifications";
import { notificationsPollInterval } from "@/features/orders/status";
import { useFeature } from "@/features/settings/useFeatures";
import { url, type Locale } from "@/site";
import { notificationTargetHref } from "./target";

function useTabVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const sync = () => setVisible(document.visibilityState === "visible");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return visible;
}

/** Header notifications bell matching CartBadgeLink style, polling unread count every 60s while visible. */
/** How many notifications a signed-in customer has not read; 0 for a visitor. */
export function useUnread() {
  const request = useBff();
  const visible = useTabVisible();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async ({ signal }) => {
      try {
        return await request("/v1/customer/me", "get", { signal });
      } catch (e) {
        if (e instanceof BffError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 30_000,
  });

  const authenticated = !!me.data;
  const unread = useQuery({
    queryKey: ["notifications", "unread-count"],
    enabled: authenticated,
    refetchOnWindowFocus: false,
    refetchInterval: notificationsPollInterval(authenticated, visible),
    queryFn: ({ signal }) =>
      request("/v1/customer/notifications/unread-count", "get", { signal }),
  });

  return authenticated ? (unread.data?.count ?? 0) : 0;
}

export function NotificationsBell({ lang }: { lang: Locale }) {
  const t = notificationsCopy[lang];
  const count = useUnread();
  const countText = formatNumber(count);

  return (
    <Link
      href={url(lang, "notifications/")}
      className="header-icon"
    >
      <BellIcon aria-hidden size={22} />
      <span className="sr-only">{t.bellWord}</span>
      <span
        data-testid="header-notifications-count"
        className="header-count"
      >
        {count > 0 ? countText : ""}
      </span>
      {count > 0 && <span className="sr-only">{t.unreadWord(count)}</span>}
    </Link>
  );
}

function relativeTime(lang: Locale, iso: string): string {
  const t = notificationsCopy[lang];
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms) || ms < 60_000) return t.justNow;
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return t.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t.hoursAgo(hours);
  const days = Math.floor(hours / 24);
  return t.daysAgo(days);
}

export function NotificationsInbox({ lang }: { lang: Locale }) {
  return (
    <Guard lang={lang}>{() => <InboxContent lang={lang} />}</Guard>
  );
}

function InboxContent({ lang }: { lang: Locale }) {
  const request = useBff();
  const queryClient = useQueryClient();
  const t = notificationsCopy[lang];
  const charityOn = useFeature("charity") === true;
  const feedOn = useFeature("feed") === true;
  const chatOn = useFeature("chat") === true;
  const occasionsOn = useFeature("occasions") === true;
  const visitsOn = useFeature("visits") === true;

  const query = useInfiniteQuery({
    queryKey: ["notifications", "list"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams();
      if (pageParam) params.set("cursor", pageParam);
      return request("/v1/customer/notifications", "get", {
        query: params.size ? params : undefined,
        signal,
      });
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const markRead = useMutation({
    mutationFn: (id: string) =>
      request("/v1/customer/notifications/{id}/read", "post", { id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: () =>
      request("/v1/customer/notifications/read-all", "post"),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  if (query.isPending) {
    return (
      <div className="grid gap-s12">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={t.error.description}
          action={
            <Button className={BUTTON_QUIET} onClick={() => void query.refetch()}>
              {t.error.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  const items = query.data.pages.flatMap((p) => p.items).filter((item) => feedOn || !item.data.route.startsWith("feed"));
  if (items.length === 0 && !query.hasNextPage) {
    return (
      <Card>
        <EmptyState
          heading="h2"
          icon={<BellIcon size={40} />}
          title={t.empty.title}
          description={t.empty.description}
          action={
            <Link className={BUTTON} href={url(lang, "products/")}>
              {t.empty.cta}
            </Link>
          }
        />
      </Card>
    );
  }

  const hasUnread = items.some((n) => !n.readAt);

  return (
    <div className="grid gap-s16">
      {hasUnread && (
        <div className="flex justify-end">
          <Button
            className={BUTTON_QUIET}
            loading={markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            {markAllRead.isPending ? t.markingAll : t.markAllRead}
          </Button>
        </div>
      )}
      <div className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {items.map((item) => {
          const unread = !item.readAt;
          const title = lang === "ar" ? item.titleAr : item.titleEn;
          const body = lang === "ar" ? item.bodyAr : item.bodyEn;
          const targetHref = notificationTargetHref(lang, item.data, {
            charity: charityOn,
            occasions: occasionsOn,
            visits: visitsOn,
            feed: feedOn,
            chat: chatOn,
          });

          const inner = (
            <div className="flex items-start gap-s12 text-start">
              <span
                aria-hidden
                className={
                  unread
                    ? "mt-s8 inline-block size-s8 shrink-0 rounded-full bg-primary"
                    : "mt-s8 inline-block size-s8 shrink-0 rounded-full bg-transparent"
                }
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-s8">
                  <p className={unread ? "font-bold text-ink" : "font-semibold text-ink"}>
                    {title}
                    {unread && (
                      <span className="sr-only"> ({t.unreadDotLabel})</span>
                    )}
                  </p>
                  <span className="text-web-xs text-ink-2">
                    {relativeTime(lang, item.createdAt)}
                  </span>
                </div>
                <p className="mt-s4 text-web-sm text-ink-2">{body}</p>
              </div>
            </div>
          );

          return (
            <div key={item.id} className={unread ? "bg-primary-soft/50" : undefined}>
              {targetHref ? (
                <Link
                  href={targetHref}
                  className="block p-s16 hover:bg-primary-soft md:px-s20"
                  onClick={() => {
                    if (unread) markRead.mutate(item.id);
                  }}
                >
                  {inner}
                </Link>
              ) : (
                <Button
                  className="block w-full rounded-none bg-transparent p-s16 text-start font-normal text-ink hover:bg-primary-soft md:px-s20"
                  onClick={() => {
                    if (unread) markRead.mutate(item.id);
                  }}
                >
                  {inner}
                </Button>
              )}
            </div>
          );
        })}
      </div>
      {query.hasNextPage && (
        <div className="flex justify-center pt-s8">
          <Button
            className={BUTTON_QUIET}
            loading={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {t.loadMore}
          </Button>
        </div>
      )}
    </div>
  );
}
