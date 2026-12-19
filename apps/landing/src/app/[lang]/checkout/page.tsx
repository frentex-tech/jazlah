import type { Metadata } from 'next';
import { checkoutCopy } from '@/content/checkout';
import { langOf, type LangParams } from '@/seo';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CheckoutView } from '@/features/checkout/CheckoutView';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await langOf(params);
  return {
    title: checkoutCopy[lang].meta.title,
    description: checkoutCopy[lang].meta.description,
    robots: { index: false, follow: false },
  };
}

export default async function CheckoutPage({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="checkout/" />
      <main id="main">
        <CheckoutView lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
