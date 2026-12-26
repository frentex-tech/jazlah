import { Money } from '@common/money/money';
import type { FeedUnit } from './feed-unit.type';

const KG_PER_UNIT: Readonly<Record<'ton' | 'kg', number>> = {
  ton: 1000,
  kg: 1,
};

/**
 * feed.md §3.2: the unit price over the unit's weight, rounded half up to the halala.
 * The weight is `unitWeightKg` for bale and bag, 1000 for ton and 1 for kg; null for a
 * bale or bag with no weight.
 */
export function pricePerKgHalalas(
  priceHalalasPerUnit: number,
  unit: FeedUnit,
  unitWeightKg: number | null,
): number | null {
  const weightKg =
    unit === 'ton' || unit === 'kg' ? KG_PER_UNIT[unit] : unitWeightKg;
  return weightKg === null
    ? null
    : Money.of(priceHalalasPerUnit).multiplyByFraction(1, weightKg).halalas;
}
