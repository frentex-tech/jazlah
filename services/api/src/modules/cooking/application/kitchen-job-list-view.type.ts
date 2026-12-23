import type { KitchenJobView } from './kitchen-job-view.type';

/** The kitchen board (contract kitchens.md §5.8): the jobs and how many are in each column. */
export type KitchenJobListView = Readonly<{
  items: readonly KitchenJobView[];
  counts: Readonly<{
    new: number;
    cooking: number;
    ready: number;
    handedOver: number;
  }>;
}>;
