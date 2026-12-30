"use client";
import { useRef, useState } from "react";
import { useUnread } from "./Badge";
import { useLive } from "./live";
import { useQuery } from "@tanstack/react-query";
import { Link, Button } from "@jazlah/ui";
import { CaretLeftIcon, CaretRightIcon, DotsThreeVerticalIcon } from "@jazlah/icons";
import { sar } from "@jazlah/ui/format";
import { BffError, useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import { Guard } from "@/features/customer/session";
import { useBffPages } from "@/features/shared/useBffPages";
import { formatRiyadhDateTime } from "@/features/shared/display";
import { FeatureGate, useFeature } from "@/features/settings/useFeatures";
import { StoreCover } from "@/features/stores/StorePhoto";
import { amount, Busy, Failure, type Lang } from "@/features/feed/shared";
import type { Conversation } from "./helpers";
import { Block, Report } from "./Moderation";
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

function Preview({ lang, c }: Lang & { c: Conversation }) {
  const show = useFeature("feed"),
    x = c.context,
    t = feed[lang];
  return (
    <div className="flex min-w-0 gap-s12 break-words">
      {show && x.imageUrl && (
        <div className="relative size-s64 shrink-0 overflow-hidden rounded-control">
          <StoreCover lazy src={x.imageUrl} />
        </div>
      )}
      <div className="min-w-0">
        <strong>{c.counterpart.name || chat[lang].user}</strong>
        {show && (
          <>
            <p>
              {x.title ??
                (x.unit && x.quantity && x.typeName
                  ? [
                      t.wanted,
                      amount(lang, x.quantity, x.unit),
                      x.typeName[lang],
                    ].join(" ")
                  : t.gone)}
            </p>
            {x.priceHalalasPerUnit !== null && x.unit && (
              <p className="text-primary">
                {sar(x.priceHalalasPerUnit, lang)} / {t[x.unit]}{" "}
                {x.unitWeightKg && x.unitWeightKg + " " + t.kg}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
function contextTitle(lang: Lang["lang"], c: Conversation) {
  const x = c.context,
    t = feed[lang];
  return (
    x.title ??
    (x.unit && x.quantity && x.typeName
      ? [t.wanted, amount(lang, x.quantity, x.unit), x.typeName[lang]].join(" ")
      : t.gone)
  );
}
function CompactHeader({
  lang,
  c,
  onReport,
}: Lang & { c: Conversation; onReport: () => void }) {
  const show = useFeature("feed"),
    t = chat[lang],
    menu = useRef<HTMLDetailsElement>(null),
    BackIcon = lang === "ar" ? CaretRightIcon : CaretLeftIcon;
  return (
    <div className="flex shrink-0 items-center gap-s8 border-b border-border pb-s8">
      <Link
        href={"/" + lang + "/chat/"}
        aria-label={t.back}
        className="header-icon"
      >
        <BackIcon aria-hidden size={20} />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-bold text-web-base">
          {c.counterpart.name || t.user}
        </h1>
        {show && (
          <p className="truncate text-web-xs text-ink-2">
            {contextTitle(lang, c)}
          </p>
        )}
      </div>
      <details ref={menu} className="help-menu relative shrink-0">
        <summary
          aria-label={t.moreActions}
          className="header-icon cursor-pointer list-none"
        >
          <DotsThreeVerticalIcon aria-hidden size={24} weight="bold" />
        </summary>
        <div className="help-panel gap-s8">
          <Block
            lang={lang}
            id={c.counterpart.userId}
            unblock={c.readOnlyReason === "blocked_by_me"}
          />
          <Button
            type="button"
            className="action-outline"
            onClick={() => {
              menu.current?.removeAttribute("open");
              onReport();
            }}
          >
            {t.report}
          </Button>
        </div>
      </details>
    </div>
  );
}
function Inbox({ lang, id, user }: Props & { user: string }) {
  const t = chat[lang],
    f = feed[lang],
    request = useBff(),
    root = "/" + lang + "/chat/",
    market = useFeature("feed");
  const [reporting, setReporting] = useState(false);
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
  const unread = useUnread(user);
  return (
    <div className="grid min-w-0 gap-s16">
      {!id && (
        <>
          <h1 className="display text-web-3xl">
            <Link href={root}>{t.title}</Link>{" "}
            {unread.data && "(" + unread.data.messages + ")"}
          </h1>
          <Link className="nav-item" href={root + "blocked/"}>
            {t.blocks}
          </Link>
        </>
      )}
      <div
        className={
          id ? "grid min-w-0 items-start gap-s20 lg:grid-cols-3" : "grid"
        }
      >
        <div className={id ? "hidden min-w-0 lg:block" : "min-w-0"}>
          {list.isPending && <Busy />}
          {list.error && (
            <Failure lang={lang} error={list.error} retry={list.refetch} />
          )}
          {list.data && !list.items.length && (
            <>
              <p>{t.empty}</p>
              {market && (
                <Link className="action-outline" href={"/" + lang + "/feed/"}>
                  {f.title}
                </Link>
              )}
            </>
          )}
          {list.items.map((c) => (
            <Link
              key={c.id}
              href={root + c.id + "/"}
              aria-current={c.id === id ? "page" : undefined}
              className={
                "grid min-w-0 gap-s8 border-b border-border p-s16 hover:bg-surface-muted " +
                (c.id === id ? "bg-primary-soft" : "")
              }
            >
              <Preview lang={lang} c={c} />
              <p className="truncate">{c.lastMessage?.body || t.photo}</p>
              <p className="text-web-sm text-ink-2">
                {formatRiyadhDateTime(lang, c.lastMessageAt)}{" "}
                {c.unreadCount > 0 && (
                  <strong className="text-primary">({c.unreadCount})</strong>
                )}
              </p>
            </Link>
          ))}
          {list.hasNextPage && (
            <Button
              className="action-outline"
              disabled={list.isFetching}
              onClick={() => void list.fetchNextPage()}
            >
              {f.more}
            </Button>
          )}
        </div>
        {id && (
          <div className="chat-pane min-w-0 gap-s8 lg:col-span-2">
            {current.data ? (
              <>
                <CompactHeader
                  lang={lang}
                  c={current.data}
                  onReport={() => setReporting(true)}
                />
                {reporting && (
                  <div className="shrink-0 border-b border-border pb-s12">
                    <Report
                      key={id}
                      lang={lang}
                      targetId={id}
                      targetType="conversation"
                      defaultOpen
                      onClose={() => setReporting(false)}
                    />
                  </div>
                )}
                <Thread key={id} lang={lang} user={user} c={current.data} />
              </>
            ) : current.error instanceof BffError &&
              current.error.status === 404 ? (
              <p>{t.missing}</p>
            ) : current.error ? (
              <Failure
                lang={lang}
                error={current.error}
                retry={current.refetch}
              />
            ) : (
              <Busy />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
