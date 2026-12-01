import { canMovePayment } from './payment-status-transition';

describe('canMovePayment', () => {
  it('allows the normal capture and late capture and limits refunds to captured payments', () => {
    expect(canMovePayment('initiated', 'captured')).toBe(true);
    expect(canMovePayment('failed', 'captured')).toBe(true);
    expect(canMovePayment('cancelled', 'captured')).toBe(true);
    expect(canMovePayment('captured', 'refunded')).toBe(true);
    expect(canMovePayment('initiated', 'refunded')).toBe(false);
    expect(canMovePayment('refunded', 'captured')).toBe(false);
  });
});
