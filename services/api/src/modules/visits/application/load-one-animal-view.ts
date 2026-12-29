import type { ReservedAnimal } from '../domain/reserved-animal.type';
import type { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/** The view of one animal (`ReservedAnimalViewLoader.load` of one). */
export async function loadOneAnimalView(
  views: Pick<ReservedAnimalViewLoader, 'load'>,
  animal: ReservedAnimal,
  audience: 'customer' | 'vendor',
): Promise<ReservedAnimalView> {
  const [view] = await views.load([animal], audience);
  if (view === undefined) throw new RangeError('One animal, one view');
  return view;
}
