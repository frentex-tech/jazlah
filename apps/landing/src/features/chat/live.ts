"use client";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Me } from "@/features/customer/session";
// Only the chat screen takes phone presence. Elsewhere the badge can poll.
export function useLive(user: string) {
  const cache = useQueryClient();
  useEffect(() => {
    let active = true,
      running = false,
      again = false,
      connected = false;
    let source: EventSource | undefined, hide: number | undefined;
    const visible = () => active && document.visibilityState === "visible";
    function close() {
      source?.close();
      source = undefined;
      connected = false;
    }
    const refetch = (part: string) =>
      cache.refetchQueries(
        { queryKey: ["chat", user, part], type: "active" },
        { cancelRefetch: false },
      );
    async function sync() {
      if (!visible()) return;
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        do {
          again = false;
          await cache.refetchQueries(
            { queryKey: ["me"], type: "active" },
            { cancelRefetch: false },
          );
          if (!visible() || cache.getQueryData<Me>(["me"])?.userId !== user)
            return;
          for (const part of ["unread", "list", "history", "detail"]) {
            if (!visible()) return;
            // A request already underway may predate this event.
            const busy =
              cache.isFetching({ queryKey: ["chat", user, part] }) > 0;
            await refetch(part);
            if (busy && visible()) await refetch(part);
          }
        } while (again);
      } finally {
        running = false;
      }
    }
    function open() {
      if (!visible() || source || typeof EventSource === "undefined") return;
      const stream = new EventSource("/bff/chat/events/");
      source = stream;
      stream.onopen = () => {
        if (stream === source) {
          connected = true;
          void sync();
        }
      };
      stream.onerror = () => {
        if (stream === source) {
          close();
          void sync();
        }
      };
      for (const name of ["chat.message", "chat.read", "chat.conversation"])
        stream.addEventListener(name, () => void sync());
    }
    function visibility() {
      window.clearTimeout(hide);
      if (visible()) {
        open();
        void sync();
      } else hide = window.setTimeout(close, 30000);
    }
    const poll = window.setInterval(() => {
      if (visible() && !connected) {
        void sync();
        open();
      }
    }, 15000);
    const stop = () => {
      active = false;
      close();
      window.clearTimeout(hide);
      window.clearInterval(poll);
    };
    const unsubscribe = cache.getQueryCache().subscribe((e) => {
      if (e.query.queryKey[0] !== "me") return;
      if (
        e.type === "removed" ||
        (e.type === "updated" &&
          cache.getQueryData<Me>(["me"])?.userId !== user)
      ) {
        stop();
        cache.removeQueries({ queryKey: ["chat", user] });
        if (e.type === "removed") window.location.reload();
      }
    });
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", close);
    window.addEventListener("pageshow", visibility);
    open();
    return () => {
      stop();
      unsubscribe();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", close);
      window.removeEventListener("pageshow", visibility);
    };
  }, [user, cache]);
}
