import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { KitchenForm } from '@/features/kitchens/kitchen-form';

// KIT-DSH-1: a new kitchen (no Figma frame). Hidden while the `kitchens` flag is off; staff area `kitchens`.
export default async function NewKitchen({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('kitchens', locale);
  return <KitchenForm />;
}
