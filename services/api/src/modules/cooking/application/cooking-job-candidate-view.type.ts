import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A kitchen in a job's picker, with why it fits or not (contract kitchens.md §5.7). */
export type CookingJobCandidateView = Readonly<{
  kitchenId: string;
  name: LocalizedText;
  status: 'active' | 'paused';
  remaining: number;
  servesZone: boolean;
  cooksDishes: boolean;
  distanceKm: number | null;
  available: boolean;
}>;
