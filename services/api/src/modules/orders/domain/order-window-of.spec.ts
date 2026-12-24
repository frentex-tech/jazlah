import { orderWindowOf } from './order-window-of';

describe('orderWindowOf', () => {
  const slot = { slotStart: '13:00', slotEnd: '17:00' };
  const stored = { start: '07:00', end: '11:00' };

  it('answers the stored window of an ordinary order, null for pickup', () => {
    expect(orderWindowOf({ window: stored }, null)).toEqual(stored);
    expect(orderWindowOf({ window: null }, null)).toBeNull();
  });

  it('answers the slot’s window for an Adha pickup order, which stores none', () => {
    expect(orderWindowOf({ window: null }, slot)).toEqual({
      start: '13:00',
      end: '17:00',
    });
  });

  it('answers the request’s window for an occasion pickup order, which stores none, and the stored one otherwise', () => {
    const request = { start: '12:00', end: '14:00' };
    expect(orderWindowOf({ window: null }, null, request)).toEqual(request);
    expect(orderWindowOf({ window: stored }, null, request)).toEqual(stored);
  });

  it('answers the slot’s window for an Adha delivery order, as the season now has it', () => {
    expect(orderWindowOf({ window: stored }, slot)).toEqual({
      start: '13:00',
      end: '17:00',
    });
  });
});
