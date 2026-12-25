"use client";
import { Card, Link } from "@jazlah/ui";
import { PhoneIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import {
  formatDay,
  formatWindow,
  orderAddressLine,
  type Order,
} from "@/features/checkout/helpers";
import { adhaCopy } from "@/content/adha";
import { ordersCopy } from "@/content/orders";
import { formatRiyadhDateTime } from "@/features/shared/display";
import type { Locale } from "@/site";

export function OrderDeliveryCard({
  lang,
  order,
}: {
  lang: Locale;
  order: Order;
}) {
  const t = ordersCopy[lang];
  const at = adhaCopy[lang];
  const slot = order.adha
    ? { start: order.adha.slotStart, end: order.adha.slotEnd }
    : (order.window ?? order.pickupPoint?.hours ?? null);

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
              {order.adha ? `${at.order.slotLabel}: ` : ""}
              {formatWindow(lang, slot)}
            </p>
          )}
          {order.adha?.cancelUntil && (
            <p className="mt-s6 text-web-xs text-ink-2">
              {at.order.cancelUntil(formatRiyadhDateTime(lang, order.adha.cancelUntil))}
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
      {order.courier && (
        <div className="mt-s12 flex flex-wrap items-center justify-between gap-s12 border-t border-border pt-s12">
          <div className="min-w-0">
            <p className="text-web-xs text-ink-2">{t.courierLabel}</p>
            <p className="mt-s4 font-semibold text-ink">{order.courier.name}</p>
          </div>
          <Link
            className={`${BUTTON_QUIET} inline-flex items-center gap-s8`}
            href={`tel:${order.courier.phone.replace(/\s+/g, "")}`}
          >
            <PhoneIcon aria-hidden="true" size={18} />
            <span>{t.callCourier}</span>
          </Link>
        </div>
      )}
      {order.notes && (
        <p className="mt-s12 border-t border-border pt-s12 text-web-sm text-ink-2">
          {t.notesLabel}: {order.notes}
        </p>
      )}
    </Card>
  );
}
