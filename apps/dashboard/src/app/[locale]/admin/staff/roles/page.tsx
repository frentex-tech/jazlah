import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { RolesMatrix } from '@/features/staff/roles-matrix';

// ADM-DSH-1: the permissions matrix (135:60566 and its states). Hidden while the `staffRoles` flag is off; the permission checks apply either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('staffRoles', locale);
  return <RolesMatrix />;
}
