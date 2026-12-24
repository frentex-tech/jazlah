import { langOf } from "@/seo";
import { checkoutCopy } from "@/content/checkout";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BuySteps } from "@/features/checkout/Steps";
import { Placed } from "@/features/checkout/Placed";
type Props = { params: Promise<{ lang: string; id: string }> };
export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: checkoutCopy[lang].placed.metaTitle,
    robots: { index: false, follow: false },
  };
}
export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  const { id } = await params;
  return (
    <>
      <Header lang={lang} path={`orders/${id}/placed/`} />
      <main id="main" className="wrap py-s40">
        <div className="mx-auto max-w-s70ch">
          <div className="mb-s24 flex flex-wrap-reverse items-center justify-between gap-s16">
            <h1 className="display text-web-3xl text-ink">{checkoutCopy[lang].placed.detailsTitle}</h1>
            <BuySteps lang={lang} current={3} />
          </div>
          <Placed lang={lang} id={id} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
