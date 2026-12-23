import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { charityCopy } from "@/content/charity";
import { CharityResult } from "@/features/charity/CharityResult";
import { langOf, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: charityCopy[lang].meta.resultTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="charity/result/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <div className="mx-auto max-w-s70ch">
          <h1 className="display mb-s24 text-web-3xl text-ink">
            {charityCopy[lang].result.heading}
          </h1>
          <Suspense>
            <CharityResult lang={lang} />
          </Suspense>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
