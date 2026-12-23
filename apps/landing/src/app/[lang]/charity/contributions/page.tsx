import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { charityCopy } from "@/content/charity";
import { MyContributions } from "@/features/charity/MyContributions";
import { langOf, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: charityCopy[lang].meta.contributionsTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="charity/contributions/" />
      <AccountShell
        lang={lang}
        path="charity/contributions/"
        title={charityCopy[lang].contributions.title}
      >
        <MyContributions lang={lang} />
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
