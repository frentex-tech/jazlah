import type { ReactNode } from "react";
import { CheckIcon, StorefrontIcon } from "@jazlah/icons";
import { Badge } from "@jazlah/ui";
import { text } from "@/catalog";
import { cookingCopy } from "@/content/cooking";
import { ordersCopy } from "@/content/orders";
import { formatDay, formatWindow, type Order } from "@/features/checkout/helpers";
import { formatRiyadhDateTime } from "@/features/shared/display";
import type { Locale } from "@/site";
import { statusBadgeTone, statusLabel, trackStage } from "./status";

/** Where an order is now, in words and on a line of five stops. */
export function OrderTrack({
  lang,
  order,
  children,
}: {
  lang: Locale;
  order: Pick<Order, "number" | "status" | "fulfilment" | "fulfilmentDate"> & {
    vendor: Pick<Order["vendor"], "name">;
    window?: Order["window"];
    cookingJob?: Order["cookingJob"];
  };
  children?: ReactNode;
}) {
  const t = ordersCopy[lang];
  const kt = cookingCopy[lang];
  const pickup = order.fulfilment === "pickup";
  const stage = trackStage(order.status, pickup);
  const stops = pickup ? t.track.pickupStops : t.track.stops;
  const cookingJob = order.cookingJob ?? null;
  const cookingCurrentIndex = cookingJob
    ? cookingJob.stages.findIndex((s) => s.stage === cookingJob.stage)
    : -1;
  return (
    <section className="order-head">
      <div className="flex flex-wrap items-start justify-between gap-s12">
        <div className="min-w-0">
          <h2 className="display text-web-2xl leading-heading md:text-web-3xl">{t.orderNumber(order.number)}</h2>
          <p className="mt-s8 flex items-center gap-s8">
            <StorefrontIcon aria-hidden size={20} className="shrink-0 text-gold-bright" />
            {text(order.vendor.name, lang)}
          </p>
          {cookingJob?.kitchenName && (
            <p className="mt-s4 text-web-sm text-white/85">
              {kt.order.kitchen}:{" "}
              <span className="font-semibold text-white">
                {text(cookingJob.kitchenName, lang)}
              </span>
            </p>
          )}
        </div>
        <Badge tone={statusBadgeTone(order.status)}>{statusLabel(lang, order.status)}</Badge>
      </div>
      <p className="max-w-s62ch md:text-web-lg">{t.track.now(order.status, pickup)}</p>
      {stage !== undefined && cookingJob ? (
        <ol className="track" aria-label={kt.order.heading}>
          {cookingJob.stages.map((s, i) => {
            const done =
              order.status === "delivered" ||
              (cookingCurrentIndex >= 0 && i < cookingCurrentIndex);
            const now = !done && i === cookingCurrentIndex;
            const state = done ? "done" : now ? "now" : "next";
            const label = kt.order.stages[s.stage] ?? s.stage;
            return (
              <li key={s.stage} data-state={state} aria-current={now ? "step" : undefined}>
                <span aria-hidden className="track-dot">
                  {state === "done" && <CheckIcon size={16} weight="bold" />}
                </span>
                <span className="flex flex-col">
                  <span>{label}</span>
                  {s.at && (
                    <span className="text-web-xs text-white/80">
                      {formatRiyadhDateTime(lang, s.at)}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        stage !== undefined && (
          <ol className="track">
            {stops.map((stop, i) => {
              const state = i + 1 < stage || stage === stops.length ? "done" : i + 1 === stage ? "now" : "next";
              return (
                <li key={stop} data-state={state} aria-current={state === "now" ? "step" : undefined}>
                  <span aria-hidden className="track-dot">
                    {state === "done" && <CheckIcon size={16} weight="bold" />}
                  </span>
                  {stop}
                </li>
              );
            })}
          </ol>
        )
      )}
      {stage !== undefined && stage < stops.length && (
        <p className="text-web-sm text-white/85">
          {pickup ? t.pickupLabel : t.deliveryLabel}:{" "}
          <span className="font-semibold text-white">
            {formatDay(lang, order.fulfilmentDate)}
            {order.window && (lang === "ar" ? "، " : ", ") + formatWindow(lang, order.window)}
          </span>
        </p>
      )}
      {children}
    </section>
  );
}
