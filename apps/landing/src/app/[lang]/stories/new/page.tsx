import { Suspense } from "react";
import { Skeleton } from "@jazlah/ui";
import { langOf } from "@/seo";
import { storiesCopy } from "@/content/stories";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { NewStoryView } from "@/features/stories/NewStoryView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: storiesCopy[lang].newTitle,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="stories/new/" />
      <main id="main">
        <Suspense fallback={<Skeleton />}>
          <NewStoryView lang={lang} />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </>
  );
}
