import type { components } from "@jazlah/api-client";
import { url, type Locale } from "@/site";

type NotificationData = components["schemas"]["NotificationDataDto"];

/**
 * Resolves the web destination for a notification target.
 * Returns null when the target has no available web page (marks read only).
 */
export function notificationTargetHref(
  lang: Locale,
  data: NotificationData,
  features: { charity: boolean; occasions?: boolean },
): string | null {
  const id = data.id?.trim();
  if (!id || /[/?#\\]/.test(id)) return null;

  if (data.route === "order") {
    return url(lang, `orders/${id}/`);
  }
  if (data.route === "charity") {
    return features.charity ? url(lang, `charity/${id}/`) : null;
  }
  if (data.route === "occasion") {
    return features.occasions ? url(lang, `occasions/${id}/`) : null;
  }
  return null;
}
