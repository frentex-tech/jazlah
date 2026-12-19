import type { Metadata } from 'next';
import { cartCopy } from '@/content/cart';
import { langOf, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CheckoutPlaceholder } from '@/features/cart/CheckoutPlaceholder';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await langOf(params);
  return {
    title: cartCopy[lang].checkoutMeta.title,
    description: cartCopy[lang].checkoutMeta.description,
    robots: { index: false, follow: false },
  };
}

export default async function CheckoutPage({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="checkout/" />
      <main id="main">
        <CheckoutPlaceholder lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
