import type { Order } from '../domain/order.type';
import { deliveryRescheduleRequestOf } from './delivery-reschedule-request-of';

const cut = { id: 'cut-1', name: { ar: 'أرباع', en: 'Quarters' } };
const dish = { id: 'dish-1', name: { ar: 'مندي', en: 'Mandi' } };

function order(overrides: Partial<Order>): Order {
  // A unit test's partial double: only the fields the request reads.
  return {
    vendorId: 'vendor-1',
    orderType: 'adha',
    carcasses: 2,
    items: [
      { id: 'line-1', names: { cutting: cut, cook: null } },
      { id: 'line-2', names: { cutting: null, cook: dish } },
    ],
    ...overrides,
  } as Order;
}

describe('deliveryRescheduleRequestOf', () => {
  it('asks the season for an Adha order’s carcasses, cuts and cooking, as a reschedule (ADH-F3)', () => {
    expect(deliveryRescheduleRequestOf(order({}))).toEqual({
      vendorId: 'vendor-1',
      method: 'delivery',
      orderTypes: ['adha'],
      adha: {
        carcasses: 2,
        lines: [
          { lineId: 'line-1', cuttingStyleId: 'cut-1', cooked: false },
          { lineId: 'line-2', cuttingStyleId: null, cooked: true },
        ],
        rescheduling: true,
      },
    });
  });

  it('asks any other order’s days for its type, without an Adha demand', () => {
    expect(deliveryRescheduleRequestOf(order({ orderType: 'mixed' }))).toEqual({
      vendorId: 'vendor-1',
      method: 'delivery',
      orderTypes: ['ready_meat', 'carcass', 'cooked', 'occasion'],
    });
  });
});
