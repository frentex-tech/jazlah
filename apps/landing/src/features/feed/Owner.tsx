"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Dialog, EmptyState, Link } from "@jazlah/ui";
import {
  ArrowClockwiseIcon,
  ChatCircleTextIcon,
  ClockIcon,
  EyeIcon,
  PencilSimpleIcon,
  PlusIcon,
  ScalesIcon,
  SealCheckIcon,
  StorefrontIcon,
  TrashIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { useBff } from "@/client";
import { feed } from "@/content/feed";
import { Guard } from "@/features/customer/session";
import { FeatureGate, useFeature } from "@/features/settings/useFeatures";
import { formatRiyadhDate } from "@/features/shared/display";
import { useBffPages } from "@/features/shared/useBffPages";
import { StoreCover } from "@/features/stores/StorePhoto";
import {
  amount,
  Busy,
  Failure,
  FeedNav,
  heading,
  label,
  Price,
  Status,
  type Lang,
  type Schema,
} from "./shared";
import { Editor } from "./Editor";
type Props = Lang & { mode: "sell" | "myListings" | "myRequests" };
export type Own =
  Schema["MyFeedListingResponseDto"] | Schema["MyFeedBuyRequestResponseDto"];
type Action = Schema["FeedListingAction"] | Schema["FeedBuyRequestAction"];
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
    request = useBff(),
    root = "/" + lang + "/feed/";
  const result = useQuery({
    queryKey: ["feed", user, "me"],
    queryFn: ({ signal }) => request("/v1/customer/feed/me", "get", { signal }),
  });
  const me = result.data;
  return (
    <div className="grid min-w-0 gap-s24 break-words">
      <FeedNav lang={lang} at={mode} />
      {!me ? (
        result.error ? (
          <Failure lang={lang} error={result.error} retry={result.refetch} />
        ) : (
          <Busy />
        )
      ) : (
        <>
          {me.feedBanned && mode !== "sell" && (
            <p className="flex items-center gap-s8 rounded-control bg-primary-soft p-s12 font-medium text-danger">
              <WarningCircleIcon aria-hidden size={20} className="shrink-0" />
              {t.banned}
            </p>
          )}
          {mode === "sell" ? (
            <Sell
              lang={lang}
              user={user}
              me={me}
              done={() => void result.refetch()}
            />
          ) : mode === "myListings" && !me.isSeller ? (
            <>
              <h1 className="display text-web-3xl">{t.myListings}</h1>
              <EmptyState
                heading="h2"
                icon={<StorefrontIcon size={40} />}
                title={t.sell}
                description={t.needSeller}
                action={
                  <Link className="action-primary" href={root + "sell/"}>
                    {t.applySeller}
                  </Link>
                }
              />
            </>
          ) : (
            <Mine
              lang={lang}
              user={user}
              wanted={mode === "myRequests"}
              me={me}
            />
          )}
        </>
      )}
    </div>
  );
}
function Sell({
  lang,
  user,
  me,
  done,
}: Lang & {
  user: string;
  me: Schema["FeedMeResponseDto"];
  done: () => void;
}) {
  const t = feed[lang],
    status = me.sellerStatus,
    app = me.application;
  const open = status === "none" || status === "rejected";
  const icons = {
    pending: ClockIcon,
    approved: SealCheckIcon,
    banned: WarningCircleIcon,
  };
  const Icon =
    new Map(Object.entries(icons)).get(status) ?? WarningCircleIcon;
  return (
    <>
      <div className={open ? "mx-auto w-full max-w-faq" : ""}>
        <h1 className="display text-web-3xl">{t.sell}</h1>
        {open && <p className="mt-s4 text-ink-2">{t.sellIntro}</p>}
      </div>
      {status === "rejected" && app && (
        <div className="rounded-card border border-danger/30 bg-primary-soft p-s16">
          <p className="font-bold text-danger">{t.rejectedTitle}</p>
          <p className="mt-s4 text-ink-2">
            {[
              app.rejectionReasonCode && label(lang, app.rejectionReasonCode),
              app.rejectionNote,
            ]
              .filter(Boolean)
              .join(". ")}
          </p>
        </div>
      )}
      {open ? (
        <Editor lang={lang} user={user} seller done={done} />
      ) : (
        <EmptyState
          heading="h2"
          icon={<Icon size={40} />}
          title={label(lang, status)}
          description={
            status === "pending"
              ? t.pendingBody
              : status === "approved"
                ? t.approvedBody
                : ""
          }
          action={
            me.isSeller && (
              <Link
                className="action-primary"
                href={"/" + lang + "/feed/my/listings/"}
              >
                {t.myListings}
              </Link>
            )
          }
        />
      )}
    </>
  );
}
const icons: Partial<Record<Action, typeof TrashIcon>> = {
  edit: PencilSimpleIcon,
  renew: ArrowClockwiseIcon,
  delete: TrashIcon,
};
function Mine({
  lang,
  user,
  wanted,
  me,
}: Lang & { user: string; wanted: boolean; me: Schema["FeedMeResponseDto"] }) {
  const t = feed[lang],
    request = useBff(),
    cache = useQueryClient(),
    router = useRouter(),
    chat = useFeature("chat");
  const query = useSearchParams(),
    id = query.get("id") || "",
    root = "/" + lang + "/feed/my/" + (wanted ? "requests/" : "listings/");
  const [status, tab] = useState("");
  const [edit, setEdit] = useState<Own | null | undefined>(
    query.get("new") ? null : undefined,
  );
  const [reply, show] = useState("");
  const [doomed, setDoomed] = useState<Own | null>(null);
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
    mutationFn: async ({ id, key }: { id: string; key: Action }) => {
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
    onSuccess: (_, { key }) => {
      if (key !== "delete") return;
      setDoomed(null);
      // The page of a deleted listing has nothing left to show.
      if (id) router.replace(root);
    },
    onSettled: () => cache.invalidateQueries({ queryKey: ["feed"] }),
  });
  if (edit !== undefined && !me.feedBanned)
    return (
      <>
        <h1 className="display mx-auto w-full max-w-faq text-web-3xl">
          {edit
            ? wanted
              ? t.editRequest
              : t.editListing
            : wanted
              ? t.newRequest
              : t.newListing}
        </h1>
        <Editor
          user={user}
          lang={lang}
          item={edit ?? undefined}
          wanted={wanted}
          done={() => {
            setEdit(undefined);
            tab("");
            if (query.get("new")) router.replace(root, { scroll: false });
            window.scrollTo({ top: 0 });
          }}
        />
      </>
    );
  const add = !me.feedBanned && !id && (
    <Button
      className="action-primary w-full sm:w-auto"
      onClick={() => {
        setEdit(null);
        window.scrollTo({ top: 0 });
      }}
    >
      <span className="inline-flex items-center gap-s8">
        <PlusIcon aria-hidden size={18} weight="bold" />
        {wanted ? t.newRequest : t.newListing}
      </span>
    </Button>
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-s16">
        <h1 className="display text-web-3xl">
          {wanted ? t.myRequests : t.myListings}
        </h1>
        {id ? (
          <Link className="action-link" href={root}>
            {t.all}
          </Link>
        ) : (
          add
        )}
      </div>
      {!id && (
        <div
          role="group"
          aria-label={t.statusFilter}
          className="-my-s4 flex min-w-0 gap-s8 overflow-x-auto py-s4"
          style={{ scrollbarWidth: "none" }}
        >
          {[
            "",
            ...(wanted ? ["open", "closed"] : ["active", "paused"]),
            "expired",
            "removed",
          ].map((k) => {
            const count =
              !wanted && k
                ? me.listingCounts[k as keyof typeof me.listingCounts]
                : 0;
            return (
              <Button
                key={k}
                aria-pressed={status === k}
                className="feed-chip"
                onClick={() => tab(k)}
              >
                {k ? label(lang, k) : t.all}
                {count > 0 && " (" + count + ")"}
              </Button>
            );
          })}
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
      {action.error && !doomed && <Failure lang={lang} error={action.error} />}
      {result.data && !items.length && (
        <EmptyState
          heading="h2"
          icon={<ScalesIcon size={40} />}
          title={t.emptyTitle}
          description=""
        />
      )}
      <div className="grid gap-s16">
        {items.map((x) => (
          <article key={x.id} className="order-card min-w-0">
            {"images" in x && (
              <span className="relative block size-s88 shrink-0 overflow-hidden rounded-image bg-surface-muted md:size-s128">
                <StoreCover lazy src={x.images[0]?.url} />
              </span>
            )}
            <div className="grid min-w-0 flex-1 content-start gap-s8">
              <div className="flex flex-wrap items-start justify-between gap-s8">
                <h2 className="display min-w-0 text-web-xl">
                  {heading(lang, x)}
                </h2>
                <Status lang={lang} value={x.status} />
              </div>
              <p className="text-web-sm text-ink-2">
                {"title" in x &&
                  x.type.name[lang] +
                    " · " +
                    amount(lang, x.quantity, x.unit) +
                    " · "}
                {x.city}
              </p>
              <Price lang={lang} item={x} />
              <p className="text-web-sm text-ink-2">
                {t.expires} {formatRiyadhDate(lang, x.expiresAt)}
              </p>
              {(x.removedReasonCode || x.removedNote) && (
                <p className="text-web-sm font-medium text-danger">
                  {[
                    x.removedReasonCode && label(lang, x.removedReasonCode),
                    x.removedNote,
                  ]
                    .filter(Boolean)
                    .join(". ")}
                </p>
              )}
            </div>
            <div className="order-card-foot">
              <p className="flex flex-wrap items-center gap-x-s16 gap-y-s4 text-web-sm text-ink-2">
                {"viewsCount" in x ? (
                  <>
                    <span className="inline-flex items-center gap-s6">
                      <EyeIcon aria-hidden size={18} />
                      {t.views} ({x.viewsCount})
                    </span>
                    {chat && (
                      <span className="inline-flex items-center gap-s6">
                        <ChatCircleTextIcon aria-hidden size={18} />
                        {t.talks} ({x.conversationsCount})
                      </span>
                    )}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-s6">
                    <ChatCircleTextIcon aria-hidden size={18} />
                    {t.reply} ({x.responsesCount})
                  </span>
                )}
              </p>
              <div className="flex flex-wrap gap-s8">
                {x.allowedActions.map((key) => {
                  const Icon = icons[key];
                  return (
                    <Button
                      className={
                        "feed-chip " + (key === "delete" ? "text-danger" : "")
                      }
                      key={key}
                      disabled={action.isPending}
                      onClick={() => {
                        action.reset();
                        if (key === "edit") {
                          setEdit(x);
                          window.scrollTo({ top: 0 });
                        } else if (key === "delete") setDoomed(x);
                        else action.mutate({ id: x.id, key });
                      }}
                    >
                      <span className="flex items-center gap-s8">
                        {Icon && <Icon aria-hidden size={18} />}
                        {t[key]}
                      </span>
                    </Button>
                  );
                })}
                {chat && wanted && (
                  <Button
                    className="feed-chip"
                    aria-expanded={reply === x.id}
                    onClick={() => show(reply === x.id ? "" : x.id)}
                  >
                    {t.reply}
                  </Button>
                )}
              </div>
            </div>
            {chat && reply === x.id && <Replies lang={lang} id={x.id} />}
          </article>
        ))}
      </div>
      {!id && pages.hasNextPage && (
        <Button
          className="action-outline justify-self-center"
          loading={pages.isFetching}
          onClick={() => void pages.fetchNextPage()}
        >
          {t.more}
        </Button>
      )}
      {doomed && (
        <Dialog
          label={t.deleteTitle}
          close={t.cancel}
          onDismiss={() => setDoomed(null)}
          action={
            <Button
              variant="danger"
              loading={action.isPending}
              onClick={() => action.mutate({ id: doomed.id, key: "delete" })}
            >
              {t.delete}
            </Button>
          }
        >
          <div className="grid gap-s12">
            <p className="font-bold">{heading(lang, doomed)}</p>
            <p className="text-ink-2">{t.confirm}</p>
            {action.error && <Failure lang={lang} error={action.error} />}
          </div>
        </Dialog>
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
    <div className="grid w-full min-w-0 gap-s8">
      {pages.isPending && <p className="shimmer h-s48 rounded-control" />}
      {pages.error && (
        <Failure lang={lang} error={pages.error} retry={pages.refetch} />
      )}
      {pages.data && !pages.items.length && (
        <p className="text-web-sm text-ink-2">{t.noReplies}</p>
      )}
      {!!pages.items.length && (
        <div className="overflow-hidden rounded-control border border-border">
          {pages.items.map((x) => (
            <Link
              className="chat-row"
              key={x.id}
              href={"/" + lang + "/chat/" + x.id + "/"}
            >
              <span aria-hidden className="chat-avatar">
                {(x.counterpart.name || t.customer).trim().charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">
                  {x.counterpart.name || t.customer}
                </span>
                <span className="block truncate text-web-sm text-ink-2">
                  {x.lastMessage?.body || t.chat}
                </span>
              </span>
              {x.unreadCount > 0 && (
                <span className="chat-count">{x.unreadCount}</span>
              )}
            </Link>
          ))}
        </div>
      )}
      {pages.hasNextPage && (
        <Button
          className="action-outline"
          onClick={() => void pages.fetchNextPage()}
        >
          {t.more}
        </Button>
      )}
    </div>
  );
}
