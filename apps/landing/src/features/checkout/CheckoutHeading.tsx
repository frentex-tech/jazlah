"use client";

import { Link } from "@jazlah/ui";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { checkoutCopy } from "@/content/checkout";
import { url, type Locale } from "@/site";

export function CheckoutHeading({
  lang,
  vendorName,
}: {
  lang: Locale;
  vendorName?: string;
}) {
  const t = checkoutCopy[lang];
  return (
    <div className="mb-s24 flex flex-wrap items-end justify-between gap-s12">
      <div>
        <h1 className="display text-web-4xl text-ink">{t.title}</h1>
        <p className="mt-s8 text-ink-2">{t.subtitle}</p>
        {vendorName && (
          <p className="mt-s4 text-web-sm font-medium text-ink-2">
            {t.vendor(vendorName)}
          </p>
        )}
      </div>
      <Link href={url(lang, "cart/")} className={BUTTON_QUIET}>
        {t.backToCart}
      </Link>
    </div>
  );
}
