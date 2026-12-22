import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import type { PaymentAttempt } from '@modules/payments';
import { charityTestKit } from './charity-test-kit.fake';
import { OpenCharityPaymentSessionUseCase } from './open-charity-payment-session.use-case';

function setUp(
  options: { publicBaseUrl?: string } = { publicBaseUrl: 'http://localhost' },
) {
  const provider = new FakePaymentProvider();
  const kit = charityTestKit(provider);
  const config = {
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: options.publicBaseUrl,
  } as const;
  const sessions = new OpenCharityPaymentSessionUseCase(
    kit.payments,
    kit.charity,
    config,
    kit.clock,
    kit.providers,
    kit.transactions,
  );
  const sacrifice = kit.charity.seedSacrifice();
  return { ...kit, provider, sessions, sacrifice };
}

async function seedAttempt(
  kit: ReturnType<typeof setUp>,
  webLocale?: 'ar' | 'en',
): Promise<{ contributionId: string; payment: PaymentAttempt }> {
  const now = kit.clock.now();
  const contribution = await kit.charity.createContribution({
    userId: 'user-1',
    sacrificeId: kit.sacrifice.id,
    shares: 1,
    amount: Money.of(120_000),
    intention: 'self',
    onBehalfOf: null,
    createdAt: now,
    expiresAt: new Date(now.getTime() + 15 * 60_000),
    idempotencyKey: 'key-1',
  });
  const payment = await kit.payments.create({
    orderId: null,
    charityContributionId: contribution.id,
    provider: 'fake',
    method: 'mada',
    ...(webLocale ? { webLocale } : {}),
    amount: Money.of(120_000),
    createdAt: now,
  });
  return { contributionId: contribution.id, payment };
}

describe('OpenCharityPaymentSessionUseCase', () => {
  it('opens an app return URL when webLocale is absent', async () => {
    const kit = setUp();
    const { contributionId, payment } = await seedAttempt(kit);
    await expect(kit.sessions.execute(payment, 'ar')).resolves.toMatchObject({
      type: 'redirect',
      returnUrl: `http://localhost/v1/webhooks/payments/fake/return/charity/${contributionId}`,
    });
  });

  it.each(['ar', 'en'] as const)(
    'opens a web return URL for %s when webLocale matches',
    async (webLocale) => {
      const kit = setUp();
      const { contributionId, payment } = await seedAttempt(kit, webLocale);
      await expect(
        kit.sessions.execute(payment, webLocale, webLocale),
      ).resolves.toMatchObject({
        type: 'redirect',
        returnUrl: `http://localhost/v1/webhooks/payments/fake/return/charity/${contributionId}/web/${webLocale}`,
      });
    },
  );

  it.each([
    [undefined, 'ar'],
    [undefined, 'en'],
    ['ar', undefined],
    ['ar', 'en'],
    ['en', 'ar'],
  ] as const)(
    'rejects with PAYMENT_IN_PROGRESS when stored webLocale (%s) differs from requested (%s)',
    async (stored, requested) => {
      const kit = setUp();
      const { payment } = await seedAttempt(kit, stored);
      await expect(
        kit.sessions.execute(payment, 'ar', requested),
      ).rejects.toMatchObject({
        code: 'PAYMENT_IN_PROGRESS',
        details: { paymentId: payment.id },
      });
    },
  );

  it('returns null when publicBaseUrl is missing', async () => {
    const kit = setUp({ publicBaseUrl: undefined });
    const { payment } = await seedAttempt(kit, 'ar');
    await expect(kit.sessions.execute(payment, 'ar', 'ar')).resolves.toBeNull();
  });
});
