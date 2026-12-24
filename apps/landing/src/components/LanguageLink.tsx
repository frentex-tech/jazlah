"use client";
import { Link } from "@jazlah/ui";
import { TranslateIcon } from "@jazlah/icons";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { destination } from "@/features/customer/navigation";
import { common } from "@/content/common";
import type { Locale } from "@/site";

type Props = { lang: Locale; icon?: boolean };
const TEXT =
  "inline-flex min-h-touch min-w-touch items-center justify-center text-web-sm font-semibold hover:underline";
function Label({ lang, icon }: Props) {
  return icon ? (
    <>
      <TranslateIcon aria-hidden size={22} />
      <span className="sr-only">{common[lang].switchLabel}</span>
    </>
  ) : (
    common[lang].switchLabel
  );
}
function Destination({ lang, icon }: Props) {
  const other = lang === "ar" ? "en" : "ar";
  const pathname = usePathname();
  const params = useSearchParams();
  const query = new URLSearchParams();
  const keys = pathname.endsWith("/products/item/")
    ? ["id"]
    : pathname.endsWith("/products/") || pathname.includes("/categories/")
      ? ["category", "vendor", "q"]
      : pathname.endsWith("/checkout/result/")
        ? ["orderId"]
        : pathname.endsWith("/charity/result/")
          ? ["contributionId"]
          : [];
  if (/\/(login|signup)\/$/.test(pathname) && params.has("next")) {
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
      className={icon ? "header-icon" : TEXT}
    >
      <Label lang={lang} icon={icon} />
    </Link>
  );
}
export function LanguageLink(props: Props) {
  return (
    <Suspense
      fallback={
        <span className={props.icon ? "header-icon" : TEXT}>
          <Label {...props} />
        </span>
      }
    >
      <Destination {...props} />
    </Suspense>
  );
}
