import createClient from 'openapi-fetch';
import type { paths } from '@jazlah/api-client';
import { products } from '@/content/products';
import { langOf, pageMetadata, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductsBrowser, type InitialCatalog } from '@/components/catalog/ProductsBrowser';

export const revalidate = 30;

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(lang, 'products/', products[lang].meta.title, products[lang].meta.description);
}

async function fetchInitialCatalog(): Promise<InitialCatalog | undefined> {
  const baseUrl = process.env.API_ORIGIN;
  if (!baseUrl) return undefined;
  try {
    const api = createClient<paths>({
      baseUrl,
      fetch: (input) => fetch(input, { next: { revalidate: 30 }, redirect: 'error' }),
    });
    const [cats, vends, prods] = await Promise.all([
      api.GET('/v1/public/categories'),
      api.GET('/v1/public/vendors', { params: { query: { limit: 50 } } }),
      api.GET('/v1/public/products', { params: { query: { limit: 24 } } }),
    ]);
    return {
      categories: cats.data?.items ?? [],
      vendors: vends.data?.items ?? [],
      page: prods.data ?? null,
    };
  } catch {
    return undefined;
  }
}

export default async function ProductsPage({ params }: LangParams) {
  const lang = await langOf(params);
  const initial = await fetchInitialCatalog();
  return (
    <>
      <Header lang={lang} path="products/" />
      <main id="main">
        <ProductsBrowser lang={lang} initial={initial} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
