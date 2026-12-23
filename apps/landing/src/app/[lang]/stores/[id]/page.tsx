import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchInitialStoreData, fetchPublicVendor } from '@/catalog-server';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { storesCopy } from '@/content/stores';
import { StoreDetail } from '@/features/stores/StoreDetail';
import { langOf, pageMetadata, siteName, storeJsonLd, storeMetadata } from '@/seo';

export const revalidate = 300;

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const lang = await langOf(params);
  const res = await fetchPublicVendor(id);
  if (res.status === 'not_found') notFound();
  if (res.status === 'ok') {
    return storeMetadata(lang, res.vendor, storesCopy[lang].itemMeta.description);
  }
  return {
    ...pageMetadata(
      lang,
      `stores/${id}/`,
      storesCopy[lang].itemMeta.title,
      storesCopy[lang].itemMeta.description,
    ),
    robots: { index: false, follow: false },
  };
}

export default async function StoreDetailPage({ params }: Props) {
  const { id } = await params;
  const lang = await langOf(params);
  const data = await fetchInitialStoreData(id);
  if (data.status === 'not_found') notFound();

  const vendor = data.status === 'ok' ? data.vendor : null;
  const categories = data.status === 'ok' ? data.categories : [];
  const products = data.status === 'ok' ? data.products : null;
  const ld = vendor
    ? storeJsonLd(lang, vendor, siteName(lang), storesCopy[lang].title)
    : null;

  return (
    <>
      {ld && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      )}
      <Header lang={lang} path={`stores/${id}/`} />
      <main id="main" className="on-light min-h-page">
        <StoreDetail
          lang={lang}
          storeId={id}
          initialVendor={vendor}
          initialCategories={categories}
          initialProducts={products}
        />
      </main>
      <Footer lang={lang} />
    </>
  );
}
