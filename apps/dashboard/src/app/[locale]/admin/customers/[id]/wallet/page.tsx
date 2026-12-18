import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { z } from 'zod';
import { requireFeature } from '@/features/flags/backend';
import { CustomerWallet } from '@/features/wallet/customer-wallet';

// CAN-DSH-1: a customer's wallet (no Figma frame). Hidden while the `wallet` flag is off.
export default async function WalletPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!z.uuid().safeParse(id).success) notFound();
  await requireFeature('wallet', locale);
  return <CustomerWallet customerId={id} />;
}
