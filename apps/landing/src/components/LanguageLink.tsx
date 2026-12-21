"use client";
import { Link } from "@jazlah/ui";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { destination } from "@/features/customer/navigation";
import { common } from "@/content/common";
import type { Locale } from "@/site";

function Destination({ lang }: { lang: Locale }) {
  const other = lang === "ar" ? "en" : "ar";
  const pathname = usePathname();
  const params = useSearchParams();
  const query = new URLSearchParams();
  const keys = pathname.endsWith("/products/item/")
    ? ["id"]
    : pathname.endsWith("/products/")
      ? ["category", "vendor", "q"]
      : pathname.endsWith("/checkout/result/")
        ? ["orderId"]
        : [];
  if (pathname.endsWith("/login/") && params.has("next")) {
    const next = destination(lang, params.get("next"));
    query.set("next", "/" + other + next.slice(3));
  }
  for (const key of keys) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  const target = pathname.replace(/^\/(ar|en)(?=\/)/, "/" + other);
  return (
    <Link
      data-lang-switch
      href={target + (query.size ? "?" + query : "")}
      hrefLang={other}
      lang={other}
      title={common[lang].switchLang}
      className="inline-flex min-h-touch min-w-touch items-center justify-center text-web-sm font-semibold hover:underline"
    >
      {common[lang].switchLabel}
    </Link>
  );
}
export function LanguageLink({ lang }: { lang: Locale }) {
  return (
    <Suspense
      fallback={
        <span className="inline-flex min-h-touch min-w-touch items-center justify-center text-web-sm font-semibold">
          {common[lang].switchLabel}
        </span>
      }
    >
      <Destination lang={lang} />
    </Suspense>
  );
}
