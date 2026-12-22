import { langOf } from "@/seo";
import { ordersCopy } from "@/content/orders";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OrderDetail } from "@/features/orders/OrderDetail";

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: ordersCopy[lang].detailTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`orders/${id}/`} />
      <main id="main" className="on-light wrap min-h-page py-s40">
        <div className="mx-auto max-w-s70ch">
          <h1 className="display mb-s24 text-web-3xl text-ink">
            {ordersCopy[lang].detailTitle}
          </h1>
          <OrderDetail lang={lang} id={id} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
