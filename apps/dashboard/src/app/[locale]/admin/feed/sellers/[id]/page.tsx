import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { z } from 'zod';
import { requireFeature } from '@/features/flags/backend';
import { SellerReview } from '@/features/feed/seller-review';

// #151 FED-DSH-1: one seller application. No Figma frame (moderation.md §5.2): the store review pattern (admin/vendors/[id]). Behind `feed`.
export default async function SellerPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!z.uuid().safeParse(id).success) notFound();
  await requireFeature('feed', locale);
  return <SellerReview id={id} />;
}
