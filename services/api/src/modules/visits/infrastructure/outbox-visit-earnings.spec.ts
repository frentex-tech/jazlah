import { FINANCE_TOPICS } from '@modules/finance';
import {
  OutboxVisitEarnings,
  VISIT_EARNINGS_TOPIC,
} from './outbox-visit-earnings';

describe('OutboxVisitEarnings', () => {
  it("uses finance's topic", () => {
    expect(VISIT_EARNINGS_TOPIC).toBe(FINANCE_TOPICS.visitEarnings);
  });

  it('writes the finance payload keyed by the cause', async () => {
    const written: unknown[] = [];
    const earnings = new OutboxVisitEarnings({
      write: (...args) => {
        written.push(args);
        return Promise.resolve();
      },
    });
    await earnings.earned({
      referenceType: 'visit-fee',
      referenceId: 'booking-1',
      vendorId: 'vendor-1',
      grossHalalas: 5_000,
      reference: 'VS-1001',
    });
    expect(written).toEqual([
      [
        'visit-earning:visit-fee:booking-1',
        'finance.visit-earnings',
        {
          referenceType: 'visit-fee',
          referenceId: 'booking-1',
          vendorId: 'vendor-1',
          grossHalalas: '5000',
          reference: 'VS-1001',
        },
      ],
    ]);
  });
});
