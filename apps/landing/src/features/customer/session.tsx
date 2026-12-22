"use client";
import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { BffError, useBff } from "@/client";
import { UserIcon } from "@jazlah/icons";
import { Button, Link, Skeleton } from "@jazlah/ui";
import type { Locale } from "@/site";
import type { components } from "@jazlah/api-client";
import { customer, type Copy } from "@/content/customer";
import { loginUrl } from "./navigation";
export type Me = components["schemas"]["CustomerMeResponseDto"];
export function message(e: unknown, t: Copy) {
  if (!(e instanceof BffError)) return t.error;
  if (e.status === 429) return t.wait.replace("X", e.retryAfter || "60");
  return (
    new Map(
      Object.entries({
        OTP_INVALID: t.wrong,
        OTP_EXPIRED: t.expired,
        ACCOUNT_DISABLED: t.disabled,
        ACCOUNT_HAS_ACTIVE_ORDERS: t.active,
        ACCOUNT_HAS_STAFF_ACCESS: t.staff,
        ADDRESS_IN_USE: t.locked,
        ADDRESS_LIMIT_REACHED: t.limit,
        VALIDATION_FAILED: t.invalid,
      }),
    ).get(e.code) ?? t.error
  );
}
export function useMe() {
  const request = useBff();
  return useQuery({
    queryKey: ["me"],
    queryFn: async ({ signal }) => {
      try {
        return await request("/v1/customer/me", "get", { signal });
      } catch (e) {
        if (e instanceof BffError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 30000,
  });
}
export function requireLogin(
  lang: Locale,
  next = location.pathname + location.search + location.hash,
) {
  location.replace(loginUrl(lang, next));
}
export function Guard({
  lang,
  children,
}: {
  lang: Locale;
  children: (me: Me) => ReactNode;
}) {
  const me = useMe(),
    t = customer[lang];
  useEffect(() => {
    if (me.data === null) requireLogin(lang);
  }, [lang, me.data]);
  if (me.error)
    return (
      <>
        <p role="alert">{message(me.error, t)}</p>
        <Button onClick={() => me.refetch()}>{t.retry}</Button>
      </>
    );
  return me.data ? children(me.data) : <Skeleton />;
}
export function AccountMenu({ lang }: { lang: Locale }) {
  const { data } = useMe(),
    t = customer[lang],
    href = "/" + lang + "/account/";
  return (
    <div className="relative whitespace-nowrap text-center text-web-sm">
      {data ? (
        <details>
          <summary className="header-nav-link cursor-pointer list-none font-semibold leading-normal">
            <UserIcon aria-hidden size={22} />
            {t.account}
          </summary>
          <div className="absolute start-0 top-touch z-10 grid w-s160 lg:start-auto lg:end-0 gap-s4 rounded-card border border-border bg-surface p-s16 text-start text-ink shadow-pop">
            <Link className="nav-item" href={href}>{t.account}</Link>
            <Link className="nav-item" href={href + "addresses/"}>{t.addresses}</Link>
          </div>
        </details>
      ) : (
        <Link
          className="header-nav-link border border-border-strong font-semibold"
          href={loginUrl(lang, "/" + lang + "/")}
          onClick={(e) => {
            e.preventDefault();
            requireLogin(lang);
          }}
        >
          <UserIcon aria-hidden size={22} />
          {t.login}
        </Link>
      )}
    </div>
  );
}
