import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { animalsCopy } from "@/content/animals";
import { AnimalDetail } from "@/features/animals/AnimalDetail";
import { langOf, type LangParams } from "@/seo";

type Props = {
  params: Promise<{ lang: string; id: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { lang: rawLang } = await params;
  const lang = await langOf(Promise.resolve({ lang: rawLang }));
  return {
    title: animalsCopy[lang].meta.detailTitle,
    description: animalsCopy[lang].meta.detailDescription,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const { lang: rawLang, id } = await params;
  const lang = await langOf(
    Promise.resolve({ lang: rawLang }) as LangParams["params"],
  );
  return (
    <>
      <Header lang={lang} path={`animals/${id}/`} />
      <AccountShell
        lang={lang}
        path={`animals/${id}/`}
        title={animalsCopy[lang].list.heading}
      >
        <AnimalDetail lang={lang} id={id} />
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
