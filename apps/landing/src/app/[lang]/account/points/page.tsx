import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { loyaltyCopy } from "@/content/loyalty";
import { PointsView } from "@/features/loyalty/PointsView";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { langOf, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: loyaltyCopy[lang].metaTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="account/points/" />
      <AccountShell
        lang={lang}
        path="account/points/"
        title={loyaltyCopy[lang].title}
      >
        <FeatureGate name="loyalty" lang={lang}>
          <PointsView lang={lang} />
        </FeatureGate>
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
