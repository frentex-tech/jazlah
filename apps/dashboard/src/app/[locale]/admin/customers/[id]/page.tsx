import { setRequestLocale } from 'next-intl/server';
import { CustomerDetail } from '@/features/customers/customer-detail';

// «تفاصيل العميل» (ADM-DSH-2, 135:51930 and its states).
export default async function CustomerPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <CustomerDetail id={id} />;
}
