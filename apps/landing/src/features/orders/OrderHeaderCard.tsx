"use client";
import { Badge, Card } from "@jazlah/ui";
import { text } from "@/catalog";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";
import { statusBadgeTone, statusLabel } from "./status";

export function OrderHeaderCard({
  lang,
  order,
}: {
  lang: Locale;
  order: Order;
}) {
  const t = ordersCopy[lang];
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <div>
          <h2 className="display text-web-2xl text-ink">
            {t.orderNumber(order.number)}
          </h2>
          <p className="mt-s4 text-web-sm text-ink-2">
            {text(order.vendor.name, lang)}
          </p>
        </div>
        <Badge tone={statusBadgeTone(order.status)}>
          {statusLabel(lang, order.status)}
        </Badge>
      </div>
      {order.cancelReason && (
        <p className="mt-s12 rounded-control bg-primary-soft p-s12 text-web-sm text-danger">
          {t.cancelReasonLabel}: {order.cancelReason}
        </p>
      )}
    </Card>
  );
}
