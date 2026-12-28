import { Money } from '@common/money/money';
import type { OrderSummary } from '../domain/order-summary.type';
import { toOrderSummaryResponse } from './to-order-summary-response';

const NAIMI = { ar: 'نعيمي', en: 'Naimi' };
const HARRI = { ar: 'حري', en: 'Harri' };

function summary(
  firstItemImageUrl: string | null,
  logoUrl: string | null,
): OrderSummary {
  return {
    id: 'order-1',
    number: 'JZ-261122-0042',
    userId: 'user-1',
    customer: { name: 'Abdullah', phone: '+966500000001' },
    vendorId: 'vendor-1',
    vendor: {
      name: { ar: 'م', en: 'S' },
      phone: null,
      location: null,
      city: null,
      logoUrl,
    },
    status: 'confirmed',
    orderType: 'ready_meat',
    fulfilment: 'delivery',
    fulfilmentDate: '2026-11-24',
    paymentMethod: 'cod',
    total: Money.of(196_500),
    itemCount: 4,
    itemNames: [NAIMI, HARRI],
    firstItemImageUrl,
    hasCookingJob: false,
    occasionRequestId: null,
    reservedAnimalId: null,
    deposit: Money.zero(),
    visitFeeCredit: Money.zero(),
    refundPending: Money.zero(),
    createdAt: new Date('2026-11-22T10:00:00.000Z'),
  };
}

describe('toOrderSummaryResponse', () => {
  it('shows the first line’s image and the line names and count', () => {
    const row = toOrderSummaryResponse(
      summary(
        'https://cdn.example.invalid/naimi',
        'https://cdn.example.invalid/logo',
      ),
    );

    expect(row.imageUrl).toBe('https://cdn.example.invalid/naimi');
    expect(row.itemCount).toBe(4);
    expect(row.itemNames).toEqual([NAIMI, HARRI]);
  });

  it('falls back to the store logo when the first line has no image', () => {
    expect(
      toOrderSummaryResponse(summary(null, 'https://cdn.example.invalid/logo'))
        .imageUrl,
    ).toBe('https://cdn.example.invalid/logo');
  });

  it('preserves an empty summary for a legacy order without lines', () => {
    const order = { ...summary(null, null), itemCount: 0, itemNames: [] };

    expect(toOrderSummaryResponse(order)).toMatchObject({
      imageUrl: null,
      itemCount: 0,
      itemNames: [],
    });
  });

  it('is null with neither an image nor a logo', () => {
    expect(toOrderSummaryResponse(summary(null, null)).imageUrl).toBeNull();
  });
});
