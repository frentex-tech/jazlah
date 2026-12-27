import { z } from 'zod';
import { setRequestLocale } from 'next-intl/server';
import { ordersBackend } from '@/features/orders/backend';
import { OrdersBoard } from '@/features/orders/orders-board';

// VOP-DSH-1: «الطلبات المباشرة» (135:39184 and its states).
export default async function Board({ params, searchParams }: { searchParams: Promise<{ date?: string | string[] }>; params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const { date } = await searchParams;
  const initialDate = z.iso.date().safeParse(date).data;
  return <OrdersBoard key={initialDate} initialDate={initialDate} panel="vendor" live={!!ordersBackend().watch} />;
}
