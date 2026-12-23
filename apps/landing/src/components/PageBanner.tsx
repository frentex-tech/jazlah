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
  children,
}: {
  lang: Locale;
  title: string;
  lead?: string;
  image?: string;
  children?: ReactNode;
}) {
  const t = common[lang];
  return (
    <div className="inverse relative isolate meets-page overflow-hidden bg-primary-deep text-white">
      <div className="wrap pb-shore pt-s24 md:pt-s48">
        <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 object-cover rtl:-scale-x-100" />
        <span aria-hidden className="photo-fade absolute inset-0 -z-10" />
        <nav aria-label={t.home} className="flex items-center gap-s8 text-web-sm text-white/85">
          <Link className="inline-flex items-center hover:underline" href={url(lang)}>
            {t.home}
          </Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="min-w-0 truncate">
            {title}
          </span>
        </nav>
        <h1 className="display text-section">{title}</h1>
        {lead && <p className="mt-s12 max-w-lg text-white/90 md:text-web-lg">{lead}</p>}
        {children}
      </div>
      <Dunes ridge="page" />
    </div>
  );
}
