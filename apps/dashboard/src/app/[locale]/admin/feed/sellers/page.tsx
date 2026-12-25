import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { SellersList } from '@/features/feed/sellers-list';

// #151 FED-DSH-1: «طلبات البائعين». No Figma frame (moderation.md §5.2): the stores list pattern (admin/vendors). Behind `feed`.
export default async function SellersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('feed', locale);
  return <SellersList />;
}
