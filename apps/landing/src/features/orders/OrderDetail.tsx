"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, ErrorState, Link, Skeleton } from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { Guard } from "@/features/customer/session";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { isNotFound, isUuid, type Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import { SupportContacts } from "@/features/settings/SupportContacts";
import { CONTACT_EMAIL, url, type Locale } from "@/site";
import { orderPollInterval } from "./status";
import { OrderHeaderCard } from "./OrderHeaderCard";
import { OrderRetryPaymentCard } from "./OrderRetryPaymentCard";
import { OrderTimelineCard } from "./OrderTimelineCard";
import { OrderDeliveryCard } from "./OrderDeliveryCard";
import { OrderItemsCard } from "./OrderItemsCard";
import { OrderSummaryCard } from "./OrderSummaryCard";
import { OrderPaymentCard } from "./OrderPaymentCard";
import { CancelOrderDialog } from "./CancelOrderDialog";

export function OrderDetail({ lang, id }: { lang: Locale; id: string }) {
  return (
    <Guard lang={lang}>
      {() => <OrderDetailContent lang={lang} id={id} />}
    </Guard>
  );
}

function useTabVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const sync = () => setVisible(document.visibilityState === "visible");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return visible;
}

function OrderDetailContent({ lang, id }: { lang: Locale; id: string }) {
  const request = useBff();
  const visible = useTabVisible();
  const t = ordersCopy[lang];
  const [cancelOpen, setCancelOpen] = useState(false);

  const query = useQuery<Order>({
    queryKey: ["order", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (q) => orderPollInterval(q.state.data?.status, visible),
    queryFn: ({ signal }) =>
      request("/v1/customer/orders/{id}", "get", { id, signal }),
  });

  if (!isUuid(id) || isNotFound(query.error)) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.notFound.title}
          description={t.notFound.description}
          action={
            <Link className={BUTTON_QUIET} href={url(lang, "orders/")}>
              {t.notFound.back}
            </Link>
          }
        />
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={t.error.description}
          action={
            <Button
              className={BUTTON_QUIET}
              onClick={() => void query.refetch()}
            >
              {t.error.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (query.isPending || !query.data) {
    return (
      <div className="grid gap-s16">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  const order = query.data;
  const isCardOrder =
    order.paymentMethod === "mada" ||
    order.paymentMethod === "card" ||
    order.paymentMethod === "applepay";
  const canRetryPayment =
    isCardOrder &&
    order.status === "pending_payment" &&
    (order.payment.status === null ||
      order.payment.status === "initiated" ||
      order.payment.status === "failed" ||
      order.payment.status === "cancelled");

  return (
    <div className="grid gap-s16">
      <OrderHeaderCard lang={lang} order={order} />

      {canRetryPayment && <OrderRetryPaymentCard lang={lang} order={order} />}

      <OrderTimelineCard lang={lang} order={order} />

      <OrderDeliveryCard lang={lang} order={order} />

      <OrderItemsCard lang={lang} order={order} />

      <div className="grid gap-s16 sm:grid-cols-2">
        <OrderSummaryCard lang={lang} order={order} />
        <OrderPaymentCard
          lang={lang}
          order={order}
          onOpenCancel={() => setCancelOpen(true)}
        />
      </div>

      <p className="text-web-sm text-ink-2">
        {t.sections.support}{" "}
        <Link className="text-ink underline" href={"mailto:" + CONTACT_EMAIL}>
          {CONTACT_EMAIL}
        </Link>
        <SupportContacts lang={lang} variant="inline" />
      </p>

      {cancelOpen && (
        <CancelOrderDialog
          lang={lang}
          order={order}
          onDismiss={() => setCancelOpen(false)}
        />
      )}
    </div>
  );
}
