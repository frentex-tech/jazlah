import type { ProductFulfilment } from '@modules/catalog';

/** The season row with its days and slots, as the adha service reads it (dates at UTC midnight). */
export type AdhaSeasonRow = Readonly<{
  id: string;
  hijriYear: number;
  isActive: boolean;
  bookingOpensAt: Date;
  earlyBookingEndsAt: Date | null;
  lastBookingDate: Date;
  eidDate: Date;
  cancelUntilHoursBefore: number;
  updatedById: string;
  updatedAt: Date;
  days: readonly Readonly<{
    id: string;
    date: Date;
    methods: ProductFulfilment;
    cookingAllowed: boolean;
    allowedCutIds: readonly string[];
    slots: readonly Readonly<{
      id: string;
      startMinute: number;
      endMinute: number;
      capacity: number;
    }>[];
  }>[];
}>;
