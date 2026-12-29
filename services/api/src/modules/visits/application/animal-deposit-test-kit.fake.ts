import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import {
  PaymentProviderService,
  type PaymentProvider,
} from '@integrations/payments';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { InMemoryAnimalDepositDeadlines } from '../domain/fakes/in-memory-animal-deposit-deadlines.fake';
import { InMemoryAnimalDepositWallet } from '../domain/fakes/in-memory-animal-deposit-wallet.fake';
import { InMemoryReservedAnimals } from '../domain/fakes/in-memory-reserved-animals.fake';
import { RecordedVisitEarnings } from '../domain/fakes/recorded-visit-earnings.fake';
import { RecordedAnimalNotices } from '../domain/fakes/recorded-animal-notices.fake';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import { ApplyAnimalDepositPaymentStatusUseCase } from './apply-animal-deposit-payment-status.use-case';
import { InMemoryAnimalOutbox } from './in-memory-animal-outbox.fake';
import { InMemoryAnimalPayments } from './in-memory-animal-payments.fake';
import { PayAnimalDepositUseCase } from './pay-animal-deposit.use-case';
import { RefundAnimalDepositUseCase } from './refund-animal-deposit.use-case';
import { SendAnimalDepositRefundsUseCase } from './send-animal-deposit-refunds.use-case';

/**
 * The deposit use cases wired on fakes at 2026-12-28 09:00 UTC (unit tests only): animal
 * seeded `reserved` with a deposit of 50,000 due in 48 h, for `user-1` of `vendor-1`. To
 * test repeats the spec passes an idempotency double that replays; by default every run is
 * a first run.
 */
export function animalDepositTestKit<P extends PaymentProvider>(
  provider: P,
  idempotency: Pick<IdempotencyRunner, 'runOnce' | 'stored'> = {
    runOnce: (_operation, _key, work) => work(),
    stored: () => Promise.resolve(null),
  },
) {
  const clock = new FixedClock(new Date('2026-12-28T09:00:00Z'));
  const animals = new InMemoryReservedAnimals();
  const deadlines = new InMemoryAnimalDepositDeadlines(animals);
  const payments = new InMemoryAnimalPayments();
  const notices = new RecordedAnimalNotices();
  const earnings = new RecordedVisitEarnings();
  const wallet = new InMemoryAnimalDepositWallet();
  const outbox = new InMemoryAnimalOutbox();
  const audit = new InMemoryAuditLog();
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const config = {
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: 'http://localhost',
  } as const;
  const providers = new PaymentProviderService(config, [provider]);
  const applyStatus = new ApplyAnimalDepositPaymentStatusUseCase(
    animals,
    payments,
    notices,
    outbox,
    transactions,
    idempotency,
    audit,
    clock,
  );
  const pay = new PayAnimalDepositUseCase(
    animals,
    payments,
    providers,
    applyStatus,
    wallet,
    notices,
    config,
    transactions,
    idempotency,
    clock,
  );
  const refunds = new RefundAnimalDepositUseCase(payments, wallet, outbox);
  const sendRefunds = new SendAnimalDepositRefundsUseCase(
    outbox,
    payments,
    animals,
    providers,
    transactions,
    audit,
  );
  const seed = async (
    deposit = Money.of(50_000),
    tagNumber = `SA-${animals.animals.length + 1}`,
  ): Promise<ReservedAnimal> =>
    animals.create(
      ReservedAnimalStateMachine.register(
        {
          bookingId: 'booking-1',
          vendorId: 'vendor-1',
          userId: 'user-1',
          productId: 'product-1',
          sizeId: 'size-1',
          tagNumber,
          weightKg: null,
          ageMonths: null,
          photoMediaId: null,
          agreedPrice: Money.of(210_000),
          deposit,
          bookingFeeCredit: Money.zero(),
          depositPayHours: 48,
        },
        clock.now(),
      ),
    );
  return {
    clock,
    animals,
    earnings,
    deadlines,
    payments,
    notices,
    wallet,
    outbox,
    audit,
    idempotency,
    transactions,
    config,
    provider,
    providers,
    applyStatus,
    pay,
    refunds,
    sendRefunds,
    seed,
  };
}
