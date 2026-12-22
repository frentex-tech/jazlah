import Image from "next/image";
import { Link } from "@jazlah/ui";
import { landing } from "@/content/landing";
import { url, VENDOR_APPLY_URL, type Locale } from "@/site";
import { Forward } from "../SectionHeader";

/** Three quiet signposts under the products: choose a cut, meet the butchers, sell on Jazla. */
export function PromoTiles({ lang }: { lang: Locale }) {
  const t = landing[lang].promos;
  const tiles = [
    { ...t.cut, href: url(lang, "products/") + "?category=all", photo: "/images/prep.webp", tone: "bg-gold-soft" },
    { ...t.stores, href: "#stores", photo: "/images/butcher-block.jpg", tone: "bg-primary-soft" },
    { ...t.join, href: VENDOR_APPLY_URL, photo: "/images/herd.webp", tone: "bg-surface-muted" },
  ];
  return (
    <ul className="wrap promo-rail pb-section">
      {tiles.map(({ eyebrow, title, cta, href, photo, tone }) => (
        <li key={title}>
          <Link href={href} className={"promo group " + tone}>
            <span className="promo-photo">
              <Image src={photo} alt="" fill sizes="(min-width: 768px) 20vw, 50vw" className="object-cover" />
            </span>
            <span className="relative text-web-sm text-ink-2">{eyebrow}</span>
            <span className="display relative text-web-xl text-ink">{title}</span>
            <span className="relative mt-auto inline-flex items-center gap-s8 text-web-sm font-semibold text-primary">
              {cta}
              <Forward />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
