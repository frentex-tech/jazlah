import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { Money } from '@common/money/money';
import type { PaymentsConfig } from '@config/payments-config.type';
import type { CreateCharityContributionUseCase } from '../../application/create-charity-contribution.use-case';
import type { GetMyCharityContributionUseCase } from '../../application/get-my-charity-contribution.use-case';
import type { ListMyCharityContributionsUseCase } from '../../application/list-my-charity-contributions.use-case';
import { CustomerCharityController } from './customer.controller';

const USER: AuthenticatedUser = {
  userId: 'user-1',
  audience: 'customer',
  sessionId: 'session-1',
  organisationId: null,
};

const NOW = new Date('2026-12-20T09:00:00Z');

function makeController(webBaseUrl?: string) {
  const execute = jest.fn().mockResolvedValue({
    contribution: {
      id: 'contrib-1',
      userId: USER.userId,
      sacrificeId: 'sac-1',
      shares: 1,
      amount: Money.of(120_000),
      intention: 'self',
      onBehalfOf: null,
      status: 'pending_payment',
      expiresAt: NOW,
      paidAt: null,
      createdAt: NOW,
    },
    sacrifice: {
      id: 'sac-1',
      animal: 'camel',
      totalShares: 7,
      pricePerShare: Money.of(120_000),
      status: 'open',
      takenShares: 1,
      paidShares: 0,
      executedAt: null,
      slaughteredAt: null,
      distributionArea: null,
      familiesServed: null,
      proof: [],
      createdAt: NOW,
    },
    maxSharesPerContribution: 7,
    payment: null,
  });
  const config: PaymentsConfig = {
    activeProvider: 'fake',
    deploymentEnv: 'development',
    publicBaseUrl: 'http://localhost',
    ...(webBaseUrl ? { webBaseUrl } : {}),
  };
  const controller = new CustomerCharityController(
    { execute } as unknown as CreateCharityContributionUseCase,
    {} as unknown as ListMyCharityContributionsUseCase,
    {} as unknown as GetMyCharityContributionUseCase,
    config,
  );
  return { controller, execute };
}

describe('CustomerCharityController', () => {
  const baseBody = {
    sacrificeId: '4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8',
    shares: 1,
    intention: 'self' as const,
    paymentMethod: 'mada' as const,
  };

  it('refuses web online payments with SERVICE_UNAVAILABLE when WEB_PUBLIC_BASE_URL is missing', async () => {
    const { controller, execute } = makeController(undefined);
    await expect(
      controller.createContribution(USER, 'key-1', {
        ...baseBody,
        channel: 'web',
        locale: 'en',
      }),
    ).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    expect(execute).not.toHaveBeenCalled();
  });

  it('allows app online payments and web wallet payments without WEB_PUBLIC_BASE_URL', async () => {
    const { controller, execute } = makeController(undefined);
    await controller.createContribution(USER, 'key-1', baseBody);
    await controller.createContribution(USER, 'key-2', {
      ...baseBody,
      paymentMethod: 'wallet',
      channel: 'web',
    });
    expect(execute).toHaveBeenCalledTimes(2);
    const firstCall = execute.mock.calls[0] as [
      Record<string, unknown>,
      string,
    ];
    expect(firstCall[0]).not.toHaveProperty('channel');
    expect(firstCall[1]).toBe('ar');
    expect(execute).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ paymentMethod: 'wallet', channel: 'web' }),
      'ar',
    );
  });

  it('forwards web channel and locale when WEB_PUBLIC_BASE_URL is configured', async () => {
    const { controller, execute } = makeController('https://shop.example');
    await controller.createContribution(USER, 'key-1', {
      ...baseBody,
      channel: 'web',
      locale: 'en',
    });
    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({ channel: 'web', locale: 'en' }),
      'en',
    );
  });
});
