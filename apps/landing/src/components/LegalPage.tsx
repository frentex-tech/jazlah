import type { ReactNode } from "react";
import type { Locale, PagePath } from "@/site";
import { common } from "@/content/common";
import { Header } from "./Header";
import { Footer } from "./Footer";

// The shell of the text pages: a short title band, then the text column.
export function LegalPage({
  lang,
  path,
  title,
  intro,
  updated,
  children,
}: {
  lang: Locale;
  path: PagePath;
  title: string;
  intro?: string;
  updated?: string;
  children: ReactNode;
}) {
  const t = common[lang];
  const date = updated
    ? new Date(`${updated}T12:00:00Z`).toLocaleDateString(
        lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB",
        {
          day: "numeric",
          month: "long",
          year: "numeric",
        },
      )
    : null;
  return (
    <>
      <Header lang={lang} path={path} />
      <main id="main" className="on-light">
        <div className="bg-white text-ink">
          <div className="wrap pt-s32 md:pt-s48">
            <div className="mx-auto max-w-article">
              <h1 className="display text-web-4xl md:text-web-5xl">{title}</h1>
              {intro && (
                <p className="mt-s16 max-w-2xl text-web-lg text-ink-2">
                  {intro}
                </p>
              )}
              {date && (
                <p className="mt-s20 text-web-sm text-ink-2">
                  {t.updated}: <time dateTime={updated}>{date}</time>
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="wrap pb-s48">
          <article className="prose-legal mx-auto">{children}</article>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
