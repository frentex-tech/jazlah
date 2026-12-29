"use client";
import { chat as chatCopy } from "@/content/chat";
import { Block, Report } from "@/features/chat/Moderation";
import { useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Button, Link, TextField, Select } from "@jazlah/ui";
import { BffError, useBff } from "@/client";
import { feed } from "@/content/feed";
import { useMe, requireLogin } from "@/features/customer/session";
import { FeatureGate, useFeature } from "@/features/settings/useFeatures";
import { StoreCover } from "@/features/stores/StorePhoto";
import { dedupeById } from "@/features/shared/useBffPages";
import { validFeedQuery } from "./filters";
import {
  catalog,
  Busy,
  Failure,
  label,
  Summary,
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
      <div className="flex flex-wrap gap-s16">
        <Link className="nav-item" href={root + "sell/"}>
          {t.sell}
        </Link>
        <Link className="nav-item" href={root + "my/listings/"}>
          {t.myListings}
        </Link>
        <Link className="nav-item" href={root + "my/requests/"}>
          {t.myRequests}
        </Link>
      </div>
      {!id && <h1 className="display text-web-3xl">{t.title}</h1>}
      <div className="flex flex-wrap gap-s12">
        <Link
          className={wanted ? "action-outline" : "action-primary"}
          href={root}
        >
          {t.listings}
        </Link>
        <Link
          className={wanted ? "action-primary" : "action-outline"}
          href={root + "requests/"}
        >
          {t.requests}
        </Link>
      </div>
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
        className="grid min-w-0 items-end gap-s12 md:grid-cols-2 lg:grid-cols-4"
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
        <p role="status">{t.location}</p>
      ) : result.isPending ? (
        <Busy />
      ) : result.data && !items.length ? (
        <p>{t.empty}</p>
      ) : (
        <div className="grid gap-s16 md:grid-cols-2 lg:grid-cols-3">
          {items.map((x) => (
            <Link
              key={x.id}
              className="min-w-0 overflow-hidden rounded-card border border-border hover:border-primary"
              href={root + x.id + "/"}
            >
              {"images" in x && (
                <div className="relative aspect-cover bg-surface-muted">
                  <StoreCover lazy src={x.images[0]?.url} />
                </div>
              )}
              <Summary lang={lang} item={x} />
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
        <h1 className="display text-web-xl">
          {label(lang, e.details?.reason ?? "")}
        </h1>
      );
    return e ? (
      <Failure lang={lang} error={e} retry={result.refetch} />
    ) : (
      <Busy />
    );
  }
  return (
    <article className="grid min-w-0 items-start gap-s20 md:grid-cols-2">
      {"images" in x && (
        <div>
          <div className="relative aspect-cover overflow-hidden rounded-card bg-surface-muted">
            <StoreCover src={x.images[index]?.url} />
          </div>
          <div className="mt-s12 flex flex-wrap gap-s8">
            {x.images.map((photo, i) => (
              <Button
                key={photo.mediaId}
                aria-label={x.title + " " + (i + 1)}
                aria-pressed={i === index}
                className="relative size-s64 overflow-hidden rounded-control"
                onClick={() => select(i)}
              >
                <StoreCover src={photo.url} />
              </Button>
            ))}
          </div>
        </div>
      )}
      <div className="min-w-0">
        <Summary lang={lang} item={x} detail />
        <div className="flex flex-wrap gap-s12 px-s16">
          {"isMine" in x && !x.isMine && (
            <Report
              lang={lang}
              targetId={id}
              targetType={wanted ? "buy_request" : "listing"}
            />
          )}
          {"isMine" in x && x.isMine && (
            <Link
              className="action-outline"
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
          {chat && "canRespond" in x && x.blockedByMe && (
            <Link
              className="action-outline"
              href={"/" + lang + "/chat/blocked/"}
            >
              {chatCopy[lang].blocks}
            </Link>
          )}
          {chat &&
            "canRespond" in x &&
            !x.canRespond &&
            !x.isMine &&
            !x.blockedByMe &&
            (x.blockedMe ? (
              <p className="text-web-sm text-ink-2">{t.blockedRequest}</p>
            ) : x.status !== "open" ? (
              <p className="text-web-sm text-ink-2">{t.closedRequest}</p>
            ) : feedMe.data?.feedBanned ? (
              <p className="text-web-sm text-ink-2">{t.banned}</p>
            ) : feedMe.data && !feedMe.data.isSeller ? (
              <Link
                className="action-outline"
                href={"/" + lang + "/feed/sell/"}
              >
                {t.sell}
              </Link>
            ) : null)}
          {chat && "canChat" in x && x.blockedByMe && (
            <Block lang={lang} id={x.seller.id} unblock />
          )}
          {"canChat" in x && !x.isMine && !x.blockedByMe && x.seller.phone && (
            <Link className="action-outline" href={"tel:" + x.seller.phone}>
              {t.call}
            </Link>
          )}
          {chat &&
            (("canChat" in x && x.canChat) ||
              ("canRespond" in x && x.canRespond)) && (
              <Button
                className="action-primary"
                disabled={open.isPending || open.isSuccess}
                onClick={() => open.mutate()}
              >
                {wanted ? t.offer : t.chat}
              </Button>
            )}
          {open.error && <Failure lang={lang} error={open.error} />}
          {chat && !user && (
            <Button
              className="action-primary"
              onClick={() => requireLogin(lang)}
            >
              {wanted ? t.offer : t.chat}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
