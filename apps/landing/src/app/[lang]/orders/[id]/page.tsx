import { langOf } from "@/seo";
import { checkoutCopy } from "@/content/checkout";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Placeholder } from "@/features/checkout/Placed";
type Props = { params: Promise<{ lang: string; id: string }> };
export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: checkoutCopy[lang].orders.trackTitle,
    robots: { index: false, follow: false },
  };
}
export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  const { id } = await params;
  return (
    <>
      <Header lang={lang} path={`orders/${id}/`} />
      <main id="main" className="wrap py-s40">
        <div className="mx-auto max-w-s70ch">
          <h1 className="display mb-s20 text-web-3xl text-brand">
            {checkoutCopy[lang].orders.trackTitle}
          </h1>
          <Placeholder lang={lang} tracking />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
