import { langOf } from "@/seo";
import { ordersCopy } from "@/content/orders";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OrdersList } from "@/features/orders/OrdersList";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: ordersCopy[lang].title,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="orders/" />
      <main id="main" className="on-light wrap min-h-page py-s40">
        <div className="mx-auto max-w-s70ch">
          <h1 className="display mb-s24 text-web-3xl text-ink">
            {ordersCopy[lang].title}
          </h1>
          <OrdersList lang={lang} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
