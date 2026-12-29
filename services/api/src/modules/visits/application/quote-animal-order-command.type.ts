import type { PRODUCT_PACKAGINGS } from '@modules/catalog';
import type { AnimalFulfilment } from './animal-fulfilment.type';

/** The slaughter choices an animal order is priced from (animals.md §4.3). */
export type QuoteAnimalOrderCommand = Readonly<{
  userId: string;
  animalId: string;
  fulfilment: AnimalFulfilment;
  cuttingStyleId: string | null;
  packaging: (typeof PRODUCT_PACKAGINGS)[number] | null;
  exclusionItemIds: readonly string[];
  notes: string | null;
}>;
