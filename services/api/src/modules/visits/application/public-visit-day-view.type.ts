import type { PublicVisitSlotView } from './public-visit-slot-view.type';

/** A day as customers see it (§3.1): a closed day has no slots. */
export type PublicVisitDayView = Readonly<{
  date: string;
  closed: boolean;
  slots: readonly PublicVisitSlotView[];
}>;
