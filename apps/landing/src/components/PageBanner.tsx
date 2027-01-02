import Image from "next/image";
import type { ReactNode } from "react";
import { Link } from "@jazlah/ui";
import { Dunes } from "@jazlah/ui/dunes";
import { common } from "@/content/common";
import { url, type Locale } from "@/site";

/** The opening band of every inner page: where you are, on one of our photos. */
export function PageBanner({
  lang,
  title,
  lead,
  image = "/images/board-dark.webp",
  short = false,
  children,
}: {
  lang: Locale;
  title: string;
  lead?: ReactNode;
  image?: string;
  /** Leaves more of the first screen to what follows. */
  short?: boolean;
  children?: ReactNode;
}) {
  const t = common[lang];
  return (
    <div className="relative isolate meets-page overflow-hidden bg-dune text-ink">
      <div className={"wrap " + (short ? "pb-s48 pt-s12 md:pb-s88 md:pt-s16" : "pb-shore pt-s24 md:pt-s48")}>
        <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 object-cover rtl:-scale-x-100" />
        <span aria-hidden className="photo-fade absolute inset-0 -z-10" />
        <nav aria-label={t.home} className="flex items-center gap-s8 text-web-sm">
          <Link className="inline-flex items-center hover:underline" href={url(lang)}>
            {t.home}
          </Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="min-w-0 truncate">
            {title}
          </span>
        </nav>
        <h1 className="display text-section">{title}</h1>
        {lead && <p className={"mt-s12 md:text-web-lg " + (short ? "max-w-lg xl:max-w-xl" : "max-w-lg")}>{lead}</p>}
        {children}
      </div>
      <Dunes ridge="light" />
    </div>
  );
}
