import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { charityCopy } from "@/content/charity";
import { SacrificeDetail } from "@/features/charity/SacrificeDetail";
import { langOf, pageMetadata } from "@/seo";

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    `charity/${id}/`,
    charityCopy[lang].meta.detailTitle,
    charityCopy[lang].meta.hubDescription,
  );
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`charity/${id}/`} />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <div className="mx-auto max-w-s70ch">
          <SacrificeDetail lang={lang} id={id} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
