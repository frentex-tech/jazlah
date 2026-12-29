import { OrderMapper } from './order.mapper';
import type { OrderSummaryRow } from './order-row.type';

const named = { id: 'dish-1', name: { ar: 'مندي', en: 'Mandi' } };

function row(
  orderType: string,
  line: { cook?: typeof named; dish?: typeof named },
  cookingJob: { id: string } | null = null,
): OrderSummaryRow {
  // A unit test's partial double: only the fields toSummary reads.
  return {
    id: 'order-1',
    number: 'JZ-261224-0001',
    userId: 'user-1',
    customerName: 'Abdullah',
    customerPhone: '+966500000001',
    vendorId: 'vendor-1',
    vendorSnapshot: {
      name: { ar: 'م', en: 'S' },
      phone: null,
      location: null,
      city: null,
    },
    status: 'new',
    orderType,
    fulfilmentMethod: 'delivery',
    fulfilmentDate: new Date('2026-12-24T00:00:00.000Z'),
    paymentMethod: 'cod',
    totalHalalas: 10_000n,
    refundPendingHalalas: 0,
    occasionRequestId: null,
    reservedAnimalId: null,
    depositHalalas: 0,
    visitFeeCreditHalalas: 0,
    createdAt: new Date('2026-12-24T08:00:00.000Z'),
    _count: { items: 1 },
    cookingJob,
    items: [
      {
        imageUrl: null,
        snapshot: {
          name: { ar: 'لحم', en: 'Meat' },
          size: { id: 's1', approxWeightGrams: 1000, tag: null },
          cutting: null,
          exclusions: [],
          ...line,
        },
      },
    ],
  } as unknown as OrderSummaryRow;
}

describe('OrderMapper.toSummary hasCookingJob', () => {
  it('is true with a job, a cooked order, a cook option or a cooked product line (§5.6)', () => {
    expect(
      OrderMapper.toSummary(row('ready_meat', {}, { id: 'job-1' }))
        .hasCookingJob,
    ).toBe(true);
    expect(OrderMapper.toSummary(row('cooked', {})).hasCookingJob).toBe(true);
    expect(
      OrderMapper.toSummary(row('occasion', { cook: named })).hasCookingJob,
    ).toBe(true);
    expect(
      OrderMapper.toSummary(row('occasion', { dish: named })).hasCookingJob,
    ).toBe(true);
  });

  it('is false for an order with no job and no cooking line', () => {
    expect(OrderMapper.toSummary(row('ready_meat', {})).hasCookingJob).toBe(
      false,
    );
  });
});
