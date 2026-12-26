import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { adhaCopy } from "@/content/adha";
import { AdhaSeasonView } from "@/features/adha/AdhaSeasonView";
import { langOf, pageMetadata, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "adha/",
    adhaCopy[lang].title,
    adhaCopy[lang].description,
  );
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="adha/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <AdhaSeasonView lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
