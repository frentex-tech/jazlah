import { setRequestLocale } from 'next-intl/server';
import { CodSettlements } from '@/features/delivery/cod-settlements';

// DLV-DSH-1: cash on delivery settlements (135:57024). The API checks the `finance` permission.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CodSettlements />;
}
