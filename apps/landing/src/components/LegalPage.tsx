import type { ReactNode } from "react";
import type { Locale, PagePath } from "@/site";
import { common } from "@/content/common";
import { PageBanner } from "./PageBanner";
import { Header } from "./Header";
import { Footer } from "./Footer";

// The shell of the text pages: a short title band, then the text column.
export function LegalPage({
  lang,
  path,
  title,
  intro,
  updated,
  image,
  children,
}: {
  lang: Locale;
  path: PagePath;
  title: string;
  intro?: string;
  updated?: string;
  image?: string;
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
          timeZone: "Asia/Riyadh",
        },
      )
    : null;
  return (
    <>
      <Header lang={lang} path={path} />
      <main id="main">
        <PageBanner lang={lang} title={title} lead={intro} image={image} />
        <div className="wrap pb-s48 pt-s24">
          {date && (
            <p className="max-w-article md:ms-s64 text-web-sm text-ink-2">
              {t.updated}: <time dateTime={updated}>{date}</time>
            </p>
          )}
          <article className="prose-legal md:ms-s64">{children}</article>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
