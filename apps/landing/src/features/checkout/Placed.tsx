"use client";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, Button, Link, PriceTag, Skeleton } from "@jazlah/ui";
import { CheckCircleIcon } from "@jazlah/icons";
import { Guard } from "@/features/customer/session";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { url, CONTACT_EMAIL, type Locale } from "@/site";
import { checkoutCopy } from "@/content/checkout";
import { text } from "@/catalog";
import { OrderId } from "@/features/orders/OrderId";
import { useNumberInAddress } from "@/features/shared/RecordId";
import { accepted, Missing, useOrder } from "./Result";
import {
  formatDay,
  formatWindow,
  orderAddressLine,
  paymentMethodLabel,
  isNotFound,
  isUuid,
  errorText,
} from "./helpers";

type Props = { lang: Locale; id: string };
export function Placed(props: Props) {
  return <Guard lang={props.lang}>{() => (
        <OrderId lang={props.lang} value={props.id}>
          {(id) => <Receipt lang={props.lang} id={id} />}
        </OrderId>
      )}</Guard>;
}
function Receipt({ lang, id }: Props) {
  const t = checkoutCopy[lang].placed;
  const queryClient = useQueryClient();
  const { data: o, error, refetch } = useOrder(id);
  useNumberInAddress(id, o && accepted(o) ? o.number : undefined);
  useEffect(() => {
    if (!o) return;
    if (!accepted(o)) {
      location.replace(
        url(lang, "checkout/result/") + "?orderId=" + encodeURIComponent(id),
      );
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    void queryClient.invalidateQueries({ queryKey: ["points"] });
  }, [o, lang, id, queryClient]);
  if (!isUuid(id) || isNotFound(error)) return <Missing lang={lang} />;
  if (error)
    return (
      <Card>
        <p role="alert">{errorText(lang, error)}</p>
        <Button onClick={() => void refetch()}>
          {checkoutCopy[lang].retry}
        </Button>
      </Card>
    );
  if (!o || !accepted(o)) return <Skeleton />;
  const slot = o.window ?? o.pickupPoint?.hours;
  return (
    <div className="grid gap-s16">
      <Card>
        <div className="mb-s16 flex items-center gap-s16 border-b border-border pb-s16">
          <CheckCircleIcon aria-hidden size={56} weight="fill" className="shrink-0 text-success" />
          <div>
            <h2 className="display text-web-3xl leading-heading text-ink">{t.title}</h2>
            <p className="mt-s4 font-bold text-primary">{t.number(o.number)}</p>
          </div>
        </div>
        <p>{o.status === "new" ? t.codReview : t.confirmed}</p>
        <div className="mt-s16 grid gap-s12 border-t border-border/40 pt-s16 sm:grid-cols-2">
          <div>
            <h3 className="font-bold">
              {o.fulfilment === "pickup" ? t.pickup : t.delivery}
            </h3>
            <p>{formatDay(lang, o.fulfilmentDate)}</p>
            {slot && <p>{formatWindow(lang, slot)}</p>}
          </div>
          <div>
            <h3 className="font-bold">
              {o.address ? t.address : t.pickupPoint}
            </h3>
            {o.address
              ? orderAddressLine(o.address, lang)
              : o.pickupPoint && (
                  <>
                    <p>{text(o.pickupPoint.name, lang)}</p>
                    <p>{text(o.pickupPoint.address, lang)}</p>
                  </>
                )}
          </div>
        </div>
      </Card>
      <Card>
        <h2 className="display text-web-xl text-ink">{t.itemsTitle}</h2>
        {o.items.map((i) => (
          <div
            key={i.id}
            className="flex flex-wrap justify-between gap-s8 border-b border-border/40 py-s12"
          >
            <span>
              {text(i.name, lang)} × {i.quantity}
            </span>
            <PriceTag lang={lang} halalas={i.totalHalalas} />
          </div>
        ))}
        <p className="my-s12">
          {t.payment} · {paymentMethodLabel(lang, o.paymentMethod)}
        </p>
        <div className="flex justify-between font-bold">
          <span>{t.total}</span>
          <PriceTag lang={lang} halalas={o.totalHalalas} />
        </div>
      </Card>
      <p>
        {t.supportHint}{" "}
        <Link className="text-ink underline" href={"mailto:" + CONTACT_EMAIL}>
          {CONTACT_EMAIL}
        </Link>
      </p>
      <div className="flex flex-wrap gap-s12">
        <Link className={BUTTON} href={url(lang, `orders/${o.number}/`)}>
          {t.track}
        </Link>
        <Link className={BUTTON_QUIET} href={url(lang, "products/")}>
          {t.continue}
        </Link>
      </div>
    </div>
  );
}
