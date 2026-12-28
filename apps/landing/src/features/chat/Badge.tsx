"use client";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@jazlah/ui";
import { ChatCircleTextIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { useMe } from "@/features/customer/session";
import { useFeature } from "@/features/settings/useFeatures";
import type { Locale } from "@/site";
export function useUnread(user: string) {
  const request = useBff();
  return useQuery({
    queryKey: ["chat", user, "unread"],
    queryFn: ({ signal }) =>
      request("/v1/customer/chat/unread", "get", { signal }),
    enabled: !!user,
    refetchInterval: 30000,
    staleTime: 10000,
  });
}
export function ChatBadgeLink({ lang }: { lang: Locale }) {
  const on = useFeature("chat"),
    me = useMe();
  const user = on && me.data ? me.data.userId : "";
  const unread = useUnread(user);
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
