import { langOf, type LangParams } from "@/seo";
import { Examples } from "./Examples";
import { gallery } from "@/content/gallery";

export async function generateMetadata({ params }: LangParams) {
  return {
    title: gallery[await langOf(params)].title,
    robots: { index: false, follow: false },
  };
}

export default async function Gallery({ params }: LangParams) {
  return <Examples lang={await langOf(params)} />;
}
