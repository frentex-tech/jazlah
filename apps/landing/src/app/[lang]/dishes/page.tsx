import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { cookingCopy } from "@/content/cooking";
import { DishesBrowser } from "@/features/cooking/DishesBrowser";
import { langOf, pageMetadata, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "dishes/",
    cookingCopy[lang].title,
    cookingCopy[lang].description,
  );
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="dishes/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <DishesBrowser lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
