import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { animalsCopy } from "@/content/animals";
import { AnimalResult } from "@/features/animals/AnimalResult";
import { langOf, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: animalsCopy[lang].meta.resultTitle,
    description: animalsCopy[lang].meta.resultDescription,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="animals/result/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <div className="mx-auto max-w-s70ch">
          <h1 className="display mb-s24 text-web-3xl text-ink">
            {animalsCopy[lang].deposit.dialogTitle}
          </h1>
          <Suspense>
            <AnimalResult lang={lang} />
          </Suspense>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
