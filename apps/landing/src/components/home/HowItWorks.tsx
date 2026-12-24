import { formatNumber } from "@jazlah/ui/format";
import { landing } from "@/content/landing";
import type { Locale } from "@/site";

/** Ordering in three moves. */
export function HowItWorks({ lang }: { lang: Locale }) {
  const t = landing[lang];
  return (
    <section className="wrap pb-section" aria-labelledby="how-title">
      <h2 id="how-title" className="section-title">{t.howTitle}</h2>
      <ol className="mt-s32 grid gap-s28 md:grid-cols-3 md:gap-s48">
        {t.how.map((step, i) => (
          <li key={step.title} className="flex gap-s16 md:block">
            <span aria-hidden className="display w-s36 shrink-0 text-web-5xl leading-none text-gold md:text-section">
              {formatNumber(i + 1)}
            </span>
            <div className="md:mt-s12">
              <h3 className="text-web-2xl leading-heading">{step.title}</h3>
              <p className="mt-s4 max-w-s52ch text-ink-2">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
