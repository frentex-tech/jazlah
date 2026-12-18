import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { z } from 'zod';
import { ComplaintDetail } from '@/features/complaints/complaint-detail';
import { requireFeature, serverFlags } from '@/features/flags/backend';

// CAN-DSH-1: one complaint (135:54034 and its states). Hidden while the `complaints` flag is off.
export default async function ComplaintPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!z.uuid().safeParse(id).success) notFound();
  await requireFeature('complaints', locale);
  return <ComplaintDetail id={id} wallet={(await serverFlags(locale)).wallet} />;
}
