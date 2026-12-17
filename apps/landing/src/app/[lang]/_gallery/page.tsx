import { langOf, type LangParams } from "@/seo";
import { Examples } from "./Examples";
export const metadata = { robots: { index: false, follow: false } };
export default async function Gallery({ params }: LangParams) {
  return <Examples lang={await langOf(params)} />;
}
