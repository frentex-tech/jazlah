"use client";
import { Card, Link } from "@jazlah/ui";
import { BUTTON } from "@/components/catalog/StatePanel";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import { url, type Locale } from "@/site";

export function OrderRetryPaymentCard({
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
        <p className="text-web-sm text-ink">{t.retryPaymentHint}</p>
        <Link
          className={BUTTON}
          href={
            url(lang, "checkout/result/") +
            "?orderId=" +
            encodeURIComponent(order.id)
          }
        >
          {t.retryPayment}
        </Link>
      </div>
    </Card>
  );
}
