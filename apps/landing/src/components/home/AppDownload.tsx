import Image from "next/image";
import type { ReactNode } from "react";
import { Link } from "@jazlah/ui";
import { AppleIcon, CheckIcon, PlayIcon, StoreLogo } from "@jazlah/icons";
import { landing } from "@/content/landing";
import { url, type Locale } from "@/site";
import { Forward } from "@/components/SectionHeader";
import { Eyebrow } from "./Sections";

// Store links are configured per environment. Without a link the badge shows "coming soon" and is not a link.
const STORE_URLS = {
  apple: process.env.NEXT_PUBLIC_APP_STORE_URL || "",
  google: process.env.NEXT_PUBLIC_PLAY_STORE_URL || "",
};

export function StoreBadges({ lang, compact = false }: { lang: Locale; compact?: boolean }) {
  const t = landing[lang];
  const badges = [
    { key: "apple", href: STORE_URLS.apple, Icon: AppleIcon, ...t.appStore },
    { key: "google", href: STORE_URLS.google, Icon: PlayIcon, ...t.playStore },
  ];
  return (
    <ul className={"flex flex-wrap gap-s12 " + (compact ? "" : "max-sm:grid max-sm:grid-cols-2")}>
      {badges.map(({ key, href, Icon, top, name }) => (
        <li key={key} className="relative">
          <Link
            href={href || undefined}
            disabled={!href}
            aria-label={href ? `${top} ${name}` : `${top} ${name} (${t.soon})`}
            className={
              "store-badge flex items-center gap-s10 rounded-control border border-white/25 bg-ink px-s12 text-white md:gap-s12 md:px-s16 " +
              (compact ? "min-h-s48" : "min-h-s56 md:min-w-s160") +
              (href ? " lift" : " cursor-default")
            }
          >
            <Icon aria-hidden className="size-s28 shrink-0" />
            <span className="text-start leading-tight" dir="ltr">
              <span className="block text-web-xs opacity-80">{top}</span>
              <span className={"block whitespace-nowrap font-semibold " + (compact ? "text-web-base" : "text-web-base md:text-web-lg")}>{name}</span>
            </span>
          </Link>
          {!href && (
            <span className="absolute -top-s10 start-s10 rounded-badge bg-gold px-s6 py-s4 text-web-xs leading-none font-bold text-ink">
              {t.soon}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** A phone frame drawn in CSS around a mini screen. */
function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={
        "w-device shrink-0 overflow-hidden rounded-device border-8 border-ink xl:w-phone bg-white text-start text-ink shadow-phone " +
        className
      }
    >
      <div className="relative bg-header-bg pb-s12 pt-s8">
        <div className="mx-auto mb-s8 h-s6 w-s56 rounded-full bg-ink" />
        <StoreLogo className="mx-auto h-s28 w-auto" />
      </div>
      {children}
    </div>
  );
}

function ProductScreen({ lang }: { lang: Locale }) {
  const m = landing[lang].mock;
  return (
    <Phone className="float relative z-10 -mt-s24 sm:-ms-s40">
      <div className="relative aspect-landscape">
        <Image src="/images/lamb-raw.jpg" alt="" fill sizes="272px" className="object-cover" />
      </div>
      <div className="p-s16">
        <p className="text-web-lg font-bold leading-heading">{m.product}</p>
        <p className="mt-s4 text-web-xs text-ink-2">{m.size}</p>
        <div className="mt-s12 flex items-center justify-between rounded-control border border-primary px-s12 py-s10 text-web-sm">
          <span className="flex items-center gap-s8 font-medium">
            <span className="grid size-s16 place-items-center rounded-full border-4 border-primary" />
            {m.cut}
          </span>
        </div>
        <div className="mt-s12 flex items-center justify-between">
          <span className="text-web-base font-bold">{m.price}</span>
          <span className="rounded-control bg-primary px-s12 py-s8 text-web-xs font-semibold text-white">{m.add}</span>
        </div>
      </div>
    </Phone>
  );
}

function TrackingScreen({ lang }: { lang: Locale }) {
  const m = landing[lang].mock;
  return (
    <Phone className="float-late relative mt-s80 hidden sm:block">
      <div className="p-s16">
        <p className="text-web-xs text-ink-2">{m.order}</p>
        <p className="mt-s4 text-web-lg font-bold leading-heading">{m.tracking}</p>
        <ol className="mt-s16 grid gap-s12">
          {m.steps.map((step, i) => {
            const done = i < 2;
            const current = i === 2;
            return (
              <li key={step} className="flex items-center gap-s12 text-web-sm">
                <span
                  className={
                    "grid size-s24 shrink-0 place-items-center rounded-full " +
                    (done
                      ? "bg-primary text-white"
                      : current
                        ? "border-2 border-primary bg-primary-soft"
                        : "border-2 border-border")
                  }
                >
                  {done && <CheckIcon size={14} weight="bold" />}
                </span>
                <span className={current ? "font-bold text-primary" : done ? "font-medium" : "text-ink-3"}>{step}</span>
              </li>
            );
          })}
        </ol>
        <div className="mt-s16 h-s6 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full w-3/4 rounded-full bg-primary" />
        </div>
      </div>
    </Phone>
  );
}

export function AppDownload({ lang }: { lang: Locale }) {
  const t = landing[lang];
  return (
    <section id="download" className="inverse relative overflow-hidden bg-primary-deep text-white" aria-labelledby="app-title">
      <span aria-hidden className="pointer-events-none absolute -end-s96 -top-s96 size-s256 rounded-full bg-primary opacity-60 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-s112 start-s160 size-s256 rounded-full bg-gold opacity-20 blur-3xl" />
      <div className="wrap relative grid items-center gap-s40 py-s64 lg:grid-cols-2 lg:py-s96">
        <div data-reveal>
          <Eyebrow dark>{t.appEyebrow}</Eyebrow>
          <h2 id="app-title" className="display text-web-4xl md:text-web-5xl">
            {t.appTitle}
          </h2>
          <p className="mt-s16 max-w-s52ch text-web-lg text-white/85">{t.appLead}</p>
          <ul className="mt-s24 grid gap-s12">
            {t.appPoints.map((point) => (
              <li key={point} className="flex items-center gap-s12 font-medium">
                <span className="grid size-s24 shrink-0 place-items-center rounded-full bg-white/15 text-gold">
                  <CheckIcon size={14} weight="bold" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-s32">
            <StoreBadges lang={lang} />
          </div>
          <Link className="action-link mt-s20 text-white" href={url(lang, "products/")}>
            {t.orWeb}
            <Forward />
          </Link>
        </div>
        <div data-reveal className="flex justify-center lg:justify-end">
          <TrackingScreen lang={lang} />
          <ProductScreen lang={lang} />
        </div>
      </div>
    </section>
  );
}
