import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { visitsCopy } from "@/content/visits";
import { VisitDetail } from "@/features/visits/VisitDetail";
import { langOf, type LangParams } from "@/seo";

type Props = {
  params: Promise<{ lang: string; id: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { lang: rawLang } = await params;
  const lang = await langOf(Promise.resolve({ lang: rawLang }));
  return {
    title: visitsCopy[lang].meta.detailTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const { lang: rawLang, id } = await params;
  const lang = await langOf(Promise.resolve({ lang: rawLang }) as LangParams["params"]);
  return (
    <>
      <Header lang={lang} path={`visits/my/${id}/`} />
      <AccountShell
        lang={lang}
        path={`visits/my/${id}/`}
        title={visitsCopy[lang].my.title}
      >
        <VisitDetail lang={lang} id={id} />
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
