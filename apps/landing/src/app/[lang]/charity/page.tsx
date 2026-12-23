import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { charityCopy } from "@/content/charity";
import { CharityHub } from "@/features/charity/CharityHub";
import { langOf, pageMetadata, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "charity/",
    charityCopy[lang].meta.hubTitle,
    charityCopy[lang].meta.hubDescription,
  );
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="charity/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <CharityHub lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
