import { setRequestLocale } from 'next-intl/server';
import { ComplaintsList } from '@/features/complaints/complaints-list';
import { requireFeature } from '@/features/flags/backend';

// CAN-DSH-1: the complaints queue (135:52705 and its states). Hidden while the `complaints` flag is off.
export default async function ComplaintsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('complaints', locale);
  return <ComplaintsList />;
}
