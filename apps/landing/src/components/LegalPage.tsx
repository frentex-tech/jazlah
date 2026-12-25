import type { ReactNode } from "react";
import { Link } from "@jazlah/ui";
import { url, type Locale, type PagePath } from "@/site";
import { common } from "@/content/common";
import { formatRiyadhDate } from "@/features/shared/display";
import { ContactBand } from "./ContactBand";
import { PageBanner } from "./PageBanner";
import { Header } from "./Header";
import { Footer } from "./Footer";
import type { Section } from "./sections";

function Contents({ sections }: { sections: Section[] }) {
  return (
    <ol className="toc">
      {sections.map((section) => (
        <li key={section.id}>
          <Link href={`#${section.id}`}>{section.title}</Link>
        </li>
      ))}
    </ol>
  );
}

// The shell of the text pages: the title band, then the text with its contents beside it (above it on phones).
export function LegalPage({
  lang,
  path,
  title,
  intro,
  updated,
  sections,
  children,
}: {
  lang: Locale;
  path: PagePath;
  title: string;
  intro?: string;
  updated?: string;
  sections: Section[];
  children: ReactNode;
}) {
  const t = common[lang];
  const f = t.footer;
  const others = (
    [
      ["terms/", f.terms],
      ["privacy/", f.privacy],
      ["delete-account/", f.deleteAccount],
    ] as const
  ).filter(([other]) => other !== path);
  return (
    <>
      <Header lang={lang} path={path} />
      <main id="main">
        <PageBanner lang={lang} title={title} lead={intro} short />
        <div className="wrap grid gap-s32 pb-s48 pt-s32 lg:grid-cols-cart lg:gap-s64">
          <article className="min-w-0">
            {updated && (
              <p className="mb-s24 text-web-sm text-ink-2">
                {t.updated}: <time dateTime={updated}>{formatRiyadhDate(lang, updated, "long")}</time>
              </p>
            )}
            <details className="toc-phone">
              <summary>
                {t.contents}
                <span aria-hidden className="faq-sign" />
              </summary>
              <Contents sections={sections} />
            </details>
            {children}
          </article>
          <aside className="toc-side" aria-label={t.contents}>
            <h2 className="display text-web-xl text-ink">{t.contents}</h2>
            <Contents sections={sections} />
            <ul className="mt-s20 border-t border-border-strong pt-s12">
              {others.map(([other, label]) => (
                <li key={other}>
                  <Link className="action-link" href={url(lang, other)}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
        <div className="wrap pb-section">
          <ContactBand lang={lang} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
