import { reservedAnimalAllowedActions } from './reserved-animal-allowed-actions';
import type { ReservedAnimalActionContext } from './reserved-animal-action-context.type';

const linkable: ReservedAnimalActionContext = {
  vendorIsPlatform: true,
  occasionsFlagOn: true,
  hasLinkableOccasionRequest: true,
};

describe('reservedAnimalAllowedActions', () => {
  it('offers pay_deposit and cancel while reserved', () => {
    expect(reservedAnimalAllowedActions('reserved', linkable)).toEqual([
      'pay_deposit',
      'cancel',
    ]);
  });
  it('offers schedule, link_occasion and cancel when linking holds', () => {
    expect(reservedAnimalAllowedActions('deposit_paid', linkable)).toEqual([
      'schedule',
      'link_occasion',
      'cancel',
    ]);
  });
  it.each([
    ['a non-platform vendor', { vendorIsPlatform: false }],
    ['the occasions flag off', { occasionsFlagOn: false }],
    ['no open request', { hasLinkableOccasionRequest: false }],
  ])('leaves link_occasion out for %s', (_, change) => {
    expect(
      reservedAnimalAllowedActions('deposit_paid', { ...linkable, ...change }),
    ).toEqual(['schedule', 'cancel']);
  });
  it.each([
    'scheduled',
    'linked_occasion',
    'slaughtered',
    'cancelled',
  ] as const)('offers nothing when %s', (status) => {
    expect(reservedAnimalAllowedActions(status, linkable)).toEqual([]);
  });
});
