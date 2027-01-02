import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { visitsCopy } from "@/content/visits";
import { VisitBooking } from "@/features/visits/VisitBooking";
import { langOf, pageMetadata, type LangParams } from "@/seo";

type Props = {
  params: Promise<{ lang: string; vendorId: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { lang: rawLang, vendorId } = await params;
  const lang = await langOf(Promise.resolve({ lang: rawLang }));
  return pageMetadata(
    lang,
    `visits/${vendorId}/`,
    visitsCopy[lang].meta.bookTitle,
    visitsCopy[lang].meta.bookDescription,
  );
}

export default async function Page({ params }: Props) {
  const { lang: rawLang, vendorId } = await params;
  const lang = await langOf(Promise.resolve({ lang: rawLang }) as LangParams["params"]);
  return (
    <>
      <Header lang={lang} path={`visits/${vendorId}/`} />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <VisitBooking lang={lang} vendorId={vendorId} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
