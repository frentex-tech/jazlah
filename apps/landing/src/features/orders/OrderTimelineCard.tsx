"use client";
import { Card, StatusTimeline } from "@jazlah/ui";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";
import { buildApiOrderTimeline, buildOrderTimeline } from "./status";

export function OrderTimelineCard({
  lang,
  order,
}: {
  lang: Locale;
  order: Order;
}) {
  const t = ordersCopy[lang];
  const timeline =
    order.timeline && order.timeline.length > 0
      ? buildApiOrderTimeline(lang, order.timeline, order.status)
      : buildOrderTimeline(lang, {
          status: order.status,
          fulfilment: order.fulfilment,
          history: order.history,
        });

  return (
    <Card>
      <h2 className="display mb-s16 text-web-xl text-ink">
        {t.sections.timeline}
      </h2>
      <StatusTimeline steps={timeline.steps} current={timeline.current} />
    </Card>
  );
}
