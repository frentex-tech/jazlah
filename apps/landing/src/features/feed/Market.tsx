"use client";
import { chat as chatCopy } from "@/content/chat";
import { Block, Report } from "@/features/chat/Moderation";
import { useMutation } from "@tanstack/react-query";
import { useState, useEffect, type ReactNode } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Button, EmptyState, Link, TextField, Select } from "@jazlah/ui";
import { sar } from "@jazlah/ui/format";
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  PhoneIcon,
  PlusIcon,
  SealCheckIcon,
  StorefrontIcon,
  UserIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { formatRiyadhDate } from "@/features/shared/display";
import { BffError, useBff } from "@/client";
import { feed } from "@/content/feed";
import { useMe, requireLogin } from "@/features/customer/session";
import { FeatureGate, useFeature } from "@/features/settings/useFeatures";
import { StoreCover } from "@/features/stores/StorePhoto";
import { dedupeById } from "@/features/shared/useBffPages";
import { validFeedQuery } from "./filters";
import {
  amount,
  catalog,
  Busy,
  Failure,
  FeedNav,
  heading,
  label,
  Price,
  Status,
  Summary,
  Where,
  useTypes,
  type Lang,
  type Schema,
  type Post,
} from "./shared";
type Props = Lang & { wanted?: boolean; id?: string };
type Viewer = Props & { user?: string };
export function Market(props: Props) {
  return (
    <FeatureGate name="feed" lang={props.lang}>
      <Board {...props} />
    </FeatureGate>
  );
}
function Board({ lang, id, wanted }: Props) {
  const me = useMe(),
    t = feed[lang],
    root = "/" + lang + "/feed/";
  const props = { lang, wanted, user: me.data?.userId };
  return (
    <div className="grid min-w-0 gap-s24">
      <FeedNav lang={lang} at={wanted ? "requests" : "listings"} />
      {!id && (
        <div className="flex flex-wrap items-end justify-between gap-s16">
          <div>
            <h1 className="display text-web-3xl">
              {wanted ? t.requests : t.title}
            </h1>
            <p className="mt-s4 text-ink-2">
              {wanted ? t.requestsIntro : t.intro}
            </p>
          </div>
          <Link
            className="action-outline w-full sm:w-auto"
            href={root + (wanted ? "my/requests/?new=1" : "my/listings/?new=1")}
          >
            <PlusIcon aria-hidden size={18} weight="bold" />
            {wanted ? t.newRequest : t.newListing}
          </Link>
        </div>
      )}
      {me.data === undefined ? (
        me.error ? (
          <Failure lang={lang} error={me.error} retry={me.refetch} />
        ) : (
          <Busy />
        )
      ) : id ? (
        <Detail key={id + props.user} {...props} id={id} />
      ) : (
        <Browse {...props} />
      )}
    </div>
  );
}
function Browse({ lang, wanted, user }: Viewer) {
  const address = useSearchParams(),
    router = useRouter(),
    types = useTypes(),
    t = feed[lang];
  const cities = useQuery({
    queryKey: ["public", "feed", "cities"],
    queryFn: ({ signal }) =>
      catalog<Schema["FeedCitiesResponseDto"]>("cities", signal),
  });
  const resource = wanted ? "buy-requests" : "listings";
  const params = new URLSearchParams(address);
  for (const k of ["cursor", "near", "limit"]) params.delete(k);
  const nearest = params.get("sort") === "nearest";
  const [near, setNear] = useState<string | null>();
  useEffect(() => {
    if (!nearest) {
      setNear(undefined);
      return;
    }
    let live = true;
    const fail = () => {
      if (live) setNear(null);
    };
    if (!navigator.geolocation) fail();
    else
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const value = coords.latitude + "," + coords.longitude;
          if (live)
            setNear(
              validFeedQuery(
                resource,
                undefined,
                new URLSearchParams({ near: value }),
              )
                ? value
                : null,
            );
        },
        fail,
        { timeout: 15000 },
      );
    return () => {
      live = false;
    };
  }, [nearest, resource]);
  if (nearest && near) params.set("near", near);
  const request = useBff();
  const result = useInfiniteQuery({
    queryKey: [
      user ? "feed" : "public",
      "feed",
      user,
      resource,
      params.toString(),
    ],
    enabled: !nearest || !!near,
    gcTime: nearest ? 0 : undefined,
    initialPageParam: "",
    getNextPageParam: (
      p:
        | Schema["FeedListingPageResponseDto"]
        | Schema["FeedBuyRequestBoardResponseDto"],
    ) => p.nextCursor,
    queryFn: ({ signal, pageParam }) => {
      const query = new URLSearchParams(params);
      if (pageParam) query.set("cursor", pageParam);
      return user
        ? request(
            wanted
              ? "/v1/customer/feed/buy-requests"
              : "/v1/customer/feed/listings",
            "get",
            { signal, query },
          )
        : catalog<
            | Schema["FeedListingPageResponseDto"]
            | Schema["FeedBuyRequestBoardResponseDto"]
          >(resource, signal, query);
    },
  });
  const items = dedupeById<Post>(result.data?.pages ?? []);
  const root = "/" + lang + "/feed/" + (wanted ? "requests/" : "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters =
    [
      "typeId",
      "city",
      "priceMin",
      "priceMax",
      "deliveryAvailable",
    ].filter((k) => Boolean(address.get(k))).length +
    (address.get("sort") && address.get("sort") !== "newest" ? 1 : 0);
  return (
    <>
      <form
        key={address.toString()}
        className="grid min-w-0 items-end gap-s12 rounded-card border border-border bg-surface p-s12 md:grid-cols-2 md:p-s16 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          const q = new URLSearchParams();
          for (const [k, v] of new FormData(e.currentTarget))
            if (typeof v === "string" && v.trim())
              q.set(
                k,
                k.startsWith("price")
                  ? String(Math.round(Number(v) * 100))
                  : v.trim(),
              );
          setFiltersOpen(false);
          router.push(root + "?" + q, { scroll: false });
        }}
      >
        <div className="flex min-w-0 items-end gap-s8 md:contents">
          {!wanted && (
            <div className="min-w-0 flex-1 md:contents">
              <TextField
                label={t.search}
                name="q"
                minLength={2}
                maxLength={50}
                defaultValue={address.get("q") ?? ""}
              />
            </div>
          )}
          <Button
            type="button"
            className="action-outline shrink-0 px-s16 md:hidden"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            {filtersOpen ? t.hideFilters : t.filters}
            {activeFilters > 0 ? ` (${activeFilters})` : ""}
          </Button>
        </div>
        <div
          className={
            filtersOpen
              ? "grid min-w-0 gap-s12 sm:grid-cols-2 md:contents"
              : "hidden md:contents"
          }
        >
          <Select
            key={types.dataUpdatedAt + "type"}
            label={t.type}
            name="typeId"
            defaultValue={address.get("typeId") ?? ""}
          >
            <option value="">{t.all}</option>
            {types.data?.items.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name[lang]}
              </option>
            ))}
          </Select>
          <Select
            key={cities.dataUpdatedAt + "city"}
            label={t.city}
            name="city"
            defaultValue={address.get("city") ?? ""}
          >
            <option value="">{t.all}</option>
            {cities.data?.cities.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </Select>
          <Select
            name="sort"
            label={t.sort}
            defaultValue={address.get("sort") ?? "newest"}
          >
            {[
              "newest",
              "nearest",
              ...(wanted ? [] : ["price_asc", "price_desc"]),
            ].map((x) => (
              <option key={x} value={x}>
                {label(lang, x)}
              </option>
            ))}
          </Select>
          {!wanted && (
            <>
              {(["priceMin", "priceMax"] as const).map((k) => (
                <TextField
                  key={k}
                  type="number"
                  min="0.01"
                  step="0.01"
                  name={k}
                  label={t[k]}
                  defaultValue={
                    address.has(k) ? Number(address.get(k)) / 100 : ""
                  }
                />
              ))}
              <Select
                label={t.delivery}
                name="deliveryAvailable"
                defaultValue={address.get("deliveryAvailable") ?? ""}
              >
                <option value="">{t.all}</option>
                <option value="true">{t.delivery}</option>
              </Select>
            </>
          )}
          <div className="flex min-w-0 items-center gap-s8">
            <Button
              className="action-primary flex-1 whitespace-nowrap px-s16"
              type="submit"
            >
              {t.apply}
            </Button>
            <Link
              href={root}
              className="action-outline flex-1 whitespace-nowrap px-s16"
              onClick={() => setFiltersOpen(false)}
            >
              {t.reset}
            </Link>
          </div>
        </div>
      </form>
      {[types, cities].map(
        (r, i) =>
          r.error && (
            <Failure
              key={i}
              lang={lang}
              error={r.error}
              retry={() => void r.refetch()}
            />
          ),
      )}
      {nearest && near === null ? (
        <p
          role="status"
          className="rounded-control bg-surface-muted p-s16 text-ink-2"
        >
          {t.location}
        </p>
      ) : result.isPending ? (
        <Busy />
      ) : result.data && !items.length ? (
        <EmptyState
          heading="h2"
          icon={<MagnifyingGlassIcon size={40} />}
          title={t.emptyTitle}
          description={t.empty}
          action={
            address.size > 0 && (
              <Link className="action-outline" href={root}>
                {t.reset}
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-s16 md:grid-cols-2 lg:grid-cols-3 lg:gap-s24 2xl:grid-cols-4">
          {items.map((x) => (
            <Link
              key={x.id}
              className="lift flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface"
              href={root + x.id + "/"}
            >
              {"images" in x && (
                <span className="zoom-media relative block aspect-landscape bg-surface-muted">
                  <StoreCover lazy src={x.images[0]?.url} />
                </span>
              )}
              <span className="block p-s16">
                <Summary lang={lang} item={x} />
              </span>
            </Link>
          ))}
        </div>
      )}
      {result.error && (
        <Failure
          lang={lang}
          error={result.error}
          retry={() =>
            void (result.isFetchNextPageError
              ? result.fetchNextPage()
              : result.refetch())
          }
        />
      )}
      {result.hasNextPage && (
        <Button
          className="action-outline justify-self-center"
          disabled={result.isFetching}
          onClick={() => void result.fetchNextPage()}
        >
          {t.more}
        </Button>
      )}
    </>
  );
}
function Detail({ lang, id, wanted, user }: Viewer & { id: string }) {
  const request = useBff(),
    chat = useFeature("chat"),
    t = feed[lang];
  const [index, select] = useState(0);
  const result = useQuery<
    | Post
    | Schema["FeedListingDetailResponseDto"]
    | Schema["FeedBuyRequestDetailResponseDto"]
  >({
    queryKey: [user ? "feed" : "public", "detail", user, wanted, id],
    queryFn: ({ signal }) =>
      user
        ? request(
            wanted
              ? "/v1/customer/feed/buy-requests/{id}"
              : "/v1/customer/feed/listings/{id}",
            "get",
            { id, signal },
          )
        : catalog<Post>(
            (wanted ? "buy-requests/" : "listings/") + encodeURIComponent(id),
            signal,
          ),
  });
  const feedMe = useQuery({
    queryKey: ["feed", user, "me"],
    enabled: Boolean(user && wanted && chat),
    queryFn: ({ signal }) => request("/v1/customer/feed/me", "get", { signal }),
  });
  const open = useMutation({
    mutationFn: () =>
      wanted
        ? request("/v1/customer/feed/buy-requests/{id}/respond", "post", { id })
        : request("/v1/customer/conversations", "post", {
            body: { contextType: "feed_listing", contextId: id },
          }),
    onError: (error) => {
      if (error instanceof BffError && [403, 404, 409].includes(error.status))
        void result.refetch();
    },
    onSuccess: (c) => location.assign("/" + lang + "/chat/" + c.id + "/"),
  });
  const x = result.data;
  if (!x || (result.error instanceof BffError && result.error.status === 404)) {
    const e = result.error;
    if (e instanceof BffError && e.status === 404)
      return (
        <EmptyState
          heading="h1"
          icon={<WarningCircleIcon size={40} />}
          title={label(lang, e.details?.reason ?? "")}
          description={
            wanted ? t.FEED_BUY_REQUEST_NOT_FOUND : t.FEED_LISTING_NOT_FOUND
          }
          action={
            <Link
              className="action-primary"
              href={"/" + lang + "/feed/" + (wanted ? "requests/" : "")}
            >
              {wanted ? t.requests : t.listings}
            </Link>
          }
        />
      );
    return e ? (
      <Failure lang={lang} error={e} retry={result.refetch} />
    ) : (
      <Busy />
    );
  }
  const listing = "title" in x ? x : undefined,
    asked = "title" in x ? undefined : x;
  const notes = listing ? listing.description : asked?.notes;
  const facts: [string, ReactNode][] = [
    [t.type, x.type.name[lang]],
    [t.quantity, amount(lang, x.quantity, x.unit)],
  ];
  if (x.unitWeightKg) facts.push([t.weight, x.unitWeightKg]);
  if (listing?.minOrderQuantity)
    facts.push([t.minimum, amount(lang, listing.minOrderQuantity, x.unit)]);
  if (listing)
    facts.push([
      t.sectionDelivery,
      listing.deliveryAvailable
        ? listing.deliveryNotes || t.delivery
        : t.pickup,
    ]);
  if (asked?.neededBy)
    facts.push([t.needed, formatRiyadhDate(lang, asked.neededBy)]);
  if (asked) facts.push([t.reply, asked.responsesCount]);
  facts.push([t.expires, formatRiyadhDate(lang, x.expiresAt)]);
  const mine = "isMine" in x && x.isMine;
  const canTalk =
    chat &&
    (!user ||
      ("canChat" in x && x.canChat) ||
      ("canRespond" in x && x.canRespond));
  const about = notes && (
    <section className="min-w-0 break-words">
      <h2 className="display mb-s8 text-web-xl">{listing ? t.about : t.notes}</h2>
      <p className="whitespace-pre-wrap text-ink-2">{notes}</p>
    </section>
  );
  return (
    <article
      className={
        listing ? "post" : "mx-auto grid w-full min-w-0 max-w-article items-start gap-s24"
      }
    >
      {listing && (
        <div className="min-w-0">
          <div className="relative aspect-landscape overflow-hidden rounded-card bg-surface-muted">
            <StoreCover src={listing.images[index]?.url} />
          </div>
          {listing.images.length > 1 && (
            <div className="mt-s12 grid grid-cols-5 gap-s12">
              {listing.images.map((photo, i) => (
                <Button
                  key={photo.mediaId}
                  aria-label={listing.title + " " + (i + 1)}
                  aria-current={i === index}
                  className="photo-thumb"
                  onClick={() => select(i)}
                >
                  <StoreCover src={photo.url} />
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      {listing && about}
      <div className="grid min-w-0 gap-s20 break-words">
        <div className="grid gap-s12">
          <div className="flex flex-wrap items-center justify-between gap-s8">
            <Where lang={lang} item={x} />
            {(mine || (x.status !== "active" && x.status !== "open")) && <Status lang={lang} value={x.status} />}
          </div>
          <h1 className="display text-web-3xl">{heading(lang, x)}</h1>
          <Price lang={lang} item={x} />
          {listing?.pricePerKgHalalas != null && (
            <p className="text-web-sm text-ink-2">
              <bdi>{sar(listing.pricePerKgHalalas, lang)}</bdi> {t.perKg}
            </p>
          )}
        </div>
        <div className="grid gap-s12">
          <div className="flex flex-wrap gap-s12">
            {canTalk && (
              <Button
                className="action-primary flex-1 basis-s160"
                loading={open.isPending || open.isSuccess}
                onClick={() => (user ? open.mutate() : requireLogin(lang))}
              >
                {wanted ? t.offer : t.chat}
              </Button>
            )}
            {"canChat" in x && !x.isMine && !x.blockedByMe && x.seller.phone && (
              <Link
                className="action-outline flex-1 basis-s160"
                href={"tel:" + x.seller.phone}
              >
                <PhoneIcon aria-hidden size={20} />
                {t.call}
              </Link>
            )}
            {mine && (
              <Link
                className="action-primary flex-1"
                href={
                  "/" +
                  lang +
                  "/feed/my/" +
                  (wanted ? "requests" : "listings") +
                  "/?id=" +
                  id
                }
              >
                {t.mine}
              </Link>
            )}
            {chat && "canChat" in x && x.blockedByMe && (
              <Block lang={lang} id={x.seller.id} unblock />
            )}
            {chat && "canRespond" in x && x.blockedByMe && (
              <Link
                className="action-outline"
                href={"/" + lang + "/chat/blocked/"}
              >
                {chatCopy[lang].blocks}
              </Link>
            )}
          </div>
          {chat &&
            "canRespond" in x &&
            !x.canRespond &&
            !x.isMine &&
            !x.blockedByMe &&
            (x.blockedMe || x.status !== "open" || feedMe.data?.feedBanned ? (
              <p className="rounded-control bg-surface-muted p-s12 text-web-sm text-ink-2">
                {x.blockedMe
                  ? t.blockedRequest
                  : x.status !== "open"
                    ? t.closedRequest
                    : t.banned}
              </p>
            ) : feedMe.data && !feedMe.data.isSeller ? (
              <Link
                className="action-outline"
                href={"/" + lang + "/feed/sell/"}
              >
                {t.sell}
              </Link>
            ) : null)}
          {open.error && <Failure lang={lang} error={open.error} />}
        </div>
        <section>
          <h2 className="field-label">{t.details}</h2>
          <dl className="feed-facts">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        {!listing && about}
        <div className="flex min-w-0 items-center gap-s12 rounded-card border border-border p-s16">
          <span
            aria-hidden
            className="grid size-s48 shrink-0 place-items-center rounded-control bg-primary-soft text-primary"
          >
            {listing ? <StorefrontIcon size={24} /> : <UserIcon size={24} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-s8 font-bold">
              {listing
                ? listing.seller.name
                : asked?.requester.firstName || t.customer}
              {listing && (
                <span className="inline-flex items-center gap-s4 text-web-sm font-semibold text-success">
                  <SealCheckIcon aria-hidden size={18} weight="fill" />
                  {t.approved}
                </span>
              )}
            </p>
            <p className="text-web-sm text-ink-2">
              {listing
                ? [
                    listing.seller.city,
                    t.since +
                      " " +
                      formatRiyadhDate(lang, listing.seller.sellerSince),
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : x.city}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-s24">
          {x.location && (
            <Link
              className="action-link"
              href={`https://www.google.com/maps/search/?api=1&query=${x.location.latitude.toFixed(2)},${x.location.longitude.toFixed(2)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MapPinIcon aria-hidden size={18} />
              {t.openMap}
            </Link>
          )}
          {"isMine" in x && !x.isMine && (
            <Report
              lang={lang}
              targetId={id}
              targetType={wanted ? "buy_request" : "listing"}
            />
          )}
        </div>
      </div>
    </article>
  );
}
