import type { OccasionFulfilment } from './occasion-fulfilment.type';

/** An operations closed day, as the day rules read it. */
export type OccasionClosedDay = Readonly<{
  date: string;
  scope: 'both' | OccasionFulfilment;
}>;
