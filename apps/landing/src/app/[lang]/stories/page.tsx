import { langOf, pageMetadata, type LangParams } from "@/seo";
import { storiesCopy } from "@/content/stories";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StoriesFeed } from "@/features/stories/StoriesFeed";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  const t = storiesCopy[lang];
  return pageMetadata(lang, "stories/", t.feedTitle, t.feedSubtitle);
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="stories/" />
      <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
        <StoriesFeed lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
