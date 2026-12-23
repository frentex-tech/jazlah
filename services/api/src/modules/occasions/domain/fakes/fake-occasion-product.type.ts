import type { OccasionLineNames } from '../occasion-line-names.type';
import type { OccasionLineRefusal } from '../occasion-line-refusal.type';

/** A product the fake catalog sells: its unit price, first options and names. */
export type FakeOccasionProduct = Readonly<{
  unitHalalas: number;
  firstCuttingStyleId: string | null;
  firstPackaging: string | null;
  names: OccasionLineNames;
  /** Every line of this product is refused so. */
  refusal?: OccasionLineRefusal;
}>;
