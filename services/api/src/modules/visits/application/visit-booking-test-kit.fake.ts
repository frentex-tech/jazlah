import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import {
  PaymentProviderService,
  type PaymentProvider,
} from '@integrations/payments';
import { FixedVisitBookingParties } from '../domain/fakes/fixed-visit-booking-parties.fake';
import { InMemoryReservedAnimals } from '../domain/fakes/in-memory-reserved-animals.fake';
import { InMemoryVisitBookingWallet } from '../domain/fakes/in-memory-visit-booking-wallet.fake';
import { InMemoryVisitBookings } from '../domain/fakes/in-memory-visit-bookings.fake';
import { InMemoryVisitRefundRequests } from '../domain/fakes/in-memory-visit-refund-requests.fake';
import { RecordedVisitBookingNotices } from '../domain/fakes/recorded-visit-booking-notices.fake';
import { RecordedVisitEarnings } from '../domain/fakes/recorded-visit-earnings.fake';
import { ApplyVisitPaymentStatusUseCase } from './apply-visit-payment-status.use-case';
import { InMemoryVisitPayments } from './in-memory-visit-payments.fake';
import { OpenVisitPaymentSessionUseCase } from './open-visit-payment-session.use-case';
import { VisitBookingBooker } from './visit-booking-booker';
import { VisitBookingCanceller } from './visit-booking-canceller';
import { VisitBookingViews } from './visit-booking-views';
import { VisitRefundCompleter } from './visit-refund-completer';

/** Thursday 2027-01-07, 08:00 Riyadh. */
export const VISIT_BOOKING_TEST_NOW = new Date('2027-01-07T05:00:00.000Z');

/**
 * The visit booking use cases' collaborators in memory (unit tests only): the real
 * booker, canceller, views, refund completer, session opener and status applier over
 * fakes and the provider the spec passes (the fake one, R22). Every idempotent run is a
 * first run.
 */
export function visitBookingTestKit<P extends PaymentProvider>(provider: P) {
  const clock = new FixedClock(VISIT_BOOKING_TEST_NOW);
  const bookings = new InMemoryVisitBookings();
  const payments = new InMemoryVisitPayments();
  const parties = new FixedVisitBookingParties();
  const notices = new RecordedVisitBookingNotices();
  const wallet = new InMemoryVisitBookingWallet();
  const refunds = new InMemoryVisitRefundRequests();
  const audit = new InMemoryAuditLog();
  const animals = new InMemoryReservedAnimals();
  const earnings = new RecordedVisitEarnings();
  const config = {
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: 'http://localhost',
  } as const;
  const providers = new PaymentProviderService(config, [provider]);
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const idempotency: Pick<IdempotencyRunner, 'runOnce' | 'stored'> = {
    runOnce: (_operation, _key, work) => work(),
    stored: () => Promise.resolve(null),
  };
  const published: unknown[] = [];
  const events = {
    publish: (_type: unknown, event: unknown) => {
      published.push(event);
    },
  };
  const booker = new VisitBookingBooker(bookings, parties, notices, events);
  const canceller = new VisitBookingCanceller(
    bookings,
    payments,
    wallet,
    refunds,
    parties,
    notices,
    events,
    earnings,
  );
  const views = new VisitBookingViews(
    parties,
    payments,
    config,
    clock,
    animals,
  );
  const completer = new VisitRefundCompleter(payments, bookings, transactions);
  const sessions = new OpenVisitPaymentSessionUseCase(
    payments,
    bookings,
    config,
    clock,
    providers,
    transactions,
  );
  const apply = new ApplyVisitPaymentStatusUseCase(
    bookings,
    payments,
    refunds,
    booker,
    completer,
    providers,
    transactions,
    idempotency,
    audit,
    clock,
  );
  return {
    clock,
    bookings,
    payments,
    parties,
    notices,
    wallet,
    refunds,
    audit,
    animals,
    earnings,
    provider,
    providers,
    config,
    transactions,
    idempotency,
    published,
    booker,
    canceller,
    views,
    completer,
    sessions,
    apply,
  };
}

/**
 * A `pending_payment` card booking of 50 SAR held for 15 minutes, with its attempt's
 * hosted page open at the fake provider.
 */
export async function pendingCardBooking(
  kit: ReturnType<typeof visitBookingTestKit<PaymentProvider>>,
) {
  const now = kit.clock.now();
  const booking = kit.bookings.seed({
    status: 'pending_payment',
    feePaidWith: null,
    feePaidAt: null,
    bookedAt: null,
    paymentExpiresAt: new Date(now.getTime() + 15 * 60_000),
  });
  const created = await kit.payments.create(
    {
      orderId: null,
      visitBookingId: booking.id,
      provider: 'fake',
      method: 'card',
      amount: Money.of(booking.feeHalalas),
      createdAt: now,
    },
    'key-1',
  );
  await kit.sessions.execute(created, 'en');
  const payment = await kit.payments.find(created.id);
  if (payment === null) throw new Error('payment missing');
  return { booking, payment };
}
