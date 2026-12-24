"use client";
import { useEffect, useState } from "react";
import { Button, Link } from "@jazlah/ui";
import { CaretLeftIcon, CaretRightIcon } from "@jazlah/icons";
import { CitiesText } from "@/components/Cities";
import { landing } from "@/content/landing";
import { VENDOR_APPLY_URL, type Locale } from "@/site";

/** The thin strip above the header: one short fact at a time. */
export function NoticeStrip({ lang }: { lang: Locale }) {
  const t = landing[lang];
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const count = t.notices.length + 1;
  const move = (step: number) => setIndex((i) => (i + step + count) % count);
  useEffect(() => {
    if (held || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(timer);
  }, [held, count, index]);
  const arrow = "grid place-items-center rounded-full hover:text-primary";
  return (
    <div
      className="h-strip overflow-hidden bg-dune text-primary-night"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="mx-auto flex h-full max-w-xl items-center justify-between">
        <Button aria-label={t.prev} className={arrow} onClick={() => move(-1)}>
          <CaretLeftIcon aria-hidden size={16} className="rtl:rotate-180" />
        </Button>
        <p key={index} className="strip-in min-w-0 truncate text-center text-web-sm font-medium">
          {index < t.notices.length ? (
            <CitiesText lang={lang} text={t.notices[index]} />
          ) : (
            <Link className="inline-flex items-center underline underline-offset-4" href={VENDOR_APPLY_URL}>
              {t.vendorNotice}
            </Link>
          )}
        </p>
        <Button aria-label={t.next} className={arrow} onClick={() => move(1)}>
          <CaretRightIcon aria-hidden size={16} className="rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
}
