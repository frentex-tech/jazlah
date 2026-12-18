import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { AuditLog } from '@/features/staff/audit-log';

// ADM-DSH-1: the audit log (135:61502 and its states). Hidden while the `staffRoles` flag is off; the permission checks apply either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('staffRoles', locale);
  return <AuditLog />;
}
