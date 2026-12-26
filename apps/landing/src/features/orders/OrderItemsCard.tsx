"use client";
import { Card, PriceTag } from "@jazlah/ui";
import { text } from "@/catalog";
import { ProductImage } from "@/components/catalog/ProductImage";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import { cookingCopy } from "@/content/cooking";
import type { Locale } from "@/site";

export function OrderItemsCard({
  lang,
  order,
}: {
  lang: Locale;
  order: Order;
}) {
  const t = ordersCopy[lang];
  return (
    <Card>
      <h2 className="display mb-s16 text-web-xl text-ink">
        {t.sections.items}
      </h2>
      <div className="grid gap-s12">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-s12 border-b border-border pb-s12 last:border-b-0 last:pb-0"
          >
            <div className="size-s56 shrink-0 overflow-hidden rounded-control border border-border bg-surface-muted">
              <ProductImage
                src={item.imageUrl ?? null}
                alt={text(item.name, lang)}
                className="size-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-s8">
                <p className="font-semibold text-ink">
                  {text(item.name, lang)}
                </p>
                <span className="font-semibold text-ink">
                  <PriceTag lang={lang} halalas={item.totalHalalas} />
                </span>
              </div>
              <p className="mt-s4 text-web-xs text-ink-2">
                {t.itemOptions.qty(item.quantity)}
              </p>
              <div className="mt-s4 flex flex-wrap gap-x-s12 gap-y-s4 text-web-xs text-ink-2">
                {item.size.tag && (
                  <span>
                    {t.itemOptions.size}: {text(item.size.tag, lang)}
                  </span>
                )}
                {item.cutting && (
                  <span>
                    {t.itemOptions.cutting}: {text(item.cutting.name, lang)}
                  </span>
                )}
                {item.packaging && (
                  <span>
                    {t.itemOptions.packaging}:{" "}
                    {t.packaging[item.packaging] ?? item.packaging}
                  </span>
                )}
                {item.cook && (
                  <span>
                    {cookingCopy[lang].lineLabel}: {text(item.cook.name, lang)}
                  </span>
                )}
                {item.exclusions.length > 0 && (
                  <span>
                    {t.itemOptions.without}:{" "}
                    {item.exclusions
                      .map((e) => text(e.name, lang))
                      .join(lang === "ar" ? "، " : ", ")}
                  </span>
                )}
              </div>
              {item.notes && (
                <p className="mt-s4 text-web-xs text-ink-2">
                  {t.itemOptions.note}: {item.notes}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
