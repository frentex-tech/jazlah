import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { VendorStories } from '@/features/stories/vendor-stories';

// «قصصي» (STY-MOB-1 #177): the store's stories and «قصة جديدة». Hidden while `features.vendorStories` is off.
export default async function Stories({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('vendorStories', locale);
  return <VendorStories />;
}
