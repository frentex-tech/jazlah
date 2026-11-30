import { setRequestLocale } from 'next-intl/server';
import { Overview } from '@/features/home/overview';

// The vendor's home: the admin overview's figures for the store (GET /v1/vendor/dashboard/overview); no frame of its own.
export default async function VendorHome({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <Overview panel="vendor" />;
}
