import type { ReactNode } from 'react';
import type { Locale, PagePath } from '@/site';
import { common } from '@/content/common';
import { Header } from './Header';
import { Footer } from './Footer';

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
    ? new Date(`${updated}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;
  return (
    <>
      <Header lang={lang} path={path} />
      <main id="main" className="on-light">
        <div className="relative overflow-hidden bg-brand-deep text-paper">
          <img src="/images/mark-jazla.svg" alt="" aria-hidden="true" width={746} height={345} className="pointer-events-none absolute -end-20 -top-6 w-[30rem] max-w-none opacity-[0.07]" />
          <div className="wrap relative py-14 md:py-20">
            <h1 className="display text-4xl md:text-5xl">{title}</h1>
            {intro && <p className="mt-4 max-w-2xl text-lg text-paper/80">{intro}</p>}
            {date && (
              <p className="mt-5 text-sm text-gold-light">
                {t.updated}: <time dateTime={updated}>{date}</time>
              </p>
            )}
          </div>
        </div>
        <div className="wrap py-14 md:py-20">
          <article className="prose-legal">{children}</article>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
