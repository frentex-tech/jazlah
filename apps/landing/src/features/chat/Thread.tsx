"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, FileInput, IconButton, Skeleton, Spinner, Textarea } from "@jazlah/ui";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ImageIcon,
  WarningCircleIcon,
  XIcon,
} from "@jazlah/icons";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import { riyadhDaysAgo } from "@/features/shared/display";
import { errorText, Failure, type Lang } from "@/features/feed/shared";
import { UPLOAD_LIMITS, useUpload } from "@/features/uploads/useUpload";
import { readDraft, readUnsent, writeDraft, writeUnsent } from "./drafts";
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
import { Clock, dayName, Tick } from "./parts";
type Props = Lang & { user: string; c: Conversation };
type Picked = { id?: string; name: string; url: string };
const limits = UPLOAD_LIMITS["chat.image"];
/** A phone's Enter key starts a new line; there the button sends. */
const touch = () => window.matchMedia("(pointer: coarse)").matches;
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
  const [draft, showDraft] = useState(() => readDraft(user, id)),
    [picked, pick] = useState<Picked | null>(null),
    [badFile, setBadFile] = useState(false),
    [previews, setPreviews] = useState<Record<string, string>>({});
  const upload = useUpload("chat.image"),
    busy = upload.uploading,
    chooser = useRef<HTMLInputElement>(null);
  function setDraft(text: string) {
    showDraft(text);
    writeDraft(user, id, text);
  }
  // A message that never got through is still here, with its retry, after leaving the page.
  const [outbox, setOutbox] = useState<{ body: Send; error?: Error }[]>(() =>
    readUnsent(user, id).map((body) => ({ body, error: new Error("unsent") })),
  );
  useEffect(() => {
    writeUnsent(
      user,
      id,
      outbox.map((x) => x.body),
    );
  }, [outbox, user, id]);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const all = urls.current;
    return () => all.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  async function attach(file?: File) {
    if (!file || busy) return;
    setBadFile(false);
    if (!limits.types.includes(file.type) || file.size > limits.maxBytes) {
      setBadFile(true);
      return;
    }
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    pick({ name: file.name, url });
    inputRef.current?.focus();
    try {
      const mediaId = await upload.upload(file);
      setPreviews((old) => ({ ...old, [mediaId]: url }));
      pick((now) => (now?.url === url ? { ...now, id: mediaId } : now));
    } catch {
      pick((now) => (now?.url === url ? null : now));
    }
  }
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
      body.body === (draft.trim() || null) && body.mediaId === picked?.id,
  );
  useEffect(() => {
    if (!outbox.length) return;
    const confirmed = new Set(
      [...own, ...(history.data?.items ?? [])]
        .filter((m) => m.sentByMe)
        .map((m) => m.clientMessageId),
    );
    if (matching?.error && confirmed.has(matching.body.clientMessageId)) {
      showDraft("");
      writeDraft(user, id, "");
      pick(null);
    }
    if (outbox.some((x) => confirmed.has(x.body.clientMessageId)))
      setOutbox((rows) =>
        rows.filter((x) => !confirmed.has(x.body.clientMessageId)),
      );
  }, [own, history.data, outbox, matching, user, id]);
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
    if (!draft.trim() && !picked?.id) return;
    const sent = deliver(
      matching?.body ?? {
        clientMessageId: crypto.randomUUID(),
        type: picked?.id ? "image" : "text",
        body: draft.trim() || null,
        mediaId: picked?.id,
      },
    );
    if (sent) {
      setDraft("");
      pick(null);
      inputRef.current?.focus();
    }
  }
  // Where the unread messages start, fixed when the conversation opens.
  const [unread, setUnread] = useState<string | null>();
  if (unread === undefined && history.data && !history.isFetching) {
    const theirs = messages.filter((m) => !m.sentByMe);
    setUnread(
      c.unreadCount
        ? (theirs.at(-c.unreadCount) ?? theirs[0])?.id ?? null
        : null,
    );
  }
  const divider = useRef<HTMLParagraphElement>(null),
    placed = useRef(false);
  const [away, setAway] = useState(false),
    [seenUpTo, setSeenUpTo] = useState<string>();
  const newest = all.at(-1)?.id;
  // Messages that arrived while reading above count on the jump button.
  const fresh = away
    ? all
        .slice(all.findIndex((m) => m.id === seenUpTo) + 1)
        .filter((m) => !m.sentByMe).length
    : 0;
  useEffect(() => {
    if (!away) setSeenUpTo(newest);
  }, [away, newest]);
  function follow() {
    const el = box.current;
    if (!el) return;
    bottom.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    setAway(!bottom.current);
  }
  function toLatest() {
    const el = box.current;
    if (!el) return;
    bottom.current = true;
    setAway(false);
    el.scrollTop = el.scrollHeight;
  }
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (anchor.current !== null) {
      el.scrollTop = el.scrollHeight - anchor.current;
      anchor.current = null;
    } else if (unread && !placed.current && divider.current) {
      placed.current = true;
      el.scrollTop += divider.current.getBoundingClientRect().top -
        el.getBoundingClientRect().top - 56;
      bottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      setAway(!bottom.current);
    } else if (bottom.current) {
      el.scrollTop = el.scrollHeight;
      setAway(false);
    }
  }, [messages.length, own.length, outbox, unread]);
  // The keyboard, a photo or a taller box must not push the latest message out of view.
  const ready = !!history.data;
  useEffect(() => {
    const el = box.current;
    if (!ready || !el) return;
    const watch = new ResizeObserver(() => {
      if (bottom.current) el.scrollTop = el.scrollHeight;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [ready]);
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    // The borders are outside scrollHeight; without them one line scrolls.
    el.style.height = el.scrollHeight + el.offsetHeight - el.clientHeight + "px";
  }, [draft, ready]);
  const writable = c.canSend && !c.readOnlyReason;
  useEffect(() => {
    if (ready && writable && !touch())
      inputRef.current?.focus({ preventScroll: true });
  }, [ready, writable]);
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
    return (
      <div className="chat-log">
        {history.error ? (
          <Failure lang={lang} error={history.error} retry={history.refetch} />
        ) : (
          <div aria-busy="true" className="grid gap-s12">
            {["w-1/2", "ms-auto w-2/3", "w-1/3"].map((w) => (
              <div key={w} className={w}>
                <Skeleton />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  const days: Message[][] = [];
  for (const m of all) {
    const day = days.at(-1);
    if (day && riyadhDay(day[0]) === riyadhDay(m)) day.push(m);
    else days.push([m]);
  }
  const waiting = outbox.filter(({ body }) => !delivered(all, body));
  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={box}
          role="log"
          aria-label={t.title}
          tabIndex={0}
          className="chat-log"
          onScroll={(e) => {
            follow();
            if (
              e.currentTarget.scrollTop < 10 &&
              cursor &&
              !older.isPending &&
              !older.isError
            )
              older.mutate(cursor);
          }}
        >
          {cursor && (
            <Button
              className="chat-chip mx-auto mb-s8 block"
              loading={older.isPending}
              onClick={() => older.mutate(cursor)}
            >
              {t.older}
            </Button>
          )}
          {history.error && (
            <Failure
              lang={lang}
              error={history.error}
              retry={history.refetch}
            />
          )}
          {older.error && <Failure lang={lang} error={older.error} />}
          {!all.length && !waiting.length && (
            <p className="chat-chip mx-auto w-fit">{t.start}</p>
          )}
          {days.map((day) => (
            <section key={day[0].id} className="grid min-w-0">
              <p className="chat-chip chat-day">
                {dayName(lang, day[0].createdAt)}
              </p>
              {day.map((m, i) => (
                <div key={m.id} className="grid min-w-0">
                  {m.id === unread && (
                    <p ref={divider} className="chat-unread">
                      {t.unreadMark}
                    </p>
                  )}
                  <div
                    className="bubble"
                    data-mine={m.sentByMe}
                    data-first={!i || day[i - 1].sentByMe !== m.sentByMe}
                  >
                    {m.type === "image" && <Photo lang={lang} message={m} />}
                    {m.body && (
                      <p dir="auto" className="bubble-text">
                        {m.body}
                      </p>
                    )}
                    <span className="bubble-meta">
                      <Clock lang={lang} iso={m.createdAt} />
                      {m.sentByMe && (
                        <Tick
                          lang={lang}
                          state={
                            m.readAt || all.indexOf(m) <= through
                              ? "read"
                              : "sent"
                          }
                        />
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </section>
          ))}
          {waiting.map(({ body, error }) => (
            <div key={body.clientMessageId} className="grid min-w-0">
              <div
                className="bubble"
                data-mine
                data-first
                data-failed={!!error}
              >
                {body.mediaId &&
                  (previews[body.mediaId] ? (
                    <img
                      alt={t.photo}
                      src={previews[body.mediaId]}
                      className="bubble-photo"
                    />
                  ) : (
                    <ImageIcon aria-label={t.photo} size={24} />
                  ))}
                {body.body && (
                  <p dir="auto" className="bubble-text">
                    {body.body}
                  </p>
                )}
                {!error && (
                  <span className="bubble-meta">
                    <Tick lang={lang} state="sending" />
                  </span>
                )}
              </div>
              {error && (
                <div
                  role="alert"
                  className="mt-s4 flex flex-wrap items-center justify-end gap-x-s8 text-web-sm text-danger rtl:justify-start"
                >
                  <WarningCircleIcon aria-hidden size={18} />
                  <span>
                    {t.failed}
                    {error.message !== "unsent" &&
                      ". " + errorText(lang, error)}
                  </span>
                  {writable && (
                    <Button
                      className="min-h-touch font-bold underline"
                      disabled={busy || send.isPending}
                      onClick={() => deliver(body)}
                    >
                      {feed[lang].retry}
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={end} className="h-hair" />
        </div>
        {away && (
          <Button
            className="chat-jump"
            aria-label={
              t.latest + (fresh ? " (" + fresh + " " + t.newMessages + ")" : "")
            }
            onClick={toLatest}
          >
            <ArrowDownIcon aria-hidden size={20} weight="bold" />
            <span aria-hidden className="header-count">
              {fresh || ""}
            </span>
          </Button>
        )}
      </div>
      {read.error && (
        <Failure
          lang={lang}
          error={read.error}
          retry={() => {
            if (last && !away) mark(last.id);
          }}
        />
      )}
      {writable ? (
        <div className="chat-composer">
          {picked && (
            <div className="flex min-w-0 items-center gap-s16">
              <span className="chat-picked">
                <img alt="" src={picked.url} className="size-full object-cover" />
                {busy && (
                  <span className="absolute inset-0 grid place-items-center bg-primary-night/60 text-white">
                    <Spinner />
                  </span>
                )}
                <IconButton
                  label={t.removePhoto}
                  className="chat-unpick"
                  onClick={() => {
                    upload.cancel();
                    pick(null);
                  }}
                >
                  <XIcon aria-hidden size={18} weight="bold" />
                </IconButton>
              </span>
              <span role="status" className="min-w-0 text-web-sm text-ink-2">
                {busy ? t.uploading + " " + upload.progress + "%" : t.photoReady}
              </span>
            </div>
          )}
          {(badFile || (!!upload.error && !picked)) && (
            <p role="alert" className="text-web-sm font-medium text-danger">
              {badFile
                ? feed[lang].badFile
                : errorText(lang, upload.error)}
            </p>
          )}
          <div className="flex min-w-0 items-end gap-s8">
            <FileInput
              ref={chooser}
              accept={limits.types.join(",")}
              onChange={(e) => {
                void attach(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <IconButton
              label={t.addPhoto}
              className="header-icon"
              disabled={busy}
              onClick={() => chooser.current?.click()}
            >
              <ImageIcon aria-hidden size={24} />
            </IconButton>
            <Textarea
              ref={inputRef}
              rows={1}
              label={t.write}
              labelHidden
              hiddenReason="The placeholder says it on screen."
              placeholder={t.write}
              value={draft}
              maxLength={2000}
              // Empty, "auto" reads as left to right and moves the Arabic hint to the wrong side.
              dir={draft ? "auto" : undefined}
              onChange={(e) => setDraft(e.target.value)}
              onPaste={(e) => {
                const file = e.clipboardData.files[0];
                if (!file) return;
                e.preventDefault();
                void attach(file);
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
                  e.keyCode !== 229 &&
                  !touch()
                ) {
                  e.preventDefault();
                  if (!e.repeat) submit();
                }
              }}
            />
            <IconButton
              label={t.send}
              className="chat-send"
              disabled={
                busy || send.isPending || (!draft.trim() && !picked?.id)
              }
              // Keeps the keyboard open on a phone.
              onPointerDown={(e) => e.preventDefault()}
              onClick={submit}
            >
              <ArrowUpIcon aria-hidden size={20} weight="bold" />
            </IconButton>
          </div>
        </div>
      ) : (
        <p className="chat-composer text-center text-web-sm text-ink-2">
          {t[reason(c)]}
        </p>
      )}
    </>
  );
}
const riyadhDay = (m: Message) => riyadhDaysAgo(m.createdAt, 0);
