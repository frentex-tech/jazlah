import { FakePaymentProvider } from '@integrations/payments/testing';
import { charityTestKit } from './charity-test-kit.fake';
import { GetCharitySacrificeUseCase } from './get-charity-sacrifice.use-case';

describe('GetCharitySacrificeUseCase', () => {
  it('reads one sacrifice with the cap', async () => {
    const { charity, settings, clock } = charityTestKit(
      new FakePaymentProvider(),
    );
    const sacrifice = charity.seedSacrifice();
    await expect(
      new GetCharitySacrificeUseCase(charity, settings, clock).execute(
        sacrifice.id,
      ),
    ).resolves.toMatchObject({
      sacrifice: { id: sacrifice.id, totalShares: 7 },
      maxSharesPerContribution: 7,
    });
  });

  it('answers NOT_FOUND for an unknown id', async () => {
    const { charity, settings, clock } = charityTestKit(
      new FakePaymentProvider(),
    );
    await expect(
      new GetCharitySacrificeUseCase(charity, settings, clock).execute(
        'missing',
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
