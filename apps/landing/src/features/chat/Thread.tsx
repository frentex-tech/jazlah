"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, IconButton, Textarea, type FileUploadItem } from "@jazlah/ui";
import { ArrowUpIcon, ImageIcon, XIcon } from "@jazlah/icons";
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
    [busy, setBusy] = useState(false),
    [showPhoto, setShowPhoto] = useState(false);
  const [outbox, setOutbox] = useState<{ body: Send; error?: Error }[]>([]);
  const sending = useRef(false);
  const composing = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const send = useMutation({
    networkMode: "always",
    mutationFn: (body: Send) =>
      request("/v1/customer/conversations/{id}/messages", "post", { id, body }),
    onSuccess: (m) => setOwn((old) => merge(old, [m])),
    onError: (error, body) =>
      setOutbox((rows) =>
        rows.map((row) =>
          row.body.clientMessageId === body.clientMessageId
            ? { body, error }
            : row,
        ),
      ),
    onSettled: () => {
      sending.current = false;
      void cache.invalidateQueries({ queryKey: ["chat", user] });
    },
  });
  // A response may be lost after commit. Only a draft that repeats a failed send is cleared once
  // that send is confirmed; the same words typed while a send is in flight are a new message.
  const matching = outbox.find(
    ({ body }) =>
      body.body === (draft.trim() || null) && body.mediaId === files[0]?.id,
  );
  useEffect(() => {
    if (!outbox.length) return;
    const confirmed = new Set(
      [...own, ...(history.data?.items ?? [])]
        .filter((m) => m.sentByMe)
        .map((m) => m.clientMessageId),
    );
    if (matching?.error && confirmed.has(matching.body.clientMessageId)) {
      setDraft("");
      change([]);
    }
    if (outbox.some((x) => confirmed.has(x.body.clientMessageId)))
      setOutbox((rows) =>
        rows.filter((x) => !confirmed.has(x.body.clientMessageId)),
      );
  }, [own, history.data, outbox, matching]);
  function deliver(body: Send) {
    if (
      composing.current ||
      sending.current ||
      busy ||
      !c.canSend ||
      c.readOnlyReason
    )
      return false;
    sending.current = true;
    bottom.current = true;
    setOutbox((rows) => [
      ...rows.filter(
        (row) => row.body.clientMessageId !== body.clientMessageId,
      ),
      { body },
    ]);
    send.mutate(body);
    return true;
  }
  function submit() {
    if (!draft.trim() && !files.length) return;
    const sent = deliver(
      matching?.body ?? {
        clientMessageId: crypto.randomUUID(),
        type: files.length ? "image" : "text",
        body: draft.trim() || null,
        mediaId: files[0]?.id,
      },
    );
    if (sent) {
      setDraft("");
      change([]);
      setShowPhoto(false);
      if (inputRef.current) {
        inputRef.current.style.height = "auto";
        inputRef.current.focus();
      }
    }
  }
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (anchor.current !== null) {
      el.scrollTop = el.scrollHeight - anchor.current;
      anchor.current = null;
    } else if (bottom.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, own.length, outbox]);
  const seen = useRef<string>(""),
    end = useRef<HTMLDivElement>(null);
  const read = useMutation({
    networkMode: "always",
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
        className="grid min-h-0 flex-1 min-w-0 content-start gap-s12 overflow-y-auto py-s12"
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
        {!all.length && !outbox.length && <p>{t.start}</p>}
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
        {outbox.map(
          ({ body, error }) =>
            !delivered(all, body) && (
              <div
                key={body.clientMessageId}
                className="min-w-0 justify-self-end break-words rounded-card bg-primary-soft p-s12"
              >
                <p dir="auto">{body.body || t.photo}</p>
                {error ? (
                  <>
                    <Failure lang={lang} error={error} />
                    {c.canSend && !c.readOnlyReason && (
                      <Button
                        className="action-outline"
                        disabled={busy || send.isPending}
                        onClick={() => deliver(body)}
                      >
                        {feed[lang].retry}
                      </Button>
                    )}
                  </>
                ) : (
                  t.sending
                )}
              </div>
            ),
        )}
        <div ref={end} className="h-s4" />
      </div>
      {read.error && (
        <Failure
          error={read.error}
          lang={lang}
          retry={() => {
            const el = end.current;
            if (
              last &&
              el &&
              document.hasFocus() &&
              !document.hidden &&
              el.getBoundingClientRect().bottom <= innerHeight &&
              el.getBoundingClientRect().top >= 0
            )
              mark(last.id);
          }}
        />
      )}
      {c.canSend && !c.readOnlyReason ? (
        <div className="grid shrink-0 min-w-0 gap-s8 border-t border-border pt-s8">
          {showPhoto && (
            <div className="rounded-card border border-border bg-surface-muted p-s8">
              <Photos
                lang={lang}
                purpose="chat.image"
                items={files}
                busy={setBusy}
                change={(items) => {
                  change(items);
                }}
              />
            </div>
          )}
          {!showPhoto && files[0] && (
            <div className="flex items-center gap-s8 rounded-control border border-border bg-surface-muted px-s8 py-s4 text-web-sm">
              <span className="truncate">{files[0].name}</span>
              <IconButton
                type="button"
                label={t.removePhoto}
                onClick={() => change([])}
              >
                <XIcon aria-hidden size={16} />
              </IconButton>
            </div>
          )}
          <div className="flex min-w-0 items-end gap-s8">
            <IconButton
              type="button"
              label={t.addPhoto}
              aria-expanded={showPhoto}
              className="header-icon shrink-0 border border-border"
              disabled={busy}
              onClick={() => setShowPhoto((v) => !v)}
            >
              <ImageIcon aria-hidden size={20} />
            </IconButton>
            <div className="chat-composer-field min-w-0 flex-1">
              <Textarea
                ref={inputRef}
                rows={1}
                label={t.write}
                placeholder={t.write}
                value={draft}
                maxLength={2000}
                onChange={(e) => {
                  setDraft(e.target.value);
                  const el = e.currentTarget;
                  el.style.height = "auto";
                  // The borders are outside scrollHeight; without them one line scrolls.
                  el.style.height =
                    el.scrollHeight + el.offsetHeight - el.clientHeight + "px";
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
            </div>
            <IconButton
              type="button"
              label={t.send}
              className="inline-grid size-touch shrink-0 place-items-center rounded-control bg-primary text-white hover:bg-primary-hover active:bg-primary-pressed disabled:opacity-50"
              disabled={
                busy || send.isPending || (!draft.trim() && !files.length)
              }
              onClick={submit}
            >
              <ArrowUpIcon aria-hidden size={20} />
            </IconButton>
          </div>
        </div>
      ) : (
        <p className="shrink-0 border-t border-border pt-s8">{t[reason(c)]}</p>
      )}
    </>
  );
}
