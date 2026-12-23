import { assertAdhaCancelOpen } from './assert-adha-cancel-open';

describe('assertAdhaCancelOpen', () => {
  const cancelUntil = new Date('2027-05-14T04:00:00.000Z');

  it('passes up to and at the deadline', () => {
    expect(() =>
      assertAdhaCancelOpen(
        { cancelUntil },
        new Date(cancelUntil.getTime() - 1),
      ),
    ).not.toThrow();
    expect(() =>
      assertAdhaCancelOpen({ cancelUntil }, cancelUntil),
    ).not.toThrow();
  });

  it('refuses a millisecond after it, naming the deadline', () => {
    let refused: unknown;
    try {
      assertAdhaCancelOpen(
        { cancelUntil },
        new Date(cancelUntil.getTime() + 1),
      );
    } catch (error) {
      refused = error;
    }
    expect(refused).toMatchObject({
      code: 'ADHA_CANCEL_WINDOW_CLOSED',
      details: { cancelUntil: '2027-05-14T04:00:00.000Z' },
    });
  });

  it('passes an order that is not an Adha order', () => {
    expect(() =>
      assertAdhaCancelOpen(null, new Date('2030-01-01')),
    ).not.toThrow();
  });
});
