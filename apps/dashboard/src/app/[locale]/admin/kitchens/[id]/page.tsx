import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { KitchenForm } from '@/features/kitchens/kitchen-form';

// KIT-DSH-1: one kitchen, edit (no Figma frame). Hidden while the `kitchens` flag is off; staff area `kitchens`.
export default async function Kitchen({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireFeature('kitchens', locale);
  return <KitchenForm id={id} />;
}
