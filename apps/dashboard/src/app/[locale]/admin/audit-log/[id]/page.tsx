import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { z } from 'zod';
import { requireFeature } from '@/features/flags/backend';
import { AuditDiff } from '@/features/staff/audit-diff';

// ADM-DSH-1: one audit entry with its change diff (135:62363 and its states). Hidden while `staffRoles` is off.
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!z.uuid().safeParse(id).success) notFound();
  await requireFeature('staffRoles', locale);
  return <AuditDiff id={id} />;
}
