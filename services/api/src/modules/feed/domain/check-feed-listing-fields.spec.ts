import { AppError } from '@common/errors/app-error';
import { checkFeedListingFields } from './check-feed-listing-fields';
import type { FeedListingFields } from './feed-listing-fields.type';

const FIELDS: FeedListingFields = {
  typeId: 'type-1',
  title: 'برسيم',
  description: null,
  quantity: 120,
  minOrderQuantity: 10,
  unit: 'bale',
  unitWeightKg: 20,
  priceHalalasPerUnit: 3800,
  city: 'الخرج',
  latitude: 24.15,
  longitude: 47.33,
  imageMediaIds: ['m'],
  deliveryAvailable: true,
  deliveryNotes: 'داخل الخرج',
};

function faultOf(fields: FeedListingFields): unknown {
  try {
    checkFeedListingFields(fields);
    return null;
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
}

describe('checkFeedListingFields', () => {
  it('passes a whole listing', () => {
    expect(faultOf(FIELDS)).toBeNull();
    expect(
      faultOf({
        ...FIELDS,
        minOrderQuantity: 120,
        unit: 'ton',
        unitWeightKg: null,
      }),
    ).toBeNull();
  });

  it.each([
    [
      'a weight on ton',
      { unit: 'ton' as const },
      'unitWeightKg',
      'onlyForBaleOrBag',
    ],
    [
      'a weight on kg',
      { unit: 'kg' as const },
      'unitWeightKg',
      'onlyForBaleOrBag',
    ],
    [
      'a minimum over the quantity',
      { minOrderQuantity: 121 },
      'minOrderQuantity',
      'atMostQuantity',
    ],
    [
      'notes without delivery',
      { deliveryAvailable: false },
      'deliveryNotes',
      'onlyWithDelivery',
    ],
  ])('refuses %s', (_label, change, field, constraint) => {
    expect(faultOf({ ...FIELDS, ...change })).toEqual([
      'VALIDATION_FAILED',
      [{ field, constraints: [constraint] }],
    ]);
  });
});
