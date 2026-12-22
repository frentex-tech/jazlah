import Image from "next/image";
import type { ReactNode } from "react";
import { Link } from "@jazlah/ui";
import { common } from "@/content/common";
import { url, type Locale } from "@/site";

/** The opening band of every inner page: where you are, on one of our photos. */
export function PageBanner({
  lang,
  title,
  lead,
  image = "/images/steaks-dark.jpg",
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
    <div className="wrap pt-s16 md:pt-s24">
      <div className="inverse relative isolate overflow-hidden rounded-card bg-primary-deep px-s20 py-s32 text-white md:rounded-banner md:px-s64 md:py-s64">
        <Image src={image} alt="" fill priority sizes="(min-width: 1264px) 1200px, 100vw" className="-z-10 object-cover rtl:-scale-x-100" />
        <span aria-hidden className="slide-photo-fade absolute inset-0 -z-10" />
        <nav aria-label={t.home} className="flex items-center gap-s8 text-web-sm text-white/85">
          <Link className="inline-flex items-center hover:underline" href={url(lang)}>
            {t.home}
          </Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="min-w-0 truncate">
            {title}
          </span>
        </nav>
        <h1 className="display text-web-3xl md:text-web-5xl">{title}</h1>
        {lead && <p className="mt-s12 max-w-lg text-white/90 md:text-web-lg">{lead}</p>}
        {children}
      </div>
    </div>
  );
}
