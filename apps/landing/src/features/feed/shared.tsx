"use client";
import { useEffect, useRef } from "react";
import type { components } from "@jazlah/api-client";
import { Badge, Button, Link, Skeleton, type BadgeTone } from "@jazlah/ui";
import { MapPinIcon, TruckIcon, WarningCircleIcon } from "@jazlah/icons";
import { sar } from "@jazlah/ui/format";
import { BffError } from "@/client";
import { feed } from "@/content/feed";
import type { Locale } from "@/site";
import { loadErrorText } from "@/features/shared/display";
import { useQuery } from "@tanstack/react-query";
export type Schema = components["schemas"];
export type Post =
  Schema["FeedListingResponseDto"] | Schema["FeedBuyRequestResponseDto"];
export type Lang = { lang: Locale };
export async function catalog<T>(
  path: string,
  signal: AbortSignal,
  query = new URLSearchParams(),
): Promise<T> {
  const response = await fetch(
    "/bff/catalog/feed/" + path + "/" + (query.size ? "?" + query : ""),
    { signal, cache: "no-store" },
  );
  const data = await response.json();
  if (!response.ok)
    throw new BffError(
      data.code,
      response.status,
      response.headers.get("Retry-After"),
      [],
      data.details,
    );
  return data;
}
export function useTypes() {
  return useQuery({
    queryKey: ["public", "feed", "types"],
    queryFn: ({ signal }) =>
      catalog<Schema["FeedTypesResponseDto"]>("types", signal),
  });
}
export function Busy() {
  return (
    <div
      aria-busy="true"
      className="grid gap-s16 md:grid-cols-2 lg:grid-cols-3"
    >
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="overflow-hidden rounded-card border border-border"
        >
          <div className="shimmer aspect-cover bg-surface-muted" />
          <div className="grid gap-s8 p-s16">
            <Skeleton />
            <Skeleton />
          </div>
        </div>
      ))}
    </div>
  );
}
type Place = "listings" | "requests" | "myListings" | "myRequests" | "sell";
/** The same way around on every page of the marketplace. */
export function FeedNav({ lang, at }: Lang & { at: Place }) {
  const t = feed[lang],
    root = "/" + lang + "/feed/",
    box = useRef<HTMLElement>(null);
  // On a phone the current page may be past the edge.
  useEffect(() => {
    const nav = box.current,
      tab = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && tab)
      nav.scrollLeft +=
        tab.getBoundingClientRect().left +
        tab.offsetWidth / 2 -
        nav.getBoundingClientRect().left -
        nav.offsetWidth / 2;
  }, [at]);
  const pages: [Place, string][] = [
    ["listings", ""],
    ["requests", "requests/"],
    ["myListings", "my/listings/"],
    ["myRequests", "my/requests/"],
    ["sell", "sell/"],
  ];
  return (
    <nav ref={box} aria-label={t.pages} className="feed-nav">
      {pages.map(([key, path]) => (
        <Link
          key={key}
          href={root + path}
          aria-current={key === at ? "page" : undefined}
          className="feed-tab"
        >
          {t[key]}
        </Link>
      ))}
    </nav>
  );
}
const tones: Record<string, BadgeTone> = {
  active: "success",
  open: "success",
  approved: "success",
  paused: "warning",
  pending: "warning",
  removed: "danger",
  rejected: "danger",
  banned: "danger",
};
export function Status({ lang, value }: Lang & { value: string }) {
  return <Badge tone={tones[value] ?? "neutral"}>{label(lang, value)}</Badge>;
}
export function errorText(lang: Locale, error: unknown) {
  const t = feed[lang];
  return loadErrorText(
    {
      description:
        error instanceof BffError && error.code === "VALIDATION_FAILED"
          ? t.invalid
          : error instanceof BffError
            ? (new Map(Object.entries(t)).get(error.code) ?? t.error)
            : t.error,
      rateLimited: (s) => t.wait.replace("X", s),
    },
    error,
  );
}
export function Failure({
  lang,
  error,
  retry,
}: Lang & { error: unknown; retry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-s12 rounded-control border border-danger/30 bg-primary-soft p-s12 text-web-sm font-medium text-danger"
    >
      <WarningCircleIcon aria-hidden size={20} className="shrink-0" />
      <span className="min-w-0 flex-1">{errorText(lang, error)}</span>
      {retry && (
        <Button className="action-outline" onClick={retry}>
          {feed[lang].retry}
        </Button>
      )}
    </div>
  );
}
export function label(lang: Locale, key: string) {
  return new Map(Object.entries(feed[lang])).get(key) ?? feed[lang].gone;
}
export function amount(lang: Locale, n: number, unit: Post["unit"]) {
  const word = feed[lang][unit];
  if (lang === "en")
    return n + " " + word + (n === 1 || unit === "kg" ? "" : "s");
  const index = ["kg", "bag", "ton", "bale"].indexOf(unit);
  const forms = [
    feed[lang].dual.split(",")[index],
    feed[lang].plural.split(",")[index],
  ];
  if (unit !== "kg" && n <= 2) return n === 1 ? word : forms[0];
  return n + " " + (n % 100 >= 3 && n % 100 <= 10 ? forms[1] : word);
}
export function ago(lang: Locale, iso: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(iso)) / 60000),
  );
  return new Intl.RelativeTimeFormat(lang + "-u-nu-latn", {
    numeric: "auto",
  }).format(
    -Math.floor(minutes / (minutes >= 1440 ? 1440 : minutes >= 60 ? 60 : 1)),
    minutes >= 1440 ? "day" : minutes >= 60 ? "hour" : "minute",
  );
}
export function heading(lang: Locale, x: Post) {
  return "title" in x
    ? x.title
    : [feed[lang].wanted, amount(lang, x.quantity, x.unit), x.type.name[lang]].join(
        " ",
      );
}
/** The price of one unit: "38.00 SAR / bale (20 kg)". */
export function Price({ lang, item: x }: Lang & { item: Post }) {
  const t = feed[lang],
    price = "title" in x ? x.priceHalalasPerUnit : x.budgetHalalasPerUnit;
  if (price === null) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-s6 text-ink-2">
      {!("title" in x) && <span className="text-web-sm">{t.budget}</span>}
      <strong className="display text-web-xl text-primary">
        <bdi>{sar(price, lang)}</bdi>
      </strong>
      <span className="text-web-sm">
        / {t[x.unit]}
        {!!x.unitWeightKg && " (" + x.unitWeightKg + " " + t.kg + ")"}
      </span>
    </p>
  );
}
export function Where({ lang, item: x }: Lang & { item: Post }) {
  return (
    <p className="flex min-w-0 items-center gap-s6 text-web-sm text-ink-2">
      <MapPinIcon aria-hidden size={16} className="shrink-0" />
      <span className="min-w-0 break-words">
        {x.city}
        {x.distanceKm !== null && " · " + x.distanceKm + " " + feed[lang].km}
        {" · " + ago(lang, x.createdAt)}
      </span>
    </p>
  );
}
/** What a card says about a post, in a list or on the owner's page. */
export function Summary({ lang, item: x }: Lang & { item: Post }) {
  const t = feed[lang];
  return (
    <div className="grid min-w-0 content-start gap-s8 break-words">
      <h2 className="display text-web-xl text-ink">{heading(lang, x)}</h2>
      {"title" in x ? (
        <p className="text-web-sm text-ink-2">
          {x.type.name[lang]} · {amount(lang, x.quantity, x.unit)}
        </p>
      ) : (
        <p className="text-web-sm text-ink-2">
          {x.requester.firstName || t.customer} · {t.reply} ({x.responsesCount})
        </p>
      )}
      <Price lang={lang} item={x} />
      {"title" in x && (
        <p className="flex items-center gap-s6 text-web-sm text-ink-2">
          <TruckIcon aria-hidden size={16} className="shrink-0" />
          {x.deliveryAvailable ? t.delivery : t.pickup}
        </p>
      )}
      <Where lang={lang} item={x} />
    </div>
  );
}
