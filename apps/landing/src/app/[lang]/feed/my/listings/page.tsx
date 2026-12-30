import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { langOf, pageMetadata } from "@/seo";
import { feed } from "@/content/feed";
import { Owner } from "@/features/feed/Owner";
import { Suspense } from "react";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    `feed/my/listings/`,
    feed[lang].myListings,
    feed[lang].title,
  );
}
export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`feed/my/listings/`} />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <Suspense>
          <Owner lang={lang} mode="myListings" />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </>
  );
}
