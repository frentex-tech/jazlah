import { Money } from '@common/money/money';
import { occasionPaymentParts } from './occasion-payment-parts';

const quoted = {
  status: 'quoted' as const,
  quoted: Money.of(302_500),
  depositPct: 30,
  quoteExpiresAt: new Date('2027-01-06T09:00:00Z'),
  orderId: null,
};
const now = new Date('2027-01-04T09:00:00Z');

describe('occasionPaymentParts', () => {
  it('has no parts until quoted', () => {
    expect(
      occasionPaymentParts({ ...quoted, quoted: null, depositPct: null }, now),
    ).toEqual([]);
  });

  it('locks both parts of a quote not accepted yet', () => {
    const parts = occasionPaymentParts(quoted, now);
    expect(parts.map((p) => [p.part, p.status, p.amount.halalas])).toEqual([
      ['deposit', 'locked', 90_750],
      ['balance', 'locked', 211_750],
    ]);
  });

  it('makes the deposit due once accepted, until the quote runs out', () => {
    const accepted = { ...quoted, status: 'accepted' as const };
    expect(occasionPaymentParts(accepted, now)[0]?.status).toBe('due');
    expect(
      occasionPaymentParts(accepted, new Date('2027-01-06T09:00:00Z'))[0]
        ?.status,
    ).toBe('locked');
  });
});
