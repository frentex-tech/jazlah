import { notFound } from "next/navigation";
import { langOf, type LangParams } from "@/seo";

export const dynamicParams = true;

export default async function CatchAllNotFound({ params }: LangParams) {
  await langOf(params);
  notFound();
}
