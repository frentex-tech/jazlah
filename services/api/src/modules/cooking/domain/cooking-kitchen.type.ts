import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A kitchen as assignment weighs it on one Riyadh day (contract kitchens.md §3.1). */
export type CookingKitchen = Readonly<{
  id: string;
  name: LocalizedText;
  status: 'active' | 'paused';
  zoneIds: readonly string[];
  dishIds: readonly string[];
  dailyCapacity: number;
  /** What is booked on the day (its `kitchen_day_loads` row; 0 without one). */
  booked: number;
  latitude: number;
  longitude: number;
  /** Null when the kitchen gave none; +966 form. */
  phone: string | null;
  address: string;
}>;
