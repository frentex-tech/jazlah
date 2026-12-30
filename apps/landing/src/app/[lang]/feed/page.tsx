import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { langOf, pageMetadata } from "@/seo";
import { feed } from "@/content/feed";
import { Market } from "@/features/feed/Market";
import { Suspense } from "react";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return pageMetadata(lang, `feed/`, feed[lang].title, feed[lang].title);
}
export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`feed/`} />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <Suspense>
          <Market lang={lang} />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </>
  );
}
