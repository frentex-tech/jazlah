import { Link } from "@jazlah/ui";
import { CitiesText } from "@/components/Cities";
import { landing } from "@/content/landing";
import { url, type Locale } from "@/site";
import { Forward } from "@/components/SectionHeader";

/** Native, keyboard-friendly questions. */
export function FaqList({ lang, items }: { lang: Locale; items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-border-strong border-y border-border-strong">
      {items.map((item, i) => (
        <details key={item.q} className="faq-item" open={i === 0}>
          <summary>
            <span>{item.q}</span>
            <span aria-hidden className="faq-sign" />
          </summary>
          <p className="faq-body max-w-s62ch pb-s20 text-ink-2 md:text-web-lg"><CitiesText lang={lang} text={item.a} /></p>
        </details>
      ))}
    </div>
  );
}
export function Faq({ lang }: { lang: Locale }) {
  const t = landing[lang];
  return (
    <section className="wrap grid gap-s24 py-section lg:grid-cols-story lg:gap-s64" aria-labelledby="faq-title">
      <div>
        <h2 id="faq-title" className="section-title">
          {t.faqTitle}
        </h2>
        <Link className="action-outline mt-s20" href={url(lang, "faq/")}>
          {t.faqAll}
          <Forward />
        </Link>
      </div>
      <div data-reveal>
        <FaqList lang={lang} items={t.faq.slice(0, 4)} />
      </div>
    </section>
  );
}
