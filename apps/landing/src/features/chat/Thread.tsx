"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Textarea, type FileUploadItem } from "@jazlah/ui";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import {
  formatRiyadhDate,
  formatRiyadhDateTime,
} from "@/features/shared/display";
import { Photos } from "@/features/feed/Photos";
import { Busy, Failure, type Lang } from "@/features/feed/shared";
import {
  delivered,
  merge,
  reason,
  type Conversation,
  type History,
  type Message,
  type Send,
} from "./helpers";
import { Photo } from "./Photo";
type Props = Lang & { user: string; c: Conversation };
export function Thread({ lang, user, c }: Props) {
  const t = chat[lang],
    request = useBff(),
    cache = useQueryClient(),
    id = c.id;
  const key = ["chat", user, "history", id];
  const history = useQuery({
    queryKey: key,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }): Promise<History> => {
      const old = cache.getQueryData<History>(key);
      let after = old?.items.at(-1)?.id;
      const incoming: Message[] = [];
      for (;;) {
        const query = new URLSearchParams({ limit: "50" });
        if (after) query.set("after", after);
        const page = await request(
          "/v1/customer/conversations/{id}/messages",
          "get",
          { id, query, signal },
        );
        const latest = cache.getQueryData<History>(key);
        if (!after)
          return { ...page, items: merge(page.items, latest?.items ?? []) };
        incoming.push(...page.items);
        if (page.items.length < 50)
          return {
            items: merge(latest?.items ?? [], incoming),
            nextCursor: latest?.nextCursor ?? null,
          };
        after = page.items.at(-1)?.id;
      }
    },
  });
  const box = useRef<HTMLDivElement>(null),
    anchor = useRef<number | null>(null),
    bottom = useRef(true);
  const older = useMutation({
    mutationFn: async (cursor: string) =>
      request("/v1/customer/conversations/{id}/messages", "get", {
        id,
        query: new URLSearchParams({ cursor }),
      }),
    onSuccess: (page) => {
      if (!box.current) return;
      anchor.current = box.current.scrollHeight - box.current.scrollTop;
      cache.setQueryData<History>(
        key,
        (old) => old && { ...page, items: merge(page.items, old.items) },
      );
    },
  });
  const messages = history.data?.items ?? [],
    last = messages.at(-1),
    cursor = history.data?.nextCursor;
  const [own, setOwn] = useState<Message[]>([]);
  const all = merge(own, messages);
  // Keep acknowledged sends outside the resync cursor until REST has caught up.
  useEffect(() => {
    if (!own.length) return;
    const known = new Set(history.data?.items.map((m) => m.id));
    if (own.some((m) => known.has(m.id)))
      setOwn((prev) => prev.filter((m) => !known.has(m.id)));
  }, [history.data, own]);
  const [draft, setDraft] = useState(""),
    [files, change] = useState<FileUploadItem[]>([]),
    [busy, setBusy] = useState(false);
  const [pending, queue] = useState<Send>();
  const sending = useRef(false);
  const send = useMutation({
    mutationFn: (body: Send) =>
      request("/v1/customer/conversations/{id}/messages", "post", { id, body }),
    onSuccess: (m) => {
      setOwn((old) => merge(old, [m]));
      queue(undefined);
      setDraft("");
      change([]);
    },
    onSettled: () => {
      sending.current = false;
      void cache.invalidateQueries({ queryKey: ["chat", user] });
    },
  });
  const matched = pending && delivered(all, pending);
  useEffect(() => {
    if (matched) {
      queue(undefined);
      setDraft("");
      change([]);
    }
  }, [matched]);
  function submit() {
    if (
      composing.current ||
      sending.current ||
      busy ||
      (!draft.trim() && !files.length)
    )
      return;
    const body: Send = pending ?? {
      clientMessageId: crypto.randomUUID(),
      type: files.length ? "image" : "text",
      body: draft.trim() || null,
      mediaId: files[0]?.id,
    };
    sending.current = true;
    bottom.current = true;
    queue(body);
    send.mutate(body);
  }
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (anchor.current !== null) {
      el.scrollTop = el.scrollHeight - anchor.current;
      anchor.current = null;
    } else if (bottom.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, own.length, pending]);
  const seen = useRef<string>(""),
    end = useRef<HTMLDivElement>(null);
  const read = useMutation({
    mutationFn: (upToMessageId: string) =>
      request("/v1/customer/conversations/{id}/read", "post", {
        id,
        body: { upToMessageId },
      }),
    onSuccess: () => {
      for (const part of ["detail", "list", "unread"])
        void cache.invalidateQueries({ queryKey: ["chat", user, part] });
    },
    onError: () => {
      seen.current = "";
    },
  });
  const mark = read.mutate;
  useEffect(() => {
    const el = end.current;
    if (!el || !last || !c.unreadCount) return;
    let visible = false;
    function check() {
      if (
        !last ||
        !visible ||
        document.visibilityState !== "visible" ||
        !document.hasFocus() ||
        seen.current === last.id
      )
        return;
      seen.current = last.id;
      mark(last.id);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      check();
    });
    observer.observe(el);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [last, c.unreadCount, mark]);
  const through = all.findIndex((x) => x.id === c.counterpartReadUpToMessageId);
  const composing = useRef(false);
  if (!history.data)
    return history.error ? (
      <Failure lang={lang} error={history.error} retry={history.refetch} />
    ) : (
      <Busy />
    );
  return (
    <>
      <div
        ref={box}
        className="grid h-phone md:h-pick min-w-0 content-start gap-s12 overflow-y-auto border-y border-border py-s12"
        onScroll={(e) => {
          const el = e.currentTarget;
          bottom.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          if (el.scrollTop < 10 && cursor && !older.isPending && !older.isError)
            older.mutate(cursor);
        }}
      >
        {cursor && (
          <Button
            className="action-outline justify-self-center"
            disabled={older.isPending}
            onClick={() => older.mutate(cursor)}
          >
            {t.older}
          </Button>
        )}
        {history.error && (
          <Failure lang={lang} error={history.error} retry={history.refetch} />
        )}
        {older.error && <Failure lang={lang} error={older.error} />}
        {!all.length && !pending && <p>{t.start}</p>}
        {all.map((m, i) => {
          const day = formatRiyadhDate(lang, m.createdAt);
          const tick = m.readAt || i <= through;
          return (
            <div key={m.id} className="grid min-w-0 gap-s8">
              {(!i || formatRiyadhDate(lang, all[i - 1].createdAt) !== day) && (
                <p className="text-center text-web-sm text-ink-2">{day}</p>
              )}
              <div
                className={
                  "min-w-0 max-w-full rounded-card p-s12 md:max-w-profile " +
                  (m.sentByMe
                    ? "justify-self-end bg-primary-soft"
                    : "justify-self-start bg-surface-muted")
                }
              >
                {m.image && <Photo lang={lang} message={m} />}
                <p dir="auto" className="whitespace-pre-wrap break-words">
                  {m.body}
                </p>
                <small>
                  {formatRiyadhDateTime(lang, m.createdAt)}{" "}
                  {m.sentByMe && (
                    <span role="img" aria-label={tick ? t.read : t.sent}>
                      {tick ? "✓✓" : "✓"}
                    </span>
                  )}
                </small>
              </div>
            </div>
          );
        })}
        {pending && !matched && (
          <div className="min-w-0 justify-self-end break-words rounded-card bg-primary-soft p-s12">
            <p>{pending.body || t.photo}</p>
            {send.error ? (
              <>
                <Failure lang={lang} error={send.error} />
                {c.canSend && (
                  <Button className="action-outline" onClick={submit}>
                    {feed[lang].retry}
                  </Button>
                )}
              </>
            ) : (
              t.sending
            )}
          </div>
        )}
        <div ref={end} className="h-s4" />
      </div>
      {read.error && (
        <Failure
          error={read.error}
          lang={lang}
          retry={() => last && mark(last.id)}
        />
      )}
      {c.canSend && !c.readOnlyReason ? (
        <fieldset disabled={send.isPending} className="grid min-w-0 gap-s8">
          <Textarea
            label={t.write}
            value={draft}
            maxLength={2000}
            onChange={(e) => {
              queue(undefined);
              setDraft(e.target.value);
            }}
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={() => {
              composing.current = false;
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !composing.current &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                e.preventDefault();
                if (!e.repeat) submit();
              }
            }}
          />
          <Photos
            lang={lang}
            purpose="chat.image"
            items={files}
            busy={setBusy}
            change={(items) => {
              queue(undefined);
              change(items);
            }}
          />
          <Button
            className="action-primary justify-self-end"
            disabled={
              busy || send.isPending || (!draft.trim() && !files.length)
            }
            onClick={submit}
          >
            {t.send}
          </Button>
        </fieldset>
      ) : (
        <p>{t[reason(c)]}</p>
      )}
    </>
  );
}
