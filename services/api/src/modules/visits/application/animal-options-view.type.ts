import type { PublicProductView } from '@modules/catalog';
import type { PickupTerms } from '@modules/scheduling';

/** The slaughter choices of an animal (animals.md §4.3): its product as the public sees it now, and its vendor's pickup. */
export type AnimalOptionsView = Readonly<{
  product: PublicProductView['product'];
  pickup: PickupTerms;
}>;
