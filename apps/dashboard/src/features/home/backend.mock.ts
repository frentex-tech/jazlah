// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts, so a production
// build leaves it out. Fixed figures in the API's shapes; an admin token ending in «-limited» is PERMISSION_DENIED.
import { headers } from 'next/headers';
import { mockVendors } from '@/features/admin-vendors/backend.mock';
import { mockCooking } from '@/features/cooking/backend.mock';
import { addDays, riyadhToday } from '@/lib/date';
import type { HomeBackend } from './backend';
import type { AdminOverview, Range, VendorOverview } from './types';

const days = (range: Range) => {
  const n = Number(range.slice(0, -1));
  const today = Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date()));
  return Array.from({ length: n }, (_, i) => ({ date: new Date(today - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10), orders: 95 + ((i * 37) % 40) }));
};

function commonOverview(range: Range): Omit<VendorOverview, 'waitingOrders' | 'products'> {
  return {
    range,
    orders: { today: 128, yesterday: 114, changePercent: 12.3 },
    revenue: { todayHalalas: 4835000, yesterdayHalalas: 4476852, changePercent: 8 },
    averageOrderValue: { todayHalalas: 37773, yesterdayHalalas: 38967, changePercent: -3.1 },
    onTimeDelivery: { todayPercent: 94, yesterdayPercent: 96, changePoints: -2 },
    ordersPerDay: days(range),
    todayByStatus: { delivered: 79, preparing: 28, onTheWay: 15, cancelled: 6 },
  };
}

export const mockHome: HomeBackend & { __home: true } = {
  __home: true,
  async admin(token, _l, range) {
    if (token.endsWith('-limited')) return { ok: false, code: 'PERMISSION_DENIED', status: 403 };
    const sales = [1842000, 1415000, 964000];
    const topVendors = [...mockVendors.values()].slice(0, 3).map((v, i) => ({ vendorId: v.id, name: v.name, salesHalalas: sales[i]!, orders: 41 - i * 9 }));
    // KIT-DSH-1: §7 `cookingJobsWithoutKitchen` from the cooking mock (today and tomorrow's `noKitchen`); 0 when the flag is off.
    const noKitchen = async (date: string) => { const r = await mockCooking.summary(token, 'ar', { date }); return r.ok ? r.data.noKitchen.count : 0; };
    const cookingJobsWithoutKitchen = (await noKitchen(riyadhToday())) + (await noKitchen(addDays(riyadhToday(), 1)));
    const data: AdminOverview = { ...commonOverview(range), topVendors, attention: { openComplaints: 1, lateShipments: 3, payoutsAwaitingApproval: 2, cookingJobsWithoutKitchen } };
    return { ok: true, data };
  },
  async vendor(_t, _l, range) {
    // Choose a store scenario from the mock page URL without changing the API request.
    const source = (await headers()).get('referer');
    const state = source && URL.canParse(source) ? new URL(source).searchParams.get('store') : null;
    const empty = state === 'empty';
    const waiting = !empty && state !== 'quiet' && state !== 'unpublished';
    return { ok: true, data: {
      ...commonOverview(range),
      waitingOrders: waiting ? { count: 1, firstDate: addDays(riyadhToday(), 1) } : { count: 0, firstDate: null },
      products: { total: empty ? 0 : 3, published: empty || state === 'unpublished' ? 0 : 2 },
    } };
  },
};
