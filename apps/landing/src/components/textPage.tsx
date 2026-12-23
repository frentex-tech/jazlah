import type { ReactNode } from 'react';
import type { CmsPageSlug } from '@/catalog';
import { fetchPublicPage } from '@/catalog-server';
import type { Locale, PagePath } from '@/site';
import { langOf, pageMetadata, type LangParams } from '@/seo';
import { LegalPage } from './LegalPage';
import { Markdown } from './Markdown';

type Content = Record<Locale, { title: string; description: string; intro: string; body: ReactNode }>;

// The metadata and page component of one text page (privacy, terms, delete account, contact).
export function textPage(content: Content, path: PagePath, updated?: string, slug?: CmsPageSlug) {
  return {
    async generateMetadata({ params }: LangParams) {
      const lang = await langOf(params);
      const c = content[lang];
      return pageMetadata(lang, path, `${c.title} | ${lang === 'ar' ? 'جزلة' : 'Jazla'}`, c.description);
    },
    async Page({ params }: LangParams) {
      const lang = await langOf(params);
      const c = content[lang];
      if (slug) {
        const cms = await fetchPublicPage(slug);
        if (cms.status === 'ok') {
          const md = (lang === 'ar' ? cms.page.contentAr : cms.page.contentEn).trim();
          if (md) {
            return (
              <LegalPage lang={lang} path={path} title={c.title} intro={c.intro} updated={cms.page.updatedAt}>
                <Markdown>{md}</Markdown>
              </LegalPage>
            );
          }
        }
      }
      return (
        <LegalPage lang={lang} path={path} title={c.title} intro={c.intro} updated={updated}>
          {c.body}
        </LegalPage>
      );
    },
  };
}
