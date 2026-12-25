import type { components } from "@jazlah/api-client";
import { url, type Locale } from "@/site";

export type CmsLink = components["schemas"]["CmsLinkResponseDto"];

export type ResolvedContentLink = {
  href: string;
  external: boolean;
};

/**
 * Resolves a CMS link (banner or pop-up) to a web destination.
 * Returns null for app-only screens (occasions, visits, feed), missing targets,
 * or non-https external URLs so callers omit the action button.
 */
export function contentLink(
  lang: Locale,
  link: CmsLink | null | undefined,
  features?: { occasions?: boolean },
): ResolvedContentLink | null {
  if (!link) return null;

  switch (link.kind) {
    case "product":
      return link.id
        ? { href: url(lang, `products/${link.id}/`), external: false }
        : null;
    case "category":
      return link.id
        ? {
            href:
              url(lang, "products/") +
              "?category=" +
              encodeURIComponent(link.id),
            external: false,
          }
        : null;
    case "store":
      return link.id
        ? { href: url(lang, `stores/${link.id}/`), external: false }
        : null;
    case "url": {
      if (!link.url) return null;
      try {
        const parsed = new URL(link.url);
        if (parsed.protocol !== "https:") return null;
        return { href: parsed.toString(), external: true };
      } catch {
        return null;
      }
    }
    case "occasions":
      return features?.occasions === false
        ? null
        : { href: url(lang, "occasions/"), external: false };
    case "visits":
    case "feed":
      return null;
    default:
      return null;
  }
}
