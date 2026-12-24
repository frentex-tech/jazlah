"use client";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";
import { OrderTrack } from "./OrderTrack";

export function OrderHeaderCard({ lang, order }: { lang: Locale; order: Order }) {
  return (
    <OrderTrack lang={lang} order={order}>
      {order.cancelReason && (
        <p className="rounded-control bg-primary-soft p-s12 text-web-sm text-danger">
          {ordersCopy[lang].cancelReasonLabel}: {order.cancelReason}
        </p>
      )}
    </OrderTrack>
  );
}
