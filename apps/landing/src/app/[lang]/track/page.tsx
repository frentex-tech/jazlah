import { langOf, type LangParams } from "@/seo";
import { ordersCopy } from "@/content/orders";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { TrackOrders } from "@/features/orders/TrackOrders";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: ordersCopy[lang].track.title,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  const t = ordersCopy[lang].track;
  return (
    <>
      <Header lang={lang} path="track/" />
      <main id="main" className="on-light wrap min-h-page py-s40">
        <h1 className="display text-web-4xl text-ink">{t.title}</h1>
        <p className="mb-s28 mt-s8 text-ink-2">{t.lead}</p>
        <TrackOrders lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
