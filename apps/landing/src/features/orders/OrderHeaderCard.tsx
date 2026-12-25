"use client";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";
import { OrderTrack } from "./OrderTrack";
import { cancelReasonText } from "./status";

export function OrderHeaderCard({ lang, order }: { lang: Locale; order: Order }) {
  const reason = cancelReasonText(lang, order.cancelReason);
  return (
    <OrderTrack lang={lang} order={order}>
      {reason && (
        <p className="rounded-control bg-primary-soft p-s12 text-web-sm text-danger">
          {ordersCopy[lang].cancelReasonLabel}: {reason}
        </p>
      )}
    </OrderTrack>
  );
}
