import { setRequestLocale } from 'next-intl/server';
import { ordersBackend } from '@/features/orders/backend';
import { OrdersBoard } from '@/features/orders/orders-board';

// VOP-DSH-1: «الطلبات المباشرة» (135:39184 and its states).
export default async function Board({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <OrdersBoard panel="vendor" live={!!ordersBackend().watch} />;
}
