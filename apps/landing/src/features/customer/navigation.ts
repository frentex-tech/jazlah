import type { Locale } from "@/site";
export const digits = (value: string) =>
  value.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16));
export function normalizePhone(value: string) {
  const phone = digits(value.trim()).replace(/[\s-]/g, "");
  return /^(?:0|\+966)?5\d{8}$/.test(phone) ? "+966" + phone.slice(-9) : "";
}
export function destination(lang: Locale, value: string | null) {
  const fallback = "/" + lang + "/account/";
  if (
    !value?.startsWith("/" + lang + "/") ||
    /[\\\x00-\x1f]|%(?:2f|5c|25)/i.test(value.split(/[?#]/)[0])
  )
    return fallback;
  const url = new URL(value, "https://jazla.invalid");
  return url.pathname.startsWith("/" + lang + "/") &&
    !/^\/(ar|en)\/(?:login|signup)\/?$/.test(url.pathname)
    ? url.pathname + url.search + url.hash
    : fallback;
}
export function loginUrl(lang: Locale, next: string) {
  return (
    "/" + lang + "/login/?next=" + encodeURIComponent(destination(lang, next))
  );
}
