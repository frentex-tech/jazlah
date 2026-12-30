import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { langOf, pageMetadata } from "@/seo";
import { chat } from "@/content/chat";
import { Chat } from "@/features/chat/Chat";
import { Suspense } from "react";
type Props = { params: Promise<{ lang: string; id: string }> };
export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    `chat/${(await params).id}/`,
    chat[lang].title,
    chat[lang].title,
  );
}
export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`chat/${(await params).id}/`} />
      <main id="main" className="on-light wrap min-h-page py-s16 md:py-s24">
        <Suspense>
          <Chat lang={lang} id={(await params).id} />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </>
  );
}
