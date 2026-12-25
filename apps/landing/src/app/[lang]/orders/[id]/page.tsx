import { Link } from "@jazlah/ui";
import { url } from "@/site";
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
        <div className="mb-s20 flex flex-wrap items-center justify-between gap-x-s24 gap-y-s8">
          <h1 className="display text-web-4xl text-ink">
            {ordersCopy[lang].detailTitle}
          </h1>
          <Link className="action-link text-web-sm" href={url(lang, "orders/")}>
            {ordersCopy[lang].notFound.back}
          </Link>
        </div>
        <OrderDetail lang={lang} id={id} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
