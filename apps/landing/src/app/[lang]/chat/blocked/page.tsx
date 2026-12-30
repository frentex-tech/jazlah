import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { langOf, pageMetadata } from "@/seo";
import { chat } from "@/content/chat";
import { Blocked } from "@/features/chat/Blocked";
import { Suspense } from "react";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    `chat/blocked/`,
    chat[lang].blocks,
    chat[lang].title,
  );
}
export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`chat/blocked/`} />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <Suspense>
          <Blocked lang={lang} />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </>
  );
}
