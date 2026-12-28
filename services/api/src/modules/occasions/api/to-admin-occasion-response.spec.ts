import { Money } from '@common/money/money';
import { adminOccasionTestKit } from '../application/admin-occasion-test-kit.fake';
import { QuoteOccasionUseCase } from '../application/quote-occasion.use-case';
import { toAdminOccasionResponse } from './to-admin-occasion-response';

it('maps an admin quote as contract Ex B shows it', async () => {
  const kit = adminOccasionTestKit();
  const request = await kit.open(8);
  kit.clock.set(new Date('2027-01-04T11:00:00.000Z'));
  const view = await new QuoteOccasionUseCase(
    kit.requests,
    kit.settings,
    kit.notices,
    kit.pickupPoints,
    kit.names,
    kit.customers,
    kit.transactions,
    kit.audit,
    kit.clock,
    kit.linkedAnimals,
  ).execute('admin-1', request.id, {
    carcassUnit: Money.of(118_000),
    services: Money.of(49_567),
    delivery: Money.of(5_000),
    note: 'شامل الذبح والتقطيع',
  });
  const body = toAdminOccasionResponse(view);
  expect(body).toMatchObject({
    number: 'OC-1001',
    status: 'quoted',
    customer: { id: 'customer-1', name: 'خالد', phone: '+966500000001' },
    summary: { ar: '8 × خروف نعيمي', en: '8 × Naemi lamb' },
    carcasses: 8,
    estimateHalalas: 1_202_500,
    quotedHalalas: 998_567,
    totalHalalas: 998_567,
    vatHalalas: 130_248,
    depositHalalas: 299_570,
    balanceHalalas: 698_997,
    quote: {
      carcassUnitHalalas: 118_000,
      quotedBy: { id: 'admin-1', name: 'سارة' },
      expiresAt: '2027-01-06T11:00:00.000Z',
    },
    payments: [
      { part: 'deposit', status: 'locked', amountHalalas: 299_570 },
      { part: 'balance', status: 'locked', amountHalalas: 698_997 },
    ],
    refunds: [],
    city: { ar: 'الرياض', en: 'الرياض' },
    paidHalalas: 0,
    balanceStatus: 'locked',
    allowedActions: ['reject'],
    orderNumber: null,
  });
  expect(body.lines[0]).toMatchObject({
    estimateUnitPriceHalalas: 150_000,
    unitPriceHalalas: 118_000,
    totalHalalas: 944_000,
  });
  expect(body.breakdown.map((e) => [e.kind, e.amountHalalas])).toEqual([
    ['line', 944_000],
    ['services', 49_567],
    ['delivery', 5_000],
    ['vat', 130_248],
  ]);
  expect(body.timeline.map((e) => [e.kind, e.actor])).toEqual([
    ['created', { type: 'customer', name: 'خالد' }],
    ['quoted', { type: 'admin', name: 'سارة' }],
  ]);
  expect(body).not.toHaveProperty('paymentMethods');
  expect(body).not.toHaveProperty('refundOnCancelHalalas');
});
