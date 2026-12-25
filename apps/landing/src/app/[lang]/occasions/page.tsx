import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { occasionsCopy } from "@/content/occasions";
import { OccasionsHub } from "@/features/occasions/OccasionsHub";
import { langOf, pageMetadata, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "occasions/",
    occasionsCopy[lang].meta.hubTitle,
    occasionsCopy[lang].meta.hubDescription,
  );
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="occasions/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <OccasionsHub lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
