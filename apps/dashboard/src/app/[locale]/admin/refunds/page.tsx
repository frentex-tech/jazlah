import { StuckRefundsQueue } from '@/features/refunds/stuck-refunds-queue';

export default async function AdminStuckRefundsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <StuckRefundsQueue locale={locale} />;
}
