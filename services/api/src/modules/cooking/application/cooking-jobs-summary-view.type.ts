/** The cooking page's header (contract kitchens.md §5.7): the day strip, the day's KPIs and the no-kitchen banner. */
export type CookingJobsSummaryView = Readonly<{
  days: readonly Readonly<{ date: string; count: number }>[];
  date: string;
  kpis: Readonly<{
    unassigned: number;
    meatPreparing: number;
    atKitchen: number;
    readyForPickup: number;
  }>;
  noKitchen: Readonly<{ count: number; assignBy: Date | null }>;
}>;
