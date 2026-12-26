"use client";

import { Badge, Button, Card, PriceTag } from "@jazlah/ui";
import { formatNumber, sar as formatMoney, weight } from "@jazlah/ui/format";
import { text } from "@/catalog";
import { ProductImage } from "@/components/catalog/ProductImage";
import { BUTTON } from "@/components/catalog/StatePanel";
import { checkoutCopy } from "@/content/checkout";
import { cookingCopy } from "@/content/cooking";
import { products } from "@/content/products";
import type { Locale } from "@/site";
import type { Cart } from "./helpers";
import type { CheckoutTotals } from "./totals";

export function OrderSummary({
  lang,
  cart,
  totals,
  minShortfall,
  hasUnavailable,
  placeError,
  missing,
  placing,
  redirecting,
  ready,
  onPlaceOrder,
}: {
  lang: Locale;
  cart: Cart;
  totals: CheckoutTotals;
  minShortfall: number;
  hasUnavailable: boolean;
  placeError: string | null;
  missing: string | null;
  placing: boolean;
  redirecting: boolean;
  ready: boolean;
  onPlaceOrder: () => void;
}) {
  const t = checkoutCopy[lang];
  const pt = products[lang];
  const showDesktopMissing = missing && !placing && !redirecting;
  const displayVat =
    totals.pointsDiscountHalalas > 0 ? totals.vatHalalas : cart.vatHalalas;

  return (
    <div className="grid gap-s16 lg:sticky lg:top-anchor-lg">
      <Card>
        <h2 className="display text-web-2xl text-ink">{t.review.title}</h2>
        <ul className="mt-s12 grid gap-s12 border-b border-border pb-s16">
          {cart.lines.map((line) => {
            const name = text(line.name, lang);
            const sizeText = [
              text(line.size.tag, lang),
              line.size.approxWeightGrams
                ? weight(line.size.approxWeightGrams, pt)
                : "",
            ]
              .filter(Boolean)
              .join(" · ");
            const cutText = line.cutting ? text(line.cutting.name, lang) : null;
            const packText = line.packaging
              ? pt.packaging[line.packaging]
              : null;
            const cookText = line.cook
              ? `${cookingCopy[lang].lineLabel}: ${text(line.cook.name, lang)}`
              : null;
            const exclusions = line.exclusions
              .map((e) => text(e.name, lang))
              .join(lang === "ar" ? "، " : ", ");
            return (
              <li key={line.id} className="flex gap-s12">
                <div className="h-s64 w-s64 shrink-0 overflow-hidden rounded-control bg-surface-muted">
                  <ProductImage src={line.imageUrl} alt={name} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-s8">
                    <p className="font-medium text-ink">
                      {name}{" "}
                      <span className="text-web-sm text-ink-2">
                        × {line.quantity}
                      </span>
                    </p>
                    <p className="shrink-0 text-web-sm font-medium text-ink">
                      <PriceTag halalas={line.totalHalalas} lang={lang} />
                    </p>
                  </div>
                  {(sizeText || cutText || packText || cookText) && (
                    <p className="mt-s4 text-web-xs text-ink-2">
                      {[sizeText, cutText, packText, cookText]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {exclusions && (
                    <p className="mt-s4 text-web-xs text-ink-2">
                      {t.review.without}: {exclusions}
                    </p>
                  )}
                  {line.notes && (
                    <p className="mt-s4 text-web-xs text-ink-2">
                      {t.review.note}: {line.notes}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <dl className="mt-s16 grid gap-s8 text-web-sm">
          <div className="flex items-center justify-between gap-s12">
            <dt className="text-ink-2">{t.review.subtotal}</dt>
            <dd
              className="font-medium text-ink"
              data-testid="checkout-subtotal"
            >
              <PriceTag halalas={cart.subtotalHalalas} lang={lang} />
            </dd>
          </div>
          {cart.discountHalalas > 0 && (
            <div className="flex items-center justify-between gap-s12 text-ink">
              <dt className="flex items-center gap-s8">
                {t.review.discount}
                {cart.coupon && <Badge>{cart.coupon.code}</Badge>}
              </dt>
              <dd className="font-medium">
                − <PriceTag halalas={cart.discountHalalas} lang={lang} />
              </dd>
            </div>
          )}
          {totals.pointsDiscountHalalas > 0 && (
            <div
              className="flex items-center justify-between gap-s12 text-ink"
              data-testid="checkout-points-discount"
            >
              <dt className="text-ink-2">
                {t.review.pointsLine(formatNumber(totals.pointsToRedeem))}
              </dt>
              <dd className="font-medium">
                − <PriceTag halalas={totals.pointsDiscountHalalas} lang={lang} />
              </dd>
            </div>
          )}
          {cart.deliveryFeeHalalas > 0 && (
            <div className="flex items-center justify-between gap-s12">
              <dt className="text-ink-2">{t.review.deliveryFee}</dt>
              <dd
                className="font-medium text-ink"
                data-testid="checkout-delivery-fee"
              >
                <PriceTag halalas={cart.deliveryFeeHalalas} lang={lang} />
              </dd>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-s12 border-t border-border pt-s12">
            <dt className="font-bold text-ink">{t.review.total}</dt>
            <dd
              className="display text-web-2xl text-ink"
              data-testid="checkout-total"
            >
              <PriceTag halalas={totals.totalAfterPointsHalalas} lang={lang} />
            </dd>
          </div>
          {totals.walletPaidHalalas > 0 && (
            <>
              <div
                className="flex items-center justify-between gap-s12"
                data-testid="checkout-wallet-paid"
              >
                <dt className="text-ink-2">{t.review.walletLine}</dt>
                <dd className="font-medium text-ink">
                  − <PriceTag halalas={totals.walletPaidHalalas} lang={lang} />
                </dd>
              </div>
              <div
                className="flex items-center justify-between gap-s12"
                data-testid="checkout-remaining"
              >
                <dt className="text-ink-2">{t.review.remainingLine}</dt>
                <dd className="font-medium text-ink">
                  <PriceTag halalas={totals.remainingHalalas} lang={lang} />
                </dd>
              </div>
            </>
          )}
        </dl>
        <p className="mt-s8 text-web-xs text-ink-2">
          {t.review.vatNote(formatMoney(displayVat, lang))}
        </p>
        {minShortfall > 0 && (
          <p
            role="status"
            className="mt-s12 rounded-control bg-surface-muted p-s12 text-web-sm font-medium text-ink"
          >
            {t.review.minShortfall(formatMoney(minShortfall, lang))}
          </p>
        )}
        {hasUnavailable && (
          <p
            role="alert"
            className="mt-s12 text-web-sm font-medium text-danger"
          >
            {t.review.unavailable}
          </p>
        )}
        {placeError && (
          <p
            role="alert"
            className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-web-sm text-danger"
          >
            {placeError}
          </p>
        )}
        <div className="mt-s20 hidden md:block">
          {showDesktopMissing && (
            <p
              id="checkout-missing-desktop"
              className="mb-s8 text-web-sm font-medium text-ink-2"
            >
              {missing}
            </p>
          )}
          <Button
            type="button"
            loading={placing || redirecting}
            disabled={!ready}
            aria-describedby={
              showDesktopMissing ? "checkout-missing-desktop" : undefined
            }
            className={`${BUTTON} w-full py-s12 text-center text-web-lg`}
            onClick={onPlaceOrder}
          >
            {redirecting ? t.action.redirecting : t.action.place}
          </Button>
        </div>
      </Card>
    </div>
  );
}
