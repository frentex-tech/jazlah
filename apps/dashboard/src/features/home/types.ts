import type { Schemas } from '@/api/client';

export type AdminOverview = Schemas['AdminDashboardOverviewResponseDto'];
export type VendorOverview = Schemas['VendorDashboardOverviewResponseDto'];
export type Overview = AdminOverview | VendorOverview;
export const RANGES = ['7d', '14d', '30d'] as const;
export type Range = (typeof RANGES)[number];
