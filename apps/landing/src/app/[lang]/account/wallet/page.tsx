import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { walletCopy } from "@/content/wallet";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { WalletView } from "@/features/wallet/WalletView";
import { langOf, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return {
    title: walletCopy[lang].metaTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="account/wallet/" />
      <AccountShell
        lang={lang}
        path="account/wallet/"
        title={walletCopy[lang].title}
      >
        <FeatureGate name="wallet" lang={lang}>
          <WalletView lang={lang} />
        </FeatureGate>
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
