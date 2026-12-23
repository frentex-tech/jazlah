"use client";
import { Card } from "@jazlah/ui";
import { text } from "@/catalog";
import {
  formatDay,
  formatWindow,
  orderAddressLine,
  type Order,
} from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";

export function OrderDeliveryCard({
  lang,
  order,
}: {
  lang: Locale;
  order: Order;
}) {
  const t = ordersCopy[lang];
  const slot = order.window ?? order.pickupPoint?.hours ?? null;

  return (
    <Card>
      <h2 className="display mb-s16 text-web-xl text-ink">
        {t.sections.delivery}
      </h2>
      <div className="grid gap-s12 sm:grid-cols-2">
        <div>
          <p className="text-web-xs text-ink-2">
            {order.fulfilment === "pickup" ? t.pickupLabel : t.deliveryLabel}
          </p>
          <p className="mt-s4 font-semibold text-ink">
            {formatDay(lang, order.fulfilmentDate)}
          </p>
          {slot && (
            <p className="mt-s4 text-web-sm text-ink-2">
              {formatWindow(lang, slot)}
            </p>
          )}
        </div>
        <div>
          <p className="text-web-xs text-ink-2">
            {order.address ? t.addressLabel : t.pickupPointLabel}
          </p>
          {order.address ? (
            <p className="mt-s4 text-web-sm text-ink">
              {orderAddressLine(order.address, lang)}
            </p>
          ) : (
            order.pickupPoint && (
              <div className="mt-s4 text-web-sm text-ink">
                <p className="font-semibold">
                  {text(order.pickupPoint.name, lang)}
                </p>
                <p className="text-ink-2">
                  {text(order.pickupPoint.address, lang)}
                </p>
              </div>
            )
          )}
        </div>
      </div>
      {order.notes && (
        <p className="mt-s12 border-t border-border pt-s12 text-web-sm text-ink-2">
          {t.notesLabel}: {order.notes}
        </p>
      )}
    </Card>
  );
}
