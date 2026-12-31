import { Header } from "@/components/Header";
import { langOf, pageMetadata } from "@/seo";
import { chat } from "@/content/chat";
import { Chat } from "@/features/chat/Chat";
import { Suspense } from "react";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return pageMetadata(lang, `chat/`, chat[lang].title, chat[lang].title);
}
export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path={`chat/`} />
      <main id="main" className="chat-page on-light">
        <Suspense>
          <Chat lang={lang} />
        </Suspense>
      </main>
    </>
  );
}
