"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button, EmptyState, Link, Skeleton } from "@jazlah/ui";
import { CaretLeftIcon, CaretRightIcon, ProhibitIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/useFeatures";
import { Failure, type Lang } from "@/features/feed/shared";
import { Block } from "./Moderation";
export function Blocked({ lang }: Lang) {
  return (
    <FeatureGate name="chat" lang={lang}>
      <Guard lang={lang}>{(me) => <List lang={lang} user={me.userId} />}</Guard>
    </FeatureGate>
  );
}
function List({ lang, user }: Lang & { user: string }) {
  const request = useBff(),
    t = chat[lang];
  const result = useInfiniteQuery({
    queryKey: ["chat", user, "blocks"],
    initialPageParam: "",
    queryFn: ({ signal, pageParam }) =>
      request("/v1/customer/blocks", "get", {
        signal,
        query: pageParam
          ? new URLSearchParams({ cursor: pageParam })
          : undefined,
      }),
    getNextPageParam: (p) => p.nextCursor,
  });
  const items = result.data?.pages.flatMap((p) => p.items),
    Back = lang === "ar" ? CaretRightIcon : CaretLeftIcon;
  return (
    <div className="mx-auto grid max-w-feature gap-s16">
      <Link
        className="action-link justify-self-start"
        href={"/" + lang + "/chat/"}
      >
        <Back aria-hidden size={18} />
        {t.title}
      </Link>
      <h1 className="display text-web-3xl">{t.blocks}</h1>
      {result.isPending && <Skeleton />}
      {result.error && (
        <Failure error={result.error} lang={lang} retry={result.refetch} />
      )}
      {items && !items.length && (
        <EmptyState
          heading="h2"
          icon={<ProhibitIcon size={40} />}
          title={t.noBlocks}
          description=""
        />
      )}
      {!!items?.length && (
        <div className="overflow-hidden rounded-card border border-border">
          {items.map((x) => (
            <div key={x.userId} className="chat-row">
              <span aria-hidden className="chat-avatar">
                {(x.name || t.user).trim().charAt(0)}
              </span>
              <span className="min-w-0 flex-1 truncate font-bold">
                {x.name || t.user}
              </span>
              <Block lang={lang} id={x.userId} unblock />
            </div>
          ))}
        </div>
      )}
      {result.hasNextPage && (
        <Button
          className="action-outline"
          disabled={result.isFetching}
          onClick={() => void result.fetchNextPage()}
        >
          {feed[lang].more}
        </Button>
      )}
    </div>
  );
}
