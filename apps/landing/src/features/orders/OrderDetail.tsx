"use client";
import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, ErrorState, Link, Skeleton } from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { Guard } from "@/features/customer/session";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { isNotFound, isUuid, type Order } from "@/features/checkout/helpers";
import { OrderRatingCard } from "@/features/ratings/OrderRatingCard";
import { useFeature } from "@/features/settings/useFeatures";
import { SupportContacts } from "@/features/settings/SupportContacts";
import { loadErrorText } from "@/features/shared/display";
import { useNumberInAddress } from "@/features/shared/RecordId";
import { OrderId } from "./OrderId";
import { adhaCopy } from "@/content/adha";
import { ordersCopy } from "@/content/orders";
import { CONTACT_EMAIL, url, type Locale } from "@/site";
import { orderPollInterval } from "./status";
import { OrderHeaderCard } from "./OrderHeaderCard";
import { OrderRetryPaymentCard } from "./OrderRetryPaymentCard";
import { OrderTimelineCard } from "./OrderTimelineCard";
import { OrderDeliveryCard } from "./OrderDeliveryCard";
import { OrderFreshnessCard } from "./OrderFreshnessCard";
import { OrderItemsCard } from "./OrderItemsCard";
import { OrderSummaryCard } from "./OrderSummaryCard";
import { OrderPaymentCard } from "./OrderPaymentCard";
import { CancelOrderDialog } from "./CancelOrderDialog";

export function OrderDetail({ lang, id }: { lang: Locale; id: string }) {
  return (
    <Guard lang={lang}>
      {() => (
        <OrderId lang={lang} value={id}>
          {(id) => <OrderDetailContent lang={lang} id={id} />}
        </OrderId>
      )}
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
  const queryClient = useQueryClient();
  const visible = useTabVisible();
  const t = ordersCopy[lang];
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelNotAllowed, setCancelNotAllowed] = useState<false | "general" | "adha">(false);

  const cancellationOn = useFeature("cancellation") === true;
  const complaintsOn = useFeature("complaints") === true;
  const ratingsOn = useFeature("ratings") === true;

  const query = useQuery<Order>({
    queryKey: ["order", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (q) => orderPollInterval(q.state.data?.status, visible),
    queryFn: ({ signal }) =>
      request("/v1/customer/orders/{id}", "get", { id, signal }),
  });

  useNumberInAddress(id, query.data?.number);

  const handleCancelNotAllowed = useCallback((adhaClosed = false) => {
    setCancelNotAllowed(adhaClosed ? "adha" : "general");
    void queryClient.invalidateQueries({ queryKey: ["order", id] });
  }, [queryClient, id]);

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

  // A failed background refresh keeps the order on screen; the next poll tries again.
  if (query.isError && !query.data) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={loadErrorText(t.error, query.error)}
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
      <div className="grid gap-s16" aria-busy="true">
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
  const isReceived =
    order.status === "delivered" || order.status === "collected";
  const showComplain = complaintsOn && order.canComplain;
  const showCancel = cancellationOn && order.canCancel;

  return (
    <div className="grid gap-s16 lg:grid-cols-cart lg:items-start lg:gap-x-s32">
      <div className="lg:col-span-2">
        <OrderHeaderCard lang={lang} order={order} />
      </div>
      <div className="grid min-w-0 gap-s16">

      {canRetryPayment && <OrderRetryPaymentCard lang={lang} order={order} />}

      {ratingsOn && isReceived && <OrderRatingCard lang={lang} order={order} />}

      {(isReceived || showComplain) && (
        <Card>
          <div className="flex flex-wrap items-center gap-s12">
            {isReceived && (
              <Link
                className={BUTTON_QUIET}
                href={
                  url(lang, "stories/new/") +
                  "?order=" +
                  encodeURIComponent(order.number)
                }
              >
                {t.actions.shareStory}
              </Link>
            )}
            {showComplain && (
              <Link
                className={BUTTON_QUIET}
                href={url(lang, `orders/${order.number}/complaint/`)}
              >
                {t.actions.reportProblem}
              </Link>
            )}
          </div>
        </Card>
      )}

      <OrderTimelineCard lang={lang} order={order} />

      <OrderDeliveryCard lang={lang} order={order} />

      {order.freshness && (
        <OrderFreshnessCard
          lang={lang}
          freshness={order.freshness}
          loadedAt={query.dataUpdatedAt}
          reload={() => void query.refetch()}
        />
      )}

      <OrderItemsCard lang={lang} order={order} />

      </div>
      <aside className="grid gap-s16 lg:sticky lg:top-anchor-lg">
        <OrderSummaryCard lang={lang} order={order} />
        <OrderPaymentCard
          lang={lang}
          order={order}
          canCancel={showCancel}
          cancelNotAllowed={cancelNotAllowed === "general"}
          onOpenCancel={() => setCancelOpen(true)}
        />
        {cancelNotAllowed === "adha" && (
          <p
            role="alert"
            className="rounded-control border border-border bg-surface-muted p-s12 text-web-sm text-danger"
          >
            {adhaCopy[lang].order.cancelWindowClosed}
          </p>
        )}
      <p className="text-web-sm text-ink-2">
        {t.sections.support}{" "}
        <Link className="text-ink underline" href={"mailto:" + CONTACT_EMAIL}>
          {CONTACT_EMAIL}
        </Link>
        <SupportContacts lang={lang} variant="inline" />
      </p>
      </aside>

      {cancelOpen && cancellationOn && (
        <CancelOrderDialog
          lang={lang}
          order={order}
          onDismiss={() => setCancelOpen(false)}
          onCancelNotAllowed={handleCancelNotAllowed}
        />
      )}
    </div>
  );
}
