"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Link } from "@jazlah/ui";
import { useBff } from "@/client";
import { feed } from "@/content/feed";
import { Guard } from "@/features/customer/session";
import { FeatureGate, useFeature } from "@/features/settings/useFeatures";
import { useBffPages } from "@/features/shared/useBffPages";
import {
  Busy,
  Failure,
  Summary,
  label,
  type Lang,
  type Schema,
} from "./shared";
import { Editor } from "./Editor";
type Props = Lang & { mode: "sell" | "myListings" | "myRequests" };
export type Own =
  Schema["MyFeedListingResponseDto"] | Schema["MyFeedBuyRequestResponseDto"];
export function Owner(props: Props) {
  return (
    <FeatureGate name="feed" lang={props.lang}>
      <Guard lang={props.lang}>
        {(me) => <Tools key={me.userId} {...props} user={me.userId} />}
      </Guard>
    </FeatureGate>
  );
}
function Tools({ lang, mode, user }: Props & { user: string }) {
  const t = feed[lang],
    request = useBff();
  const result = useQuery({
    queryKey: ["feed", user, "me"],
    queryFn: ({ signal }) => request("/v1/customer/feed/me", "get", { signal }),
  });
  const me = result.data;
  if (!me)
    return result.error ? (
      <Failure lang={lang} error={result.error} retry={result.refetch} />
    ) : (
      <Busy />
    );
  const status = me.sellerStatus,
    app = me.application;
  return (
    <div className="grid gap-s20 break-words">
      <h1 className="display text-web-3xl">{t[mode]}</h1>
      <Link className="nav-item" href={"/" + lang + "/feed/"}>
        {t.title}
      </Link>
      {(mode === "sell" || me.feedBanned) && status !== "none" && (
        <strong>{label(lang, status)}</strong>
      )}
      {mode === "sell" ? (
        <>
          {status === "rejected" && app && (
            <p>
              {app.rejectionReasonCode && label(lang, app.rejectionReasonCode)}{" "}
              {app.rejectionNote}
            </p>
          )}
          {(status === "none" || status === "rejected") && (
            <Editor
              lang={lang}
              user={user}
              seller
              done={() => void result.refetch()}
            />
          )}
          {me.isSeller && (
            <Link
              className="action-primary"
              href={"/" + lang + "/feed/my/listings/"}
            >
              {t.myListings}
            </Link>
          )}
        </>
      ) : mode === "myListings" && !me.isSeller ? (
        <Link className="action-outline" href={"/" + lang + "/feed/sell/"}>
          {t.applySeller}
        </Link>
      ) : (
        <Mine lang={lang} user={user} wanted={mode === "myRequests"} me={me} />
      )}
    </div>
  );
}
function Mine({
  lang,
  user,
  wanted,
  me,
}: Lang & { user: string; wanted: boolean; me: Schema["FeedMeResponseDto"] }) {
  const t = feed[lang],
    request = useBff(),
    cache = useQueryClient(),
    chat = useFeature("chat");
  const id = useSearchParams().get("id") || "";
  const [status, tab] = useState("");
  const [edit, setEdit] = useState<Own | null>();
  const [reply, show] = useState("");
  const pages = useBffPages({
    path: wanted
      ? "/v1/customer/feed/my/buy-requests"
      : "/v1/customer/feed/my/listings",
    queryKey: ["feed", user, wanted, status],
    params: { status },
    enabled: !id,
  });
  const single = useQuery<Own>({
    queryKey: ["feed", user, wanted, "post", id],
    enabled: !!id,
    queryFn: ({ signal }) =>
      request(
        wanted
          ? "/v1/customer/feed/my/buy-requests/{id}"
          : "/v1/customer/feed/my/listings/{id}",
        "get",
        { signal, id },
      ),
  });
  const result = id ? single : pages;
  const items: Own[] = id ? (single.data ? [single.data] : []) : pages.items;
  const action = useMutation({
    mutationFn: async ({
      id,
      key,
    }: {
      id: string;
      key: Schema["FeedListingAction"] | Schema["FeedBuyRequestAction"];
    }) => {
      if (key === "delete")
        await request("/v1/customer/feed/my/listings/{id}", "delete", { id });
      else if (key === "close")
        await request("/v1/customer/feed/my/buy-requests/{id}/close", "post", {
          id,
        });
      else if (key !== "edit")
        await request(`/v1/customer/feed/my/listings/{id}/${key}`, "post", {
          id,
        });
    },
    onSettled: () => cache.invalidateQueries({ queryKey: ["feed"] }),
  });
  if (edit !== undefined && !me.feedBanned)
    return (
      <Editor
        user={user}
        lang={lang}
        item={edit ?? undefined}
        wanted={wanted}
        done={() => {
          setEdit(undefined);
          tab("");
        }}
      />
    );
  return (
    <>
      {id ? (
        <Link
          className="action-outline"
          href={
            "/" + lang + "/feed/my/" + (wanted ? "requests" : "listings") + "/"
          }
        >
          {t.all}
        </Link>
      ) : (
        <div className="flex flex-wrap gap-s8">
          {[
            "",
            ...(wanted ? ["open", "closed"] : ["active", "paused"]),
            "expired",
            "removed",
          ].map((k) => (
            <Button
              key={k}
              className={status === k ? "action-primary" : "action-outline"}
              onClick={() => tab(k)}
            >
              {k ? label(lang, k) : t.all}{" "}
              {!wanted &&
                k &&
                " (" +
                  me.listingCounts[k as keyof typeof me.listingCounts] +
                  ")"}
            </Button>
          ))}
          {!me.feedBanned && (
            <Button className="action-primary" onClick={() => setEdit(null)}>
              {wanted ? t.newRequest : t.newListing}
            </Button>
          )}
        </div>
      )}
      {result.isPending && <Busy />}
      {result.error && (
        <Failure
          lang={lang}
          error={result.error}
          retry={() => void result.refetch()}
        />
      )}
      {action.error && <Failure lang={lang} error={action.error} />}
      {result.data && !items.length && <p>{t.empty}</p>}
      {items.map((x) => (
        <article key={x.id} className="min-w-0 border-b border-border pb-s16">
          <Summary lang={lang} item={x} />
          <p>
            {label(lang, x.status)}{" "}
            {x.removedReasonCode && label(lang, x.removedReasonCode)}{" "}
            {x.removedNote}
          </p>
          {"viewsCount" in x && (
            <p>
              {t.views} ({x.viewsCount}){" "}
              {chat && t.talks + " (" + x.conversationsCount + ")"}
            </p>
          )}
          <div className="mt-s12 flex flex-wrap gap-s8">
            {x.allowedActions.map((key) => (
              <Button
                className="action-outline"
                key={key}
                disabled={action.isPending}
                onClick={() => {
                  if (key === "edit") setEdit(x);
                  else if (key !== "delete" || window.confirm(t.confirm))
                    action.mutate({ id: x.id, key });
                }}
              >
                {t[key]}
              </Button>
            ))}
            {chat && wanted && (
              <Button
                className="action-outline"
                onClick={() => show(reply === x.id ? "" : x.id)}
              >
                {t.reply}
              </Button>
            )}
          </div>
          {chat && reply === x.id && <Replies lang={lang} id={x.id} />}
        </article>
      ))}
      {!id && pages.hasNextPage && (
        <Button
          className="action-outline"
          disabled={pages.isFetching}
          onClick={() => void pages.fetchNextPage()}
        >
          {t.more}
        </Button>
      )}
    </>
  );
}
function Replies({ id, lang }: Lang & { id: string }) {
  const t = feed[lang],
    pages = useBffPages({
      path: "/v1/customer/conversations",
      queryKey: ["feed", "replies", id],
      params: { contextId: id, contextType: "feed_buy_request" },
    });
  return (
    <div className="grid gap-s8">
      {pages.isPending && <Busy />}
      {pages.error && (
        <Failure lang={lang} error={pages.error} retry={pages.refetch} />
      )}
      {pages.data && !pages.items.length && <p>{t.noReplies}</p>}
      {pages.items.map((x) => (
        <Link
          className="nav-item"
          key={x.id}
          href={"/" + lang + "/chat/" + x.id + "/"}
        >
          {x.counterpart.name || t.customer} · {x.lastMessage?.body || t.chat}
        </Link>
      ))}
      {pages.hasNextPage && (
        <Button onClick={() => void pages.fetchNextPage()}>{t.more}</Button>
      )}
    </div>
  );
}
