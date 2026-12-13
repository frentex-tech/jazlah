import { products } from '@/content/products';
import { langOf, pageMetadata, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductsBrowser } from '@/components/catalog/ProductsBrowser';

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(lang, 'products/', products[lang].meta.title, products[lang].meta.description);
}

export default async function ProductsPage({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="products/" />
      <main id="main">
        <ProductsBrowser lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
