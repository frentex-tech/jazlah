import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import {
  PaymentProviderService,
  type PaymentProvider,
} from '@integrations/payments';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { RecordedCharityBonusPoints } from '../domain/fakes/recorded-charity-bonus-points.fake';
import { FixedCharityCustomerNames } from '../domain/fakes/fixed-charity-customer-names.fake';
import { InMemoryCharitySettings } from '../domain/fakes/in-memory-charity-settings.fake';
import { InMemoryCharity } from '../domain/fakes/in-memory-charity.fake';
import { InMemoryCharityWallet } from '../domain/fakes/in-memory-charity-wallet.fake';
import { InMemoryCharityPayments } from './in-memory-charity-payments.fake';
import { OpenCharityPaymentSessionUseCase } from './open-charity-payment-session.use-case';

/**
 * The charity use cases' collaborators in memory, at 2026-12-20 09:00 UTC (unit tests
 * only). The spec passes the fake provider (R22) and, to test repeats, an idempotency
 * double that replays; by default every run is a first run.
 */
export function charityTestKit<P extends PaymentProvider>(
  provider: P,
  idempotency: Pick<IdempotencyRunner, 'runOnce'> = {
    runOnce: (_operation, _key, work) => work(),
  },
) {
  const clock = new FixedClock(new Date('2026-12-20T09:00:00Z'));
  const charity = new InMemoryCharity(() => clock.now());
  const config = {
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: 'http://localhost',
  } as const;
  const providers = new PaymentProviderService(config, [provider]);
  const payments = new InMemoryCharityPayments();
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  return {
    clock,
    charity,
    settings: new InMemoryCharitySettings(),
    names: new FixedCharityCustomerNames({ 'user-1': 'Sara Ali' }),
    audit: new InMemoryAuditLog(),
    bonus: new RecordedCharityBonusPoints(),
    wallet: new InMemoryCharityWallet(),
    payments,
    provider,
    providers,
    config,
    transactions,
    idempotency,
    sessions: new OpenCharityPaymentSessionUseCase(
      payments,
      charity,
      config,
      clock,
      providers,
      transactions,
    ),
  };
}
