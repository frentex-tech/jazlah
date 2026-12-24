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
          <Card key={order.id}>
            <div className="flex flex-wrap items-start justify-between gap-s12 border-b border-border pb-s12">
              <div className="min-w-0">
                <p className="font-bold text-ink">{order.number}</p>
                <p className="mt-s4 text-web-sm text-ink-2">
                  {formatDay(lang, order.fulfilmentDate)}
                </p>
              </div>
              <Badge tone={statusBadgeTone(order.status)}>
                {statusLabel(lang, order.status)}
              </Badge>
            </div>
            <div className="mt-s12 flex items-center gap-s12">
              <div className="size-s56 shrink-0 overflow-hidden rounded-control border border-border bg-surface-muted">
                <ProductImage
                  src={order.imageUrl ?? null}
                  alt={text(order.vendor.name, lang)}
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">
                  {text(order.vendor.name, lang)}
                </p>
                <p className="mt-s4 text-web-sm text-ink-2">
                  {t.itemsCount(order.itemCount ?? 0)}
                </p>
                {itemsLine && (
                  <p className="mt-s4 truncate text-web-xs text-ink-2">
                    {itemsLine}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-s16 flex flex-wrap items-center justify-between gap-s12 border-t border-border pt-s12">
              <span className="font-bold text-ink">
                <PriceTag lang={lang} halalas={order.totalHalalas} />
              </span>
              <Link
                className={BUTTON_QUIET}
                href={url(lang, `orders/${order.number}/`)}
              >
                {t.details}
              </Link>
            </div>
          </Card>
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
