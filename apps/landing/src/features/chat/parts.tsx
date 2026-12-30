import { CheckIcon, ChecksIcon, ClockIcon } from "@jazlah/icons";
import { chat } from "@/content/chat";
import type { Locale } from "@/site";
import {
  formatRiyadhDate,
  formatRiyadhTime,
  riyadhDaysAgo,
} from "@/features/shared/display";
export function dayName(lang: Locale, iso: string) {
  const days = riyadhDaysAgo(iso);
  return days === 0
    ? chat[lang].today
    : days === 1
      ? chat[lang].yesterday
      : formatRiyadhDate(lang, iso, "long");
}
export function Clock({ lang, iso }: { lang: Locale; iso: string }) {
  return <time dateTime={iso}>{formatRiyadhTime(lang, iso)}</time>;
}
/** The hour today, otherwise the day. */
export function When({ lang, iso }: { lang: Locale; iso: string }) {
  return (
    <time dateTime={iso}>
      {riyadhDaysAgo(iso) === 0
        ? formatRiyadhTime(lang, iso)
        : riyadhDaysAgo(iso) === 1
          ? chat[lang].yesterday
          : formatRiyadhDate(lang, iso)}
    </time>
  );
}
export function Tick({
  lang,
  state,
}: {
  lang: Locale;
  state: "sending" | "sent" | "read";
}) {
  const Icon =
    state === "read" ? ChecksIcon : state === "sent" ? CheckIcon : ClockIcon;
  return (
    <span data-tick={state} className={state === "read" ? "text-primary" : undefined}>
      <Icon aria-hidden size={16} weight="bold" />
      <span className="sr-only">{chat[lang][state]}</span>
    </span>
  );
}
