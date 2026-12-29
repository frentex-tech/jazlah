import { reservedAnimalVendorActions } from './reserved-animal-vendor-actions';

describe('reservedAnimalVendorActions', () => {
  it.each(['reserved', 'deposit_paid'] as const)(
    'offers cancel when %s',
    (status) => {
      expect(reservedAnimalVendorActions(status)).toEqual(['cancel']);
    },
  );
  it.each([
    'scheduled',
    'linked_occasion',
    'slaughtered',
    'cancelled',
  ] as const)('offers nothing when %s', (status) => {
    expect(reservedAnimalVendorActions(status)).toEqual([]);
  });
});
