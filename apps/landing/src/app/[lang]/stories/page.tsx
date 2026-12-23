import { langOf } from "@/seo";
import { storiesCopy } from "@/content/stories";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StoriesFeed } from "@/features/stories/StoriesFeed";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: storiesCopy[lang].feedTitle,
    description: storiesCopy[lang].feedSubtitle,
  };
}

export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="stories/" />
      <main id="main">
        <StoriesFeed lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
