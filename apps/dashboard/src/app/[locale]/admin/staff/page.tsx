import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { StaffList } from '@/features/staff/staff-list';

// ADM-DSH-1: staff accounts (135:59822 and its states). Hidden while the `staffRoles` flag is off; the permission checks apply either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('staffRoles', locale);
  return <StaffList />;
}
