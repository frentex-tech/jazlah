import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { text } from '@/catalog';
import { categoryPath, findCategory } from '@/links';
import { fetchInitialCatalog, fetchPublicCategories } from '@/catalog-server';
import { ProductsBrowser } from '@/components/catalog/ProductsBrowser';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { JsonLd } from '@/components/JsonLd';
import { products } from '@/content/products';
import { breadcrumbJsonLd, langOf, pageMetadata, siteName } from '@/seo';

export const revalidate = 300;

type Props = { params: Promise<{ lang: string; slug: string }> };

/** The category named in the address; null when the list could not be read, so the page can still open. */
async function categoryOf(slug: string) {
  const all = await fetchPublicCategories();
  if (!all) return null;
  const category = findCategory(all, slug);
  if (!category) notFound();
  return { category, path: categoryPath(category, all) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lang = await langOf(params);
  const found = await categoryOf(slug);
  const { meta } = products[lang];
  if (!found) return { ...pageMetadata(lang, 'products/', meta.title, meta.description), robots: { index: false } };
  return pageMetadata(lang, found.path, text(found.category.name, lang), meta.description, found.category.imageUrl);
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const lang = await langOf(params);
  const found = await categoryOf(slug);
  const initial = await fetchInitialCatalog(found?.category.id);
  return (
    <>
      {found && (
        <JsonLd
          data={breadcrumbJsonLd(lang, [
            { name: siteName(lang), path: '' },
            { name: products[lang].title, path: 'products/' },
            { name: text(found.category.name, lang), path: found.path },
          ])}
        />
      )}
      <Header lang={lang} path={`categories/${slug}/`} />
      <main id="main">
        <ProductsBrowser lang={lang} initial={initial} slug={slug} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
