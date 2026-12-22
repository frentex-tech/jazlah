import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { fetchPublicProduct } from "@/catalog-server";
import { langOf } from "@/seo";

export const revalidate = 300;

type Props = {
  children: ReactNode;
  params: Promise<{ lang: string; id: string }>;
};

export default async function ProductDetailLayout({ children, params }: Props) {
  const { id } = await params;
  await langOf(params);
  const res = await fetchPublicProduct(id);
  if (res.status === "not_found") notFound();
  return children;
}
