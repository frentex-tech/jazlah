import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { fetchInitialStoreData, fetchPublicVendor, findId } from '@/catalog-server';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { storesCopy } from '@/content/stores';
import { StoreDetail } from '@/features/stores/StoreDetail';
import { slugOf, storePath } from '@/links';
import { langOf, pageMetadata, siteName, storeJsonLd, storeMetadata } from '@/seo';
import { url, type Locale } from '@/site';

export const revalidate = 300;

type Props = { params: Promise<{ lang: string; id: string }> };

/** The store an address names; any other address of the same store moves to the readable one. */
async function storeOf(address: string, lang: Locale) {
  const found = await findId('vendors', address);
  if (found.status === 'error') return found;
  const res = found.status === 'ok' ? await fetchPublicVendor(found.id) : found;
  if (res.status === 'not_found') notFound();
  if (res.status === 'ok' && slugOf(res.vendor) !== address) permanentRedirect(url(lang, storePath(res.vendor)));
  return res;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const lang = await langOf(params);
  const res = await storeOf(id, lang);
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
  const store = await storeOf(id, lang);
  const data = store.status === 'ok' ? await fetchInitialStoreData(store.vendor.id) : store;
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
        <JsonLd data={ld} />
      )}
      <Header lang={lang} path={`stores/${id}/`} />
      <main id="main" className="on-light min-h-page">
        <StoreDetail
          lang={lang}
          storeId={vendor?.id ?? id}
          initialVendor={vendor}
          initialCategories={categories}
          initialProducts={products}
        />
      </main>
      <Footer lang={lang} />
    </>
  );
}
