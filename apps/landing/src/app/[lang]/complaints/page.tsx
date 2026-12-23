import { langOf } from "@/seo";
import { complaintsCopy } from "@/content/complaints";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AccountShell } from "@/components/AccountShell";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { ComplaintsList } from "@/features/complaints/ComplaintsList";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: complaintsCopy[lang].listTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="complaints/" />
      <AccountShell
        lang={lang}
        path="complaints/"
        title={complaintsCopy[lang].listTitle}
      >
        <FeatureGate name="complaints" lang={lang}>
          <ComplaintsList lang={lang} />
        </FeatureGate>
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
