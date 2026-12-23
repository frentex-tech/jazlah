import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { products } from '@/content/products';
import { fetchPublicProduct } from '@/catalog-server';
import { langOf, pageMetadata, productJsonLd, productMetadata, siteName } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductView } from '@/components/catalog/ProductView';

export const revalidate = 300;

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const lang = await langOf(params);
  const res = await fetchPublicProduct(id);
  if (res.status === 'not_found') notFound();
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
  const res = await fetchPublicProduct(id);
  if (res.status === 'not_found') notFound();

  const product = res.status === 'ok' ? res.product : null;
  const ld = product
    ? productJsonLd(lang, product, siteName(lang), products[lang].title)
    : null;

  return (
    <>
      {ld && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      )}
      <Header lang={lang} path={`products/${id}/`} />
      <main id="main" className="on-light min-h-page">
        <ProductView lang={lang} productId={id} initialProduct={product} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
