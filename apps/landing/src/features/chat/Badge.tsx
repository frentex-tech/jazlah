"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@jazlah/ui";
import { ChatCircleTextIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { toast } from "@/components/toast";
import { useMe } from "@/features/customer/session";
import { useFeature } from "@/features/settings/useFeatures";
import type { Locale } from "@/site";
import { forgetDrafts } from "./drafts";
export function useUnread(user: string) {
  const request = useBff();
  return useQuery({
    queryKey: ["chat", user, "unread"],
    queryFn: ({ signal }) =>
      request("/v1/customer/chat/unread", "get", { signal }),
    enabled: !!user,
    refetchInterval: 30000,
    // The count in the tab's title tells someone who is in another tab.
    refetchIntervalInBackground: true,
    staleTime: 10000,
  });
}
/** Tells of a message that arrives while another page or conversation is open. */
function useArrivals(lang: Locale, user: string, count?: number) {
  const request = useBff(),
    path = usePathname() ?? "";
  const here = useRef(path),
    before = useRef<number>(undefined);
  useEffect(() => {
    here.current = path;
  }, [path]);
  useEffect(() => {
    if (!user || count === undefined) return;
    const was = before.current;
    before.current = count;
    if (was === undefined || count <= was) return;
    // The list itself already shows it.
    if (/\/chat\/?$/.test(here.current)) return;
    void request("/v1/customer/conversations", "get", {
      query: new URLSearchParams({ limit: "5" }),
    }).then(
      ({ items }) => {
        const c = items.find(
          (x) => x.unreadCount > 0 && !here.current.includes(x.id),
        );
        const t = chat[lang];
        if (c && c.lastMessage && !c.lastMessage.sentByMe)
          toast({
            text: t.newFrom + " " + (c.counterpart.name || t.user),
            link: { label: t.open, href: "/" + lang + "/chat/" + c.id + "/" },
          });
      },
      () => {
        /* The count on the icon still tells. */
      },
    );
  }, [count, lang, request, user]);
  useEffect(() => {
    const plain = document.title.replace(/^\(\d+\) /, "");
    document.title = count ? "(" + count + ") " + plain : plain;
  }, [count, path]);
}
export function ChatBadgeLink({ lang }: { lang: Locale }) {
  const on = useFeature("chat"),
    me = useMe();
  const user = on && me.data ? me.data.userId : "";
  const unread = useUnread(user);
  useArrivals(lang, user, unread.data?.messages);
  const signedOut = me.data === null;
  useEffect(() => {
    if (user) forgetDrafts(user);
    else if (signedOut) forgetDrafts();
  }, [user, signedOut]);
  const cache = useQueryClient();
  useEffect(() => {
    if (!on || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("jazla-session-change");
    channel.onmessage = () => {
      void cache.refetchQueries({ queryKey: ["me"], type: "active" });
    };
    // A sign-in replaces the session, including in tabs with fresh cached identity.
    if (user) channel.postMessage("check");
    const unsubscribe = cache.getQueryCache().subscribe((e) => {
      if (e.type === "removed" && e.query.queryKey[0] === "me" && user)
        channel.postMessage("check");
    });
    return () => {
      unsubscribe();
      channel.close();
    };
  }, [user, on, cache]);
  if (!user) return null;
  return (
    <Link className="header-icon" href={"/" + lang + "/chat/"}>
      <ChatCircleTextIcon aria-hidden size={22} />
      <span className="sr-only">{chat[lang].title}</span>
      <span className="header-count">{unread.data?.messages || ""}</span>
    </Link>
  );
}
