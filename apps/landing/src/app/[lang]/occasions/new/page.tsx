import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { occasionsCopy } from "@/content/occasions";
import { OccasionForm } from "@/features/occasions/OccasionForm";
import { langOf, pageMetadata, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "occasions/new/",
    occasionsCopy[lang].meta.newTitle,
    occasionsCopy[lang].meta.newDescription,
  );
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="occasions/new/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <Suspense>
          <OccasionForm lang={lang} />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </>
  );
}
