import { orderSourceOf } from './order-source-of';

describe('orderSourceOf', () => {
  it('is occasion for an occasion order with a linked animal', () => {
    expect(
      orderSourceOf({ reservedAnimalId: 'a', occasionRequestId: 'o' }),
    ).toBe('occasion');
  });

  it('is animal with only a reserved animal', () => {
    expect(
      orderSourceOf({ reservedAnimalId: 'a', occasionRequestId: null }),
    ).toBe('animal');
  });

  it('is occasion with only an occasion request', () => {
    expect(
      orderSourceOf({ reservedAnimalId: null, occasionRequestId: 'o' }),
    ).toBe('occasion');
  });

  it('is cart otherwise', () => {
    expect(
      orderSourceOf({ reservedAnimalId: null, occasionRequestId: null }),
    ).toBe('cart');
  });
});
