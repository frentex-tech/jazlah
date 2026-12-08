import type { ReactNode } from 'react';
import type { Locale, PagePath } from '@/site';
import { langOf, pageMetadata, type LangParams } from '@/seo';
import { LegalPage } from './LegalPage';

type Content = Record<Locale, { title: string; description: string; intro: string; body: ReactNode }>;

// The metadata and page component of one text page (privacy, terms, delete account, contact).
export function textPage(content: Content, path: PagePath, updated?: string) {
  return {
    async generateMetadata({ params }: LangParams) {
      const lang = await langOf(params);
      const c = content[lang];
      return pageMetadata(lang, path, `${c.title} | ${lang === 'ar' ? 'جزلة' : 'Jazla'}`, c.description);
    },
    async Page({ params }: LangParams) {
      const lang = await langOf(params);
      const c = content[lang];
      return (
        <LegalPage lang={lang} path={path} title={c.title} intro={c.intro} updated={updated}>
          {c.body}
        </LegalPage>
      );
    },
  };
}
