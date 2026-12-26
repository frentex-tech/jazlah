import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { occasionsCopy } from "@/content/occasions";
import { OccasionDetailView } from "@/features/occasions/OccasionDetailView";
import { langOf, pageMetadata, type LangParams } from "@/seo";

type Params = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "occasions/requests/",
    occasionsCopy[lang].meta.detailTitle,
    occasionsCopy[lang].meta.detailDescription,
  );
}

export default async function Page({ params }: Params) {
  const { lang: rawLang, id } = await params;
  const lang = await langOf(Promise.resolve({ lang: rawLang }));
  return (
    <>
      <Header lang={lang} path={`occasions/${id}/`} />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <Suspense>
          <OccasionDetailView lang={lang} id={id} />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </>
  );
}
