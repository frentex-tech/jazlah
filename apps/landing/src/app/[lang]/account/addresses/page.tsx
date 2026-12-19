import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Customer } from "@/features/customer/Customer";
import { langOf, type LangParams } from "@/seo";
import { customer } from "@/content/customer";
const page = "addresses";
export async function generateMetadata({ params }: LangParams) {
  return {
    robots: { index: false, follow: false },
    title: customer[await langOf(params)][page],
  };
}
export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="account/addresses/" />
      <Customer page={page} lang={lang} />
      <Footer lang={lang}/>
    </>
  );
}
