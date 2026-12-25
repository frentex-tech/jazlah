"use client";

import { checkoutCopy } from "@/content/checkout";
import type { Locale } from "@/site";
import { BuySteps } from "./Steps";

export function CheckoutHeading({
  lang,
  vendorName,
}: {
  lang: Locale;
  vendorName?: string;
}) {
  const t = checkoutCopy[lang];
  return (
    <div className="mb-s24 flex flex-wrap-reverse items-center justify-between gap-x-s32 gap-y-s16 md:mb-s32">
      <div>
        <h1 className="display text-web-4xl text-ink">{t.title}</h1>
        {vendorName && <p className="mt-s4 text-ink-2">{t.vendor(vendorName)}</p>}
      </div>
      <BuySteps lang={lang} current={2} />
    </div>
  );
}
