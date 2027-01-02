import { Suspense } from "react";
import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { visitsCopy } from "@/content/visits";
import { MyVisits } from "@/features/visits/MyVisits";
import { langOf, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: visitsCopy[lang].meta.myTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="visits/my/" />
      <AccountShell lang={lang} path="visits/my/" title={visitsCopy[lang].my.title}>
        <Suspense>
          <MyVisits lang={lang} />
        </Suspense>
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
