import { langOf } from "@/seo";
import { complaintsCopy } from "@/content/complaints";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { ComplaintForm } from "@/features/complaints/ComplaintForm";

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: complaintsCopy[lang].formTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`orders/${id}/complaint/`} />
      <main id="main" className="on-light wrap min-h-page py-s40">
        <FeatureGate name="complaints" lang={lang}>
          <div className="mx-auto max-w-s70ch">
            <h1 className="display mb-s24 text-web-4xl text-ink">
              {complaintsCopy[lang].formTitle}
            </h1>
            <ComplaintForm lang={lang} orderId={id} />
          </div>
        </FeatureGate>
      </main>
      <Footer lang={lang} />
    </>
  );
}
