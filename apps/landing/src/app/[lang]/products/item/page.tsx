import { products } from '@/content/products';
import { langOf, pageMetadata, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductView } from '@/components/catalog/ProductView';

// One static file for every product: search engines would see one empty page, so it is not indexed.
export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return { ...pageMetadata(lang, 'products/item/', products[lang].itemMeta.title, products[lang].itemMeta.description), robots: { index: false, follow: true } };
}

export default async function ProductPage({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="products/item/" />
      <main id="main" className="on-light min-h-[60vh]">
        <ProductView lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
