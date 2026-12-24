import Image from "next/image";
import { Link } from "@jazlah/ui";
import { AppleIcon, CheckIcon, Logo, PlayIcon } from "@jazlah/icons";
import { landing } from "@/content/landing";
import type { Locale } from "@/site";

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
        <li key={key}>
          <Link
            href={href || undefined}
            disabled={!href}
            aria-label={href ? `${top} ${name}` : `${top} ${name} (${t.soon})`}
            className={
              "store-badge flex items-center gap-s10 rounded-control bg-primary-night px-s16 text-white md:gap-s12 md:px-s16 " +
              (compact ? "min-h-s48" : "min-h-s56 md:min-w-s160") +
              (href ? " lift" : " cursor-default")
            }
          >
            <Icon aria-hidden className="size-s28 shrink-0" />
            <span className="text-start leading-tight" dir="ltr">
              <span className={"block text-web-xs " + (href ? "opacity-80" : "font-semibold")}>{href ? top : t.soon}</span>
              <span className={"block whitespace-nowrap font-semibold " + (compact ? "text-web-base" : "text-web-base md:text-web-lg")}>{name}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The app's order screen in a phone frame, rising out of the band behind it. */
function TrackingScreen({ lang }: { lang: Locale }) {
  const m = landing[lang].mock;
  return (
    <div aria-hidden="true" className="app-phone">
      <div className="h-full overflow-hidden rounded-t-device bg-white text-start text-ink">
        <div className="grid place-items-center bg-primary-deep py-s12">
          <Logo className="h-s48 w-auto" />
        </div>
        <div className="relative h-s128">
          <Image src="/images/prep.webp" alt="" fill sizes="272px" className="object-cover" />
        </div>
        <div className="p-s16">
          <p className="display text-web-xl">{m.tracking}</p>
          <ol className="mt-s8 grid gap-s10">
            {m.steps.map((step, i) => (
              <li key={step} className="flex items-center gap-s10 text-web-sm">
                <span className={"grid size-s20 shrink-0 place-items-center rounded-full " + (i < 3 ? "bg-primary text-white" : "border-2 border-border-strong")}>
                  {i < 2 && <CheckIcon size={12} weight="bold" />}
                </span>
                <span className={i === 2 ? "font-bold text-primary" : ""}>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

export function AppDownload({ lang }: { lang: Locale }) {
  const t = landing[lang];
  return (
    <section id="download" className="app-band wrap" aria-labelledby="app-title">
      <div className="inverse grid gap-s32 rounded-card bg-primary px-s20 pt-s32 text-white md:grid-cols-app md:gap-s40 md:px-s56 md:pt-0">
        <div className="self-center md:py-s48">
          <h2 id="app-title" className="section-title text-white">{t.appTitle}</h2>
          <p className="mb-s24 mt-s8 max-w-s52ch text-white/90 md:text-web-lg">{t.appLead}</p>
          <StoreBadges lang={lang} />
        </div>
        <TrackingScreen lang={lang} />
      </div>
    </section>
  );
}
