"use client";
import { Button, Card } from "@jazlah/ui";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { paymentMethodLabel, type Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";

export function OrderPaymentCard({
  lang,
  order,
  onOpenCancel,
}: {
  lang: Locale;
  order: Order;
  onOpenCancel: () => void;
}) {
  const t = ordersCopy[lang];
  const paymentStatusText =
    order.payment.status !== null
      ? (t.paymentStatuses[order.payment.status] ?? order.payment.status)
      : t.paymentStatuses.cod;

  return (
    <Card>
      <h2 className="display mb-s12 text-web-xl text-ink">
        {t.sections.payment}
      </h2>
      <dl className="grid gap-s8 text-web-sm">
        <div className="flex justify-between gap-s8">
          <dt className="text-ink-2">{t.paymentMethodLabel}</dt>
          <dd className="font-semibold text-ink">
            {paymentMethodLabel(lang, order.paymentMethod)}
          </dd>
        </div>
        <div className="flex justify-between gap-s8">
          <dt className="text-ink-2">{t.paymentStatusLabel}</dt>
          <dd className="font-semibold text-ink">{paymentStatusText}</dd>
        </div>
      </dl>
      {order.canCancel && (
        <div className="mt-s16 border-t border-border pt-s12">
          <Button className={BUTTON_QUIET} onClick={onOpenCancel}>
            {t.cancel.button}
          </Button>
        </div>
      )}
    </Card>
  );
}
