import type { OccasionStatusCounts } from '../domain/occasion-status-counts.type';

/** The admin counts (contract §5.2): requests per status, and how many balances are overdue (0 until #122). */
export type AdminOccasionCounts = OccasionStatusCounts &
  Readonly<{ balanceOverdue: number }>;
