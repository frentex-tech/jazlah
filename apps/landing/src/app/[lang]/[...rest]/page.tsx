import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { langOf, type LangParams } from "@/seo";

export const dynamicParams = true;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function CatchAllNotFound({ params }: LangParams) {
  await langOf(params);
  notFound();
}
