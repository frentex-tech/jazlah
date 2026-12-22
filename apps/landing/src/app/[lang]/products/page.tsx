import { products } from '@/content/products';
import { fetchInitialCatalog } from '@/catalog-server';
import { breadcrumbJsonLd, langOf, pageMetadata, siteName, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductsBrowser } from '@/components/catalog/ProductsBrowser';

export const revalidate = 300;

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(lang, 'products/', products[lang].meta.title, products[lang].meta.description);
}

export default async function ProductsPage({ params }: LangParams) {
  const lang = await langOf(params);
  const initial = await fetchInitialCatalog();
  const ld = breadcrumbJsonLd(lang, [
    { name: siteName(lang), path: '' },
    { name: products[lang].title, path: 'products/' },
  ]);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
      />
      <Header lang={lang} path="products/" />
      <main id="main">
        <ProductsBrowser lang={lang} initial={initial} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
