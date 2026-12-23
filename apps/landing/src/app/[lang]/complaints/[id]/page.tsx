import { langOf } from "@/seo";
import { complaintsCopy } from "@/content/complaints";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AccountShell } from "@/components/AccountShell";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { ComplaintDetail } from "@/features/complaints/ComplaintDetail";

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: complaintsCopy[lang].detailTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`complaints/${id}/`} />
      <AccountShell
        lang={lang}
        path={`complaints/${id}/`}
        title={complaintsCopy[lang].detailTitle}
      >
        <FeatureGate name="complaints" lang={lang}>
          <ComplaintDetail lang={lang} id={id} />
        </FeatureGate>
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
