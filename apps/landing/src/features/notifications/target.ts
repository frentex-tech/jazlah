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
  features: {
    charity: boolean;
    occasions?: boolean;
    visits?: boolean;
    feed?: boolean;
    chat?: boolean;
  },
): string | null {
  const id = data.id?.trim();
  if (!id || /[/?#\\]/.test(id)) return null;

  if (features.feed) {
    if (data.route === "feed") return url(lang, "feed/");
    if (data.route === "feed_seller") return url(lang, "feed/sell/");
    const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
    if (data.route === "feed_listing" && uuid.test(id))
      return url(lang, "feed/my/listings/") + "?id=" + id;
    if (data.route === "feed_buy_request" && uuid.test(id)) {
      if (features.chat && data.conversationId && uuid.test(data.conversationId))
        return url(lang, `chat/${data.conversationId}/`);
      return url(lang, "feed/my/requests/") + "?id=" + id;
    }
  }
  if (data.route === "order") {
    return url(lang, `orders/${id}/`);
  }
  if (data.route === "charity") {
    return features.charity ? url(lang, `charity/${id}/`) : null;
  }
  if (data.route === "occasion") {
    return features.occasions ? url(lang, `occasions/${id}/`) : null;
  }
  if (data.route === "visit") {
    return features.visits ? url(lang, `visits/my/${id}/`) : null;
  }
  if (data.route === "animal") {
    return features.visits ? url(lang, `animals/${id}/`) : null;
  }
  return null;
}
