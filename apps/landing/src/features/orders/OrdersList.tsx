"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  LoadMore,
  PriceTag,
  Skeleton,
  Tabs,
} from "@jazlah/ui";
import { ReceiptIcon, WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { text } from "@/catalog";
import { Guard } from "@/features/customer/session";
import { ProductImage } from "@/components/catalog/ProductImage";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { formatDay } from "@/features/checkout/helpers";
import { loadErrorText } from "@/features/shared/display";
import { ordersCopy } from "@/content/orders";
import { url, type Locale } from "@/site";
import { OrderProgress } from "./OrderProgress";
import { statusBadgeTone, statusLabel } from "./status";

export function OrdersList({ lang }: { lang: Locale }) {
  const t = ordersCopy[lang];
  return (
    <Guard lang={lang}>
      {() => (
        <Tabs
          label={t.tabsLabel}
          items={[
            {
              name: t.tabs.current,
              content: <OrdersTab lang={lang} scope="current" />,
            },
            {
              name: t.tabs.past,
              content: <OrdersTab lang={lang} scope="past" />,
            },
          ]}
        />
      )}
    </Guard>
  );
}

function OrdersTab({
  lang,
  scope,
}: {
  lang: Locale;
  scope: "current" | "past";
}) {
  const request = useBff();
  const t = ordersCopy[lang];
  const query = useInfiniteQuery({
    queryKey: ["orders", scope],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ scope });
      if (pageParam) params.set("cursor", pageParam);
      return request("/v1/customer/orders", "get", { query: params, signal });
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  if (query.isPending) {
    return (
      <div className="mt-s20 grid gap-s12">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  // With orders on screen, a failed next page shows its own retry under them.
  if (query.isError && !query.data) {
    return (
      <div className="mt-s20">
        <Card>
          <ErrorState
            heading="h2"
            icon={<WarningCircleIcon size={40} />}
            title={t.error.title}
            description={loadErrorText(t.error, query.error)}
            action={
              <Button className={BUTTON_QUIET} onClick={() => void query.refetch()}>
                {t.error.retry}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const items = query.data.pages.flatMap((page) => page.items);
  if (items.length === 0) {
    return (
      <div className="mt-s20">
        <Card>
          <EmptyState
            heading="h2"
            icon={<ReceiptIcon size={40} />}
            title={t.empty.title}
            description={t.empty.description}
            action={
              <Link className={BUTTON} href={url(lang, "products/")}>
                {t.empty.cta}
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="mt-s20 grid gap-s16">
      {items.map((order) => {
        const names = (order.itemNames ?? []).map((n) => text(n, lang));
        const extra = Math.max(0, (order.itemCount ?? 0) - names.length);
        const sep = lang === "ar" ? "، " : ", ";
        const itemsLine =
          names.length > 0
            ? extra > 0
              ? `${names.join(sep)} ${t.moreItems(extra)}`
              : names.join(sep)
            : null;
        return (
          <article key={order.id} className="order-card">
            <div className="size-s80 shrink-0 overflow-hidden rounded-control border border-border bg-surface-muted md:size-s112">
              <ProductImage
                src={order.imageUrl ?? null}
                alt={text(order.vendor.name, lang)}
                className="size-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-x-s12 gap-y-s8">
                <h2 className="display min-w-0 text-web-xl text-ink">{text(order.vendor.name, lang)}</h2>
                <Badge tone={statusBadgeTone(order.status)}>
                  {statusLabel(lang, order.status)}
                </Badge>
              </div>
              <p className="mt-s4 text-web-sm text-ink-2">
                {itemsLine ?? t.itemsCount(order.itemCount ?? 0)}
              </p>
              <p className="mt-s4 flex flex-wrap gap-x-s12 text-web-sm text-ink-2">
                <span className="font-semibold text-ink">{order.number}</span>
                <span>{formatDay(lang, order.fulfilmentDate)}</span>
              </p>
            </div>
            <div className="order-card-foot">
              {scope === "current" && <OrderProgress status={order.status} />}
              <span className="display text-web-xl text-ink">
                <PriceTag lang={lang} halalas={order.totalHalalas} />
              </span>
              <Link
                className={BUTTON_QUIET}
                href={url(lang, `orders/${order.number}/`)}
              >
                {scope === "current" ? t.track.title : t.details}
              </Link>
            </div>
          </article>
        );
      })}
      <LoadMore
        hasMore={query.hasNextPage}
        loading={query.isFetchingNextPage}
        error={
          query.isFetchNextPageError
            ? loadErrorText(t.error, query.error)
            : null
        }
        label={t.loadMore}
        loadingLabel={t.loadingMore}
        retryLabel={t.error.retry}
        onLoadMore={() => void query.fetchNextPage()}
      />
    </div>
  );
}
