"use client";
import { Badge, Button, Card, Link, PriceTag } from "@jazlah/ui";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { paymentMethodLabel, type Order } from "@/features/checkout/helpers";
import { SupportContacts } from "@/features/settings/SupportContacts";
import { ordersCopy } from "@/content/orders";
import { CONTACT_EMAIL, type Locale } from "@/site";
import {
  refundDestinationLabel,
  refundStatusBadgeTone,
  refundStatusLabel,
} from "./status";

export function OrderPaymentCard({
  lang,
  order,
  canCancel,
  cancelNotAllowed,
  onOpenCancel,
}: {
  lang: Locale;
  order: Order;
  canCancel: boolean;
  cancelNotAllowed: boolean;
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
            {paymentMethodLabel(
              lang,
              order.paymentMethod,
              order.payment.cardLast4,
            )}
          </dd>
        </div>
        <div className="flex justify-between gap-s8">
          <dt className="text-ink-2">{t.paymentStatusLabel}</dt>
          <dd className="font-semibold text-ink">{paymentStatusText}</dd>
        </div>
        {order.payment.walletPaidHalalas > 0 && (
          <div className="flex justify-between gap-s8">
            <dt className="text-ink-2">{t.walletPaidLabel}</dt>
            <dd className="font-semibold text-ink">
              <PriceTag lang={lang} halalas={order.payment.walletPaidHalalas} />
            </dd>
          </div>
        )}
        {order.payment.cardOrCashPaidHalalas > 0 && (
          <div className="flex justify-between gap-s8">
            <dt className="text-ink-2">{t.cardOrCashPaidLabel}</dt>
            <dd className="font-semibold text-ink">
              <PriceTag
                lang={lang}
                halalas={order.payment.cardOrCashPaidHalalas}
              />
            </dd>
          </div>
        )}
        {order.payment.walletGivenBackHalalas > 0 && (
          <div className="flex justify-between gap-s8">
            <dt className="text-ink-2">{t.walletGivenBackLabel}</dt>
            <dd className="font-semibold text-success">
              <PriceTag
                lang={lang}
                halalas={order.payment.walletGivenBackHalalas}
              />
            </dd>
          </div>
        )}
      </dl>

      {order.refunds.length > 0 && (
        <div className="mt-s16 border-t border-border pt-s12">
          <h3 className="mb-s8 text-web-sm font-bold text-ink">
            {t.refunds.title}
          </h3>
          <ul className="grid gap-s8">
            {order.refunds.map((refund) => (
              <li
                key={refund.id}
                className="rounded-control border border-border bg-surface-muted p-s10 text-web-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-s8">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      <PriceTag lang={lang} halalas={refund.amountHalalas} />
                    </p>
                    <p className="text-web-xs text-ink-2">
                      {refundDestinationLabel(lang, refund.destination)}
                    </p>
                  </div>
                  <Badge tone={refundStatusBadgeTone(refund.status)}>
                    {refundStatusLabel(lang, refund.status)}
                  </Badge>
                </div>
                {refund.status === "pending" &&
                  refund.destination === "original" && (
                    <p className="mt-s6 text-web-xs text-ink-2">
                      {t.refunds.pendingCardNote}
                    </p>
                  )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {cancelNotAllowed && (
        <div
          role="alert"
          className="mt-s16 rounded-control border border-danger/30 bg-primary-soft p-s12 text-web-sm text-danger"
        >
          <p>{t.cancel.notAllowed}</p>
          <p className="mt-s6 text-ink-2">
            <Link
              className="text-ink underline"
              href={"mailto:" + CONTACT_EMAIL}
            >
              {CONTACT_EMAIL}
            </Link>
            <SupportContacts lang={lang} variant="inline" />
          </p>
        </div>
      )}

      {canCancel && !cancelNotAllowed && (
        <div className="mt-s16 border-t border-border pt-s12">
          <Button className={BUTTON_QUIET} onClick={onOpenCancel}>
            {t.cancel.button}
          </Button>
        </div>
      )}
    </Card>
  );
}
