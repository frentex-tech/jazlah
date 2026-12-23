import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { products } from '@/content/products';
import { fetchPublicProduct, findId } from '@/catalog-server';
import { productPath, slugOf } from '@/links';
import { url, type Locale } from '@/site';
import { langOf, pageMetadata, productJsonLd, productMetadata, siteName } from '@/seo';
import { JsonLd } from '@/components/JsonLd';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductView } from '@/components/catalog/ProductView';

export const revalidate = 300;

type Props = { params: Promise<{ lang: string; id: string }> };

/** The product an address names; any other address of the same product moves to the readable one. */
async function productOf(address: string, lang: Locale) {
  const found = await findId('products', address);
  if (found.status === 'error') return found;
  const res = found.status === 'ok' ? await fetchPublicProduct(found.id) : found;
  if (res.status === 'not_found') notFound();
  if (res.status === 'ok' && slugOf(res.product) !== address) permanentRedirect(url(lang, productPath(res.product)));
  return res;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const lang = await langOf(params);
  const res = await productOf(id, lang);
  if (res.status === 'ok') {
    return productMetadata(lang, res.product, products[lang].itemMeta.description);
  }
  return {
    ...pageMetadata(lang, `products/${id}/`, products[lang].itemMeta.title, products[lang].itemMeta.description),
    robots: { index: false, follow: false },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  const lang = await langOf(params);
  const res = await productOf(id, lang);

  const product = res.status === 'ok' ? res.product : null;
  const ld = product
    ? productJsonLd(lang, product, siteName(lang), products[lang].title)
    : null;

  return (
    <>
      {ld && (
        <JsonLd data={ld} />
      )}
      <Header lang={lang} path={`products/${id}/`} />
      <main id="main" className="on-light min-h-page">
        <ProductView lang={lang} productId={product?.id ?? id} initialProduct={product} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
