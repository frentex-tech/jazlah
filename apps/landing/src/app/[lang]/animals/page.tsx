import { Suspense } from "react";
import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { animalsCopy } from "@/content/animals";
import { AnimalsList } from "@/features/animals/AnimalsList";
import { langOf, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: animalsCopy[lang].meta.listTitle,
    description: animalsCopy[lang].meta.listDescription,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="animals/" />
      <AccountShell
        lang={lang}
        path="animals/"
        title={animalsCopy[lang].list.heading}
      >
        <Suspense>
          <AnimalsList lang={lang} />
        </Suspense>
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
