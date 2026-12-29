"use client";
import type { components } from "@jazlah/api-client";
import { Button, Link, Skeleton } from "@jazlah/ui";
import { MapPinIcon } from "@jazlah/icons";
import { sar } from "@jazlah/ui/format";
import { BffError } from "@/client";
import { feed } from "@/content/feed";
import type { Locale } from "@/site";
import { formatRiyadhDate, loadErrorText } from "@/features/shared/display";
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
    <div aria-busy="true" className="grid gap-s16 md:grid-cols-2">
      {[1, 2].map((i) => (
        <div key={i} className="grid gap-s8">
          <div className="aspect-cover rounded-card bg-surface-muted" />
          <Skeleton />
          <Skeleton />
        </div>
      ))}
    </div>
  );
}
export function Failure({
  lang,
  error,
  retry,
}: Lang & { error: unknown; retry?: () => void }) {
  const t = feed[lang];
  return (
    <div role="alert">
      {loadErrorText(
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
      )}{" "}
      {retry && (
        <Button className="action-outline" onClick={retry}>
          {t.retry}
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
function ago(lang: Locale, iso: string) {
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
export function Summary({
  lang,
  item: x,
  detail = false,
}: Lang & { item: Post; detail?: boolean }) {
  const t = feed[lang],
    listing = "title" in x,
    price = listing ? x.priceHalalasPerUnit : x.budgetHalalasPerUnit;
  const Heading = detail ? "h1" : "h2";
  return (
    <div className="grid min-w-0 gap-s8 break-words p-s16">
      <p className="text-web-sm text-ink-2">
        {x.city}{" "}
        {x.distanceKm !== null && (
          <>
            · {x.distanceKm} {t.km}
          </>
        )}{" "}
        · {ago(lang, x.createdAt)}
      </p>
      <Heading className="display text-web-xl">
        {listing
          ? x.title
          : [
              t.wanted,
              amount(lang, x.quantity, x.unit),
              x.type.name[lang],
            ].join(" ")}
      </Heading>
      {listing ? (
        <p>
          {x.type.name[lang]} · {amount(lang, x.quantity, x.unit)} ·{" "}
          {x.deliveryAvailable ? t.delivery : t.pickup}
        </p>
      ) : (
        <p>
          {price === null && x.unitWeightKg && (
            <>
              {x.unitWeightKg} {t.kg} / {t[x.unit]} ·{" "}
            </>
          )}
          {x.requester.firstName || t.customer} · {t.reply} ({x.responsesCount})
        </p>
      )}
      {price !== null && (
        <strong className="text-primary">
          {!listing && t.budget + " "}
          {sar(price, lang)} / {t[x.unit]}{" "}
          {x.unitWeightKg && x.unitWeightKg + " " + t.kg}
        </strong>
      )}
      {detail && (
        <>
          <p>
            {label(lang, x.status)} · {t.expires}{" "}
            {formatRiyadhDate(lang, x.expiresAt)}
          </p>
          {listing ? (
            <>
              <p>
                {t.price}{" "}
                {x.pricePerKgHalalas !== null && (
                  <>
                    · {sar(x.pricePerKgHalalas, lang)} / {t.kg}
                  </>
                )}
              </p>
              {x.minOrderQuantity && (
                <p>
                  {t.minimum} {amount(lang, x.minOrderQuantity, x.unit)}
                </p>
              )}
              <p className="whitespace-pre-wrap">{x.description}</p>
              <p>{x.deliveryNotes}</p>
              <strong>
                {x.seller.name} · {t.approved}
              </strong>
              <p>
                {x.seller.city} · {t.since}{" "}
                {formatRiyadhDate(lang, x.seller.sellerSince)}
              </p>
            </>
          ) : (
            <>
              <p>{x.notes}</p>
              {x.neededBy && (
                <p>
                  {t.needed} {formatRiyadhDate(lang, x.neededBy)}
                </p>
              )}
            </>
          )}
          {x.location && (
            <p>
              <Link
                className="action-link"
                href={`https://www.google.com/maps/search/?api=1&query=${x.location.latitude.toFixed(2)},${x.location.longitude.toFixed(2)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPinIcon aria-hidden size={18} />
                {t.openMap}
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
