import { setRequestLocale } from 'next-intl/server';
import { CustomersList } from '@/features/customers/customers-list';

// «العملاء» (ADM-DSH-2, 135:50429 and its states).
export default async function CustomersPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <CustomersList />;
}
