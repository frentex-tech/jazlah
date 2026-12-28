"use client";
import { useQuery } from "@tanstack/react-query";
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
export function Badge({ lang }: { lang: Locale }) {
  const on = useFeature("chat"),
    me = useMe();
  const user = on && me.data ? me.data.userId : "";
  const unread = useUnread(user);
  if (!user) return null;
  return (
    <Link className="header-icon" href={"/" + lang + "/chat/"}>
      <ChatCircleTextIcon aria-hidden size={22} />
      <span className="sr-only">{chat[lang].title}</span>
      <span className="header-count">{unread.data?.messages || ""}</span>
    </Link>
  );
}
