import { setRequestLocale } from 'next-intl/server';
import { CookingJobs } from '@/features/cooking/cooking-jobs';
import { requireFeature } from '@/features/flags/backend';

// KIT-DSH-1: «مهام الطبخ» (253:97310 and its states). Hidden while the `kitchens` flag is off; staff area `kitchens`.
export default async function CookingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('kitchens', locale);
  return <CookingJobs />;
}
