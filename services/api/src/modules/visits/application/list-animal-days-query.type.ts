import type { FULFILMENT_METHODS } from '@modules/orders';

/** The days an animal's slaughter can be scheduled on (animals.md §4.3). */
export type ListAnimalDaysQuery = Readonly<{
  userId: string;
  animalId: string;
  method: (typeof FULFILMENT_METHODS)[number];
  deliveryAddressId: string | null;
}>;
