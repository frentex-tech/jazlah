"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import NextLink from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button, EmptyState, IconButton, Link, Skeleton } from "@jazlah/ui";
import {
  CaretLeftIcon,
  CaretRightIcon,
  ChatCircleTextIcon,
  DotsThreeVerticalIcon,
  FlagIcon,
  ImageIcon,
  ProhibitIcon,
  TagIcon,
} from "@jazlah/icons";
import { sar } from "@jazlah/ui/format";
import { BffError, useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import { Guard } from "@/features/customer/session";
import { useBffPages } from "@/features/shared/useBffPages";
import { FeatureGate, useFeature } from "@/features/settings/useFeatures";
import { StoreCover } from "@/features/stores/StorePhoto";
import { amount, Failure, type Lang } from "@/features/feed/shared";
import { useUnread } from "./Badge";
import { useDraft } from "./drafts";
import type { Conversation } from "./helpers";
import { useLive } from "./live";
import { BlockDialog, ReportDialog } from "./Moderation";
import { Tick, When } from "./parts";
import { Thread } from "./Thread";
type Props = Lang & { id?: string };
export function Chat(props: Props) {
  return (
    <FeatureGate lang={props.lang} name="chat">
      <Guard lang={props.lang}>
        {(me) => <Inbox key={me.userId} user={me.userId} {...props} />}
      </Guard>
    </FeatureGate>
  );
}
function subject(lang: Lang["lang"], { context: x }: Conversation) {
  const t = feed[lang];
  return (
    x.title ??
    (x.unit && x.quantity && x.typeName
      ? [t.wanted, amount(lang, x.quantity, x.unit), x.typeName[lang]].join(" ")
      : t.gone)
  );
}
function Avatar({ lang, c }: Lang & { c: Conversation }) {
  const show = useFeature("feed");
  return (
    <span aria-hidden className="chat-avatar">
      {show && c.context.imageUrl ? (
        <StoreCover lazy src={c.context.imageUrl} />
      ) : (
        (c.counterpart.name || chat[lang].user).trim().charAt(0)
      )}
    </span>
  );
}
function Row({
  lang,
  user,
  c,
  current,
}: Lang & { user: string; c: Conversation; current: boolean }) {
  const t = chat[lang],
    show = useFeature("feed"),
    draft = useDraft(user, c.id),
    last = c.lastMessage;
  return (
    <NextLink
      href={"/" + lang + "/chat/" + c.id + "/"}
      prefetch={false}
      aria-current={current ? "page" : undefined}
      className="chat-row"
    >
      <Avatar lang={lang} c={c} />
      <span className="grid min-w-0 flex-1 gap-s4">
        <span className="flex min-w-0 items-baseline justify-between gap-s8">
          <span className="truncate font-bold text-ink">
            {c.counterpart.name || t.user}
          </span>
          <span
            className={
              "shrink-0 text-web-xs " +
              (c.unreadCount ? "font-bold text-primary" : "text-ink-2")
            }
          >
            <When lang={lang} iso={c.lastMessageAt} />
          </span>
        </span>
        {show && (
          <span className="truncate text-web-sm text-ink-2">
            {subject(lang, c)}
          </span>
        )}
        <span className="flex min-w-0 items-center gap-s6 text-web-sm">
          {draft && !current ? (
            <span className="min-w-0 flex-1 truncate text-ink-2">
              <strong className="text-primary">{t.draft}:</strong> {draft}
            </span>
          ) : (
            <>
              {last?.sentByMe && (
                <span className="shrink-0 text-ink-2">
                  <Tick
                    lang={lang}
                    state={
                      c.counterpartReadUpToMessageId === last.id
                        ? "read"
                        : "sent"
                    }
                  />
                </span>
              )}
              {last && !last.body && (
                <ImageIcon
                  aria-hidden
                  size={16}
                  className="shrink-0 text-ink-2"
                />
              )}
              <span
                className={
                  "min-w-0 flex-1 truncate " +
                  (c.unreadCount ? "font-semibold text-ink" : "text-ink-2")
                }
              >
                {last ? last.body || t.photo : t.start}
              </span>
            </>
          )}
          {c.unreadCount > 0 && (
            <span className="chat-count">{c.unreadCount}</span>
          )}
        </span>
      </span>
    </NextLink>
  );
}
function Menu({ lang, c }: Lang & { c: Conversation }) {
  const t = chat[lang],
    box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false),
    [dialog, setDialog] = useState<"block" | "report" | null>(null);
  const blocked = c.readOnlyReason === "blocked_by_me";
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const choose = (next: "block" | "report") => {
    setOpen(false);
    setDialog(next);
  };
  return (
    <div ref={box} className="relative shrink-0">
      <IconButton
        label={t.moreActions}
        aria-expanded={open}
        className="header-icon"
        onClick={() => setOpen(!open)}
      >
        <DotsThreeVerticalIcon aria-hidden size={24} weight="bold" />
      </IconButton>
      {open && (
        <div className="chat-menu">
          <Button
            className="chat-menu-row"
            onClick={() => choose("report")}
          >
            <span className="flex items-center gap-s12">
              <FlagIcon aria-hidden size={20} />
              {t.report}
            </span>
          </Button>
          <Button
            className="chat-menu-row"
            data-danger={blocked ? undefined : true}
            onClick={() => choose("block")}
          >
            <span className="flex items-center gap-s12">
              <ProhibitIcon aria-hidden size={20} />
              {blocked ? t.unblock : t.block}
            </span>
          </Button>
        </div>
      )}
      {dialog === "block" && (
        <BlockDialog
          lang={lang}
          id={c.counterpart.userId}
          unblock={blocked}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog === "report" && (
        <ReportDialog
          lang={lang}
          targetId={c.id}
          targetType="conversation"
          onDismiss={() => setDialog(null)}
        />
      )}
    </div>
  );
}
/** What the conversation is about, beside it on a wide screen. */
function About({ lang, c }: Lang & { c: Conversation }) {
  const t = chat[lang],
    f = feed[lang],
    x = c.context,
    post = postUrl(lang, c);
  return (
    <aside aria-label={t.about} className="chat-about">
      {x.imageUrl && (
        <span className="relative block aspect-landscape overflow-hidden rounded-card bg-surface-muted">
          <StoreCover lazy src={x.imageUrl} />
        </span>
      )}
      <div className="grid gap-s8 break-words">
        <h2 className="display text-web-xl">{subject(lang, c)}</h2>
        {x.priceHalalasPerUnit !== null && x.unit && (
          <p className="text-ink-2">
            <strong className="display text-web-xl text-primary">
              <bdi>{sar(x.priceHalalasPerUnit, lang)}</bdi>
            </strong>{" "}
            / {f[x.unit]}
          </p>
        )}
      </div>
      {x.quantity !== null && x.unit && (
        <dl className="feed-facts">
          {x.typeName && (
            <div>
              <dt>{f.type}</dt>
              <dd>{x.typeName[lang]}</dd>
            </div>
          )}
          <div>
            <dt>{f.quantity}</dt>
            <dd>{amount(lang, x.quantity, x.unit)}</dd>
          </div>
        </dl>
      )}
      {post && (
        <Link className="action-outline" href={post}>
          {x.type === "feed_listing" ? t.viewListing : t.viewRequest}
        </Link>
      )}
    </aside>
  );
}
function postUrl(lang: Lang["lang"], { context: x }: Conversation) {
  if (!x.id || !x.available) return;
  return "/" + lang + "/feed/" + (x.type === "feed_listing" ? "" : "requests/") + x.id + "/";
}
function Heading({ lang, c }: Lang & { c?: Conversation }) {
  const show = useFeature("feed"),
    t = chat[lang],
    f = feed[lang],
    x = c?.context,
    Back = lang === "ar" ? CaretRightIcon : CaretLeftIcon;
  const post = c && postUrl(lang, c);
  return (
    <header className="chat-head">
      <NextLink
        href={"/" + lang + "/chat/"}
        aria-label={t.back}
        className="header-icon lg:hidden"
      >
        <Back aria-hidden size={24} />
      </NextLink>
      {c && x ? (
        <>
          <Avatar lang={lang} c={c} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-bold leading-snug">
              {c.counterpart.name || t.user}
            </h1>
            {show && (
              <p className="truncate text-web-sm text-ink-2">
                {subject(lang, c)}
                {x.priceHalalasPerUnit !== null && x.unit && (
                  <span className="hidden sm:inline">
                    {" · "}
                    {sar(x.priceHalalasPerUnit, lang)} / {f[x.unit]}
                  </span>
                )}
              </p>
            )}
          </div>
          {show && post && (
            <Link
              href={post}
              className="header-icon 2xl:hidden"
              aria-label={
                x.type === "feed_listing" ? t.viewListing : t.viewRequest
              }
            >
              <TagIcon aria-hidden size={22} />
            </Link>
          )}
          <Menu lang={lang} c={c} />
        </>
      ) : (
        <h1 className="font-bold">{t.title}</h1>
      )}
    </header>
  );
}
/** Keeps the phone screen to the part above the keyboard. */
function Pane({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      // Zoomed in: the visitor is looking closer, not typing.
      if (view.scale > 1.01) return;
      box.current?.style.setProperty("--pane-top", view.offsetTop + "px");
      box.current?.style.setProperty("--pane-height", view.height + "px");
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);
  return (
    <div ref={box} className="chat-pane">
      {children}
    </div>
  );
}
function Inbox({ lang, id, user }: Props & { user: string }) {
  const t = chat[lang],
    f = feed[lang],
    request = useBff(),
    root = "/" + lang + "/chat/",
    market = useFeature("feed");
  const list = useBffPages({
    path: "/v1/customer/conversations",
    queryKey: ["chat", user, "list"],
  });
  const current = useQuery({
    queryKey: ["chat", user, "detail", id],
    enabled: !!id,
    queryFn: ({ signal }) =>
      request("/v1/customer/conversations/{id}", "get", { id, signal }),
  });
  useLive(user);
  const unread = useUnread(user).data?.messages;
  const Title = id ? "p" : "h1";
  const gone =
    current.error instanceof BffError && current.error.status === 404;
  return (
    <div className="chat-frame">
      <div className={"chat-list " + (id ? "hidden lg:block" : "")}>
        <div className="chat-list-head">
          <Title className="display flex items-center gap-s8 text-web-2xl">
            {t.title}
            {!!unread && <span className="chat-count">{unread}</span>}
          </Title>
          <Link
            href={root + "blocked/"}
            className="action-link text-web-sm text-ink-2"
          >
            <ProhibitIcon aria-hidden size={18} />
            {t.blocks}
          </Link>
        </div>
        {list.isPending && (
          <div aria-busy="true" className="grid gap-s12 p-s16">
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        )}
        {list.error && (
          <div className="p-s16">
            <Failure lang={lang} error={list.error} retry={list.refetch} />
          </div>
        )}
        {list.data && !list.items.length && (
          <div className="p-s16">
            <EmptyState
              heading="h2"
              icon={<ChatCircleTextIcon size={40} />}
              title={t.empty}
              description={market ? t.emptyBody : ""}
              action={
                market && (
                  <Link className="action-primary" href={"/" + lang + "/feed/"}>
                    {t.market}
                  </Link>
                )
              }
            />
          </div>
        )}
        {list.items.map((c) => (
          <Row
            key={c.id}
            lang={lang}
            user={user}
            c={c}
            current={c.id === id}
          />
        ))}
        {list.hasNextPage && (
          <div className="grid p-s12">
            <Button
              className="action-outline"
              loading={list.isFetching}
              onClick={() => void list.fetchNextPage()}
            >
              {f.more}
            </Button>
          </div>
        )}
      </div>
      {id ? (
        <Pane key={id}>
          <Heading lang={lang} c={gone ? undefined : current.data} />
          {gone ? (
            <EmptyState
              heading="h2"
              icon={<ChatCircleTextIcon size={40} />}
              title={t.missing}
              description=""
              action={
                <Link className="action-outline" href={root}>
                  {t.title}
                </Link>
              }
            />
          ) : current.data ? (
            <Thread lang={lang} user={user} c={current.data} />
          ) : current.error ? (
            <div className="p-s16">
              <Failure
                lang={lang}
                error={current.error}
                retry={current.refetch}
              />
            </div>
          ) : (
            <div aria-busy="true" className="chat-log" />
          )}
        </Pane>
      ) : (
        <div className="hidden place-items-center lg:grid">
          <EmptyState
            heading="h2"
            icon={<ChatCircleTextIcon size={40} />}
            title={t.pickTitle}
            description={t.pickBody}
          />
        </div>
      )}
      {id && market && !gone && current.data && <About lang={lang} c={current.data} />}
    </div>
  );
}
