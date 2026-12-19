import type { Metadata } from 'next';
import { cartCopy } from '@/content/cart';
import { langOf, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartView } from '@/features/cart/CartView';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await langOf(params);
  return {
    title: cartCopy[lang].meta.title,
    description: cartCopy[lang].meta.description,
    robots: { index: false, follow: false },
  };
}

export default async function CartPage({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="cart/" />
      <main id="main">
        <CartView lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
