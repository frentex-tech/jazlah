"use client";
import { Badge } from "@jazlah/ui";
import { StorefrontIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";
import { OrderProgress } from "./OrderProgress";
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
    <div className="order-head">
      <div className="flex flex-wrap items-start justify-between gap-s12">
        <div className="min-w-0">
          <h2 className="display text-web-2xl md:text-web-3xl leading-heading">
            {t.orderNumber(order.number)}
          </h2>
          <p className="mt-s8 flex items-center gap-s8">
            <StorefrontIcon aria-hidden size={20} className="shrink-0 text-gold-bright" />
            {text(order.vendor.name, lang)}
          </p>
        </div>
        <Badge tone={statusBadgeTone(order.status)}>
          {statusLabel(lang, order.status)}
        </Badge>
      </div>
      <OrderProgress status={order.status} />
      {order.cancelReason && (
        <p className="rounded-control bg-primary-soft p-s12 text-web-sm text-danger">
          {t.cancelReasonLabel}: {order.cancelReason}
        </p>
      )}
    </div>
  );
}
