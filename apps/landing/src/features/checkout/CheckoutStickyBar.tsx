"use client";

import { Button, PriceTag, StickyActionBar } from "@jazlah/ui";
import { BUTTON } from "@/components/catalog/StatePanel";
import { checkoutCopy } from "@/content/checkout";
import type { Locale } from "@/site";

export function CheckoutStickyBar({
  lang,
  totalHalalas,
  missing,
  placing,
  redirecting,
  ready,
  onPlaceOrder,
}: {
  lang: Locale;
  totalHalalas: number;
  missing: string | null;
  placing: boolean;
  redirecting: boolean;
  ready: boolean;
  onPlaceOrder: () => void;
}) {
  const t = checkoutCopy[lang];
  const stickyStatus = placing
    ? t.action.placing
    : redirecting
      ? t.action.redirecting
      : missing;

  return (
    <div data-sticky-bar className="fixed inset-x-0 bottom-0 z-20 md:hidden">
      <StickyActionBar>
        <div className="flex items-center justify-between gap-s12">
          <div className="min-w-0">
            <p className="text-web-xs text-ink-2">{t.action.total}</p>
            <p
              className="display text-web-xl text-ink"
              data-testid="checkout-sticky-total"
            >
              <PriceTag halalas={totalHalalas} lang={lang} />
            </p>
            {stickyStatus && (
              <p
                id="checkout-missing-mobile"
                className={
                  placing || redirecting
                    ? "text-web-xs text-ink-2"
                    : "text-web-xs font-medium text-danger"
                }
              >
                {stickyStatus}
              </p>
            )}
          </div>
          <Button
            type="button"
            loading={placing || redirecting}
            disabled={!ready}
            aria-describedby={
              stickyStatus ? "checkout-missing-mobile" : undefined
            }
            className={`${BUTTON} shrink-0 px-s20 py-s10`}
            onClick={onPlaceOrder}
          >
            {redirecting ? t.action.redirecting : t.action.place}
          </Button>
        </div>
      </StickyActionBar>
    </div>
  );
}
