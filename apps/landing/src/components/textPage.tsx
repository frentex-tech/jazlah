import type { ReactElement, ReactNode } from 'react';
import type { CmsPageSlug } from '@/catalog';
import { fetchDashboardText } from '@/catalog-server';
import type { Locale, PagePath } from '@/site';
import { langOf, pageMetadata, type LangParams } from '@/seo';
import { LegalPage } from './LegalPage';
import { Markdown } from './Markdown';
import { markdownSections, withAnchors } from './sections';

type Content = Record<Locale, { title: string; description: string; intro: string; body: ReactElement<{ children?: ReactNode }> }>;

// The metadata and page component of one text page (privacy, terms, delete account).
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
      const written = slug ? await fetchDashboardText(slug, lang) : null;
      const own = withAnchors(c.body);
      const sections = written ? markdownSections(written.markdown) : own.sections;
      return (
        <LegalPage lang={lang} path={path} title={c.title} intro={c.intro} updated={written?.updatedAt ?? updated} sections={sections}>
          {written ? <Markdown sections={sections}>{written.markdown}</Markdown> : <div className="prose-legal">{own.body}</div>}
        </LegalPage>
      );
    },
  };
}
