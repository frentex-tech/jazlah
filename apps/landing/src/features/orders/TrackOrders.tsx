"use client";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, EmptyState, ErrorState, Link, Skeleton } from "@jazlah/ui";
import { TruckIcon, WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { Forward } from "@/components/SectionHeader";
import { ordersCopy } from "@/content/orders";
import { Guard } from "@/features/customer/session";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import { OrderTrack } from "./OrderTrack";

/** Every order still on its way, kept up to date while the page is open. */
export function TrackOrders({ lang }: { lang: Locale }) {
  return <Guard lang={lang}>{() => <Current lang={lang} />}</Guard>;
}

function Current({ lang }: { lang: Locale }) {
  const request = useBff();
  const t = ordersCopy[lang];
  const query = useQuery({
    queryKey: ["orders", "track"],
    refetchInterval: 30_000,
    queryFn: ({ signal }) =>
      request("/v1/customer/orders", "get", { query: new URLSearchParams({ scope: "current" }), signal }),
  });
  if (query.isPending)
    return (
      <div className="grid gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
      </div>
    );
  // A failed refresh keeps the orders on screen; the next one tries again.
  if (!query.data)
    return (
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
    );
  const orders = query.data.items;
  if (!orders.length)
    return (
      <Card>
        <EmptyState
          heading="h2"
          icon={<TruckIcon size={40} />}
          title={t.track.empty}
          description={t.track.emptyText}
          action={
            <Link className={BUTTON} href={url(lang, "products/")}>
              {t.empty.cta}
            </Link>
          }
        />
      </Card>
    );
  return (
    <div className="grid gap-s20">
      {orders.map((order) => (
        <OrderTrack key={order.id} lang={lang} order={order}>
          <Link className="action-gold justify-self-start" href={url(lang, `orders/${order.number}/`)}>
            {t.track.open}
            <Forward />
          </Link>
        </OrderTrack>
      ))}
      <Link className="action-link justify-self-start" href={url(lang, "orders/")}>
        {t.track.all}
        <Forward />
      </Link>
    </div>
  );
}
