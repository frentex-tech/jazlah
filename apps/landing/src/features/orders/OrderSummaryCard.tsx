"use client";
import { Card, Link, PriceTag } from "@jazlah/ui";
import type { Order } from "@/features/checkout/helpers";
import { useFeature } from "@/features/settings/useFeatures";
import { ordersCopy } from "@/content/orders";
import { url, type Locale } from "@/site";

export function OrderSummaryCard({
  lang,
  order,
}: {
  lang: Locale;
  order: Order;
}) {
  const t = ordersCopy[lang];
  const visitsOn = useFeature("visits") === true;
  const depositHalalas = order.depositHalalas ?? 0;
  const visitFeeCreditHalalas = order.visitFeeCreditHalalas ?? 0;
  return (
    <Card>
      <h2 className="display mb-s12 text-web-xl text-ink">
        {t.sections.summary}
      </h2>
      <dl className="grid gap-s8 text-web-sm">
        <div className="flex justify-between gap-s8">
          <dt className="text-ink-2">{t.summary.subtotal}</dt>
          <dd className="font-semibold text-ink">
            <PriceTag lang={lang} halalas={order.subtotalHalalas} />
          </dd>
        </div>
        {order.discountHalalas > 0 && (
          <div className="flex justify-between gap-s8">
            <dt className="text-ink-2">{t.summary.discount}</dt>
            <dd className="font-semibold text-success">
              -<PriceTag lang={lang} halalas={order.discountHalalas} />
            </dd>
          </div>
        )}
        {order.pointsDiscountHalalas > 0 && (
          <div className="flex justify-between gap-s8">
            <dt className="text-ink-2">{t.summary.points}</dt>
            <dd className="font-semibold text-success">
              -<PriceTag lang={lang} halalas={order.pointsDiscountHalalas} />
            </dd>
          </div>
        )}
        {depositHalalas > 0 && (
          <div className="flex justify-between gap-s8">
            <dt className="text-ink-2">{t.summary.deposit}</dt>
            <dd className="font-semibold text-success">
              -<PriceTag lang={lang} halalas={depositHalalas} />
            </dd>
          </div>
        )}
        {visitFeeCreditHalalas > 0 && (
          <div className="flex justify-between gap-s8">
            <dt className="text-ink-2">{t.summary.visitFeeCredit}</dt>
            <dd className="font-semibold text-success">
              -<PriceTag lang={lang} halalas={visitFeeCreditHalalas} />
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-s8">
          <dt className="text-ink-2">{t.summary.delivery}</dt>
          <dd className="font-semibold text-ink">
            {order.deliveryFeeHalalas > 0 ? (
              <PriceTag lang={lang} halalas={order.deliveryFeeHalalas} />
            ) : (
              t.summary.free
            )}
          </dd>
        </div>
        <div className="flex justify-between gap-s8 border-t border-border pt-s8 font-bold text-ink">
          <dt>{t.summary.total}</dt>
          <dd>
            <PriceTag lang={lang} halalas={order.totalHalalas} />
          </dd>
        </div>
      </dl>
      <p className="mt-s8 text-web-xs text-ink-2">
        {t.summary.vat} (<PriceTag lang={lang} halalas={order.vatHalalas} />)
      </p>
      {visitsOn && order.reservedAnimalId && (
        <div className="mt-s12 border-t border-border pt-s12">
          <Link
            href={url(lang, `animals/${order.reservedAnimalId}/`)}
            className="text-web-sm font-semibold text-primary hover:underline"
          >
            {t.summary.viewAnimal}
          </Link>
        </div>
      )}
    </Card>
  );
}
