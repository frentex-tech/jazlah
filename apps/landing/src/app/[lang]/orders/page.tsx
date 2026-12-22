import { langOf } from "@/seo";
import { ordersCopy } from "@/content/orders";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AccountShell } from "@/components/AccountShell";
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
      <AccountShell lang={lang} path="orders/" title={ordersCopy[lang].title}>
        <OrdersList lang={lang} />
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
