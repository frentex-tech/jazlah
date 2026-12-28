"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button, Link } from "@jazlah/ui";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/useFeatures";
import { Busy, Failure, type Lang } from "@/features/feed/shared";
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
  const items = result.data?.pages.flatMap((p) => p.items);
  return (
    <div className="grid gap-s16">
      <h1 className="display text-web-3xl">{t.blocks}</h1>
      <Link className="nav-item" href={"/" + lang + "/chat/"}>
        {t.title}
      </Link>
      {result.isPending && <Busy />}
      {result.error && (
        <Failure error={result.error} lang={lang} retry={result.refetch} />
      )}
      {items && !items.length && <p>{t.noBlocks}</p>}
      {items?.map((x) => (
        <div
          key={x.userId}
          className="flex min-w-0 flex-wrap items-center justify-between gap-s12 border-b border-border py-s12"
        >
          <span className="min-w-0 break-words">{x.name || t.user}</span>
          <Block lang={lang} id={x.userId} unblock />
        </div>
      ))}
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
