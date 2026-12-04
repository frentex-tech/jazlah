import { codSettlementTotal } from './cod-settlement-total';
const COLLECTED = {
  provider: 'manual',
  status: 'delivered',
  collectedHalalas: 1001,
  reserved: false,
} as const;
describe('codSettlementTotal', () => {
  it('sums exact collected halalas, including one halala', () =>
    expect(
      codSettlementTotal('manual', [
        COLLECTED,
        { ...COLLECTED, collectedHalalas: 1 },
      ]).halalas,
    ).toBe(1002));
  it.each([
    { ...COLLECTED, provider: 'other' },
    { ...COLLECTED, status: 'in_transit' as const },
    { ...COLLECTED, collectedHalalas: null },
    { ...COLLECTED, collectedHalalas: 0 },
    { ...COLLECTED, reserved: true },
  ])('rejects an ineligible collection %j', (row) =>
    expect(() => codSettlementTotal('manual', [row])).toThrow(),
  );
  it('rejects an empty batch', () =>
    expect(() => codSettlementTotal('manual', [])).toThrow());
});
