import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { visitsCopy } from "@/content/visits";
import { VisitsHub } from "@/features/visits/VisitsHub";
import { langOf, pageMetadata, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "visits/",
    visitsCopy[lang].meta.hubTitle,
    visitsCopy[lang].meta.hubDescription,
  );
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="visits/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <VisitsHub lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
