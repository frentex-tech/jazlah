import type { DASHBOARD_RANGES } from './dashboard-ranges.constants';

/** One overview window: `7d`, `14d` or `30d`. */
export type DashboardRange = keyof typeof DASHBOARD_RANGES;
