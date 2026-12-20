import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import { FixedCharityProofFiles } from '../domain/fakes/fixed-charity-proof-files.fake';
import { charityTestKit } from './charity-test-kit.fake';
import type { ExecuteCharitySacrificeCommand } from './execute-charity-sacrifice-command.type';
import { ExecuteCharitySacrificeUseCase } from './execute-charity-sacrifice.use-case';

const ready = { purpose: 'charity.proof', isReady: true } as const;
const FILES = [
  {
    ...ready,
    id: 'photo-1',
    contentType: 'image/jpeg',
    url: 'https://cdn/p1.jpg',
  },
  {
    ...ready,
    id: 'video-1',
    contentType: 'video/mp4',
    url: 'https://cdn/v1.mp4',
  },
  {
    ...ready,
    id: 'story-1',
    purpose: 'stories.media',
    contentType: 'image/jpeg',
    url: 'https://cdn/s.jpg',
  },
  { ...ready, id: 'pending-1', isReady: false, contentType: null, url: null },
];

const command = (
  over: Partial<ExecuteCharitySacrificeCommand> = {},
): ExecuteCharitySacrificeCommand => ({
  proofMediaIds: ['video-1', 'photo-1'],
  slaughteredAt: '2026-12-20',
  distributionArea: { ar: 'حي النسيم، الرياض', en: 'Al Naseem, Riyadh' },
  familiesServed: 12,
  ...over,
});

async function thrown(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error;
  }
  return undefined;
}

function setup() {
  const kit = charityTestKit(new FakePaymentProvider());
  const facts: {
    sourceKey: string;
    payload: Readonly<Record<string, string>>;
  }[] = [];
  const outbox = {
    write: (
      sourceKey: string,
      _topic: string,
      payload: Readonly<Record<string, string>>,
    ) => {
      facts.push({ sourceKey, payload });
      return Promise.resolve();
    },
  };
  const useCase = new ExecuteCharitySacrificeUseCase(
    kit.charity,
    kit.charity,
    new FixedCharityProofFiles(FILES),
    kit.settings,
    kit.clock,
    kit.transactions,
    kit.audit,
    outbox,
  );
  return { ...kit, facts, useCase };
}

async function contribute(
  kit: ReturnType<typeof setup>,
  sacrificeId: string,
  userId: string,
  paid: boolean,
) {
  const row = await kit.charity.createContribution({
    userId,
    sacrificeId,
    shares: 1,
    amount: Money.of(120_000),
    intention: 'self',
    onBehalfOf: null,
    createdAt: kit.clock.now(),
    expiresAt: new Date('2026-12-20T09:15:00Z'),
    idempotencyKey: `${userId}-${kit.charity.contributions.length}`,
  });
  if (paid) await kit.charity.markPaid(row.id, kit.clock.now());
}

describe('ExecuteCharitySacrificeUseCase', () => {
  it('executes a full sacrifice with its proof in order, notifies each paid contributor once and audits', async () => {
    const kit = setup();
    const { id } = kit.charity.seedSacrifice({ status: 'full' });
    await contribute(kit, id, 'user-1', true);
    await contribute(kit, id, 'user-1', true);
    await contribute(kit, id, 'user-2', true);
    await contribute(kit, id, 'user-3', false);

    const view = await kit.useCase.execute('admin-1', id, command());

    expect(view.sacrifice).toMatchObject({
      status: 'executed',
      executedAt: kit.clock.now(),
      slaughteredAt: '2026-12-20',
      distributionArea: { ar: 'حي النسيم، الرياض', en: 'Al Naseem, Riyadh' },
      familiesServed: 12,
      proof: [
        { kind: 'video', url: 'https://cdn/v1.mp4' },
        { kind: 'photo', url: 'https://cdn/p1.jpg' },
      ],
    });
    expect(kit.charity.locks).toEqual([id]);
    expect(kit.facts).toEqual([
      {
        sourceKey: `charity-executed:${id}:user-1`,
        payload: {
          userId: 'user-1',
          charitySacrificeId: id,
          kind: 'charity_executed',
        },
      },
      {
        sourceKey: `charity-executed:${id}:user-2`,
        payload: {
          userId: 'user-2',
          charitySacrificeId: id,
          kind: 'charity_executed',
        },
      },
    ]);
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({
        actorId: 'admin-1',
        action: 'charity.sacrifice.executed',
        entityId: id,
        metadata: {
          proofCount: 2,
          contributorsNotified: 2,
          slaughteredAt: '2026-12-20',
          familiesServed: 12,
        },
      }),
    ]);
  });

  it('keeps the optional details empty when the admin leaves them out', async () => {
    const kit = setup();
    const { id } = kit.charity.seedSacrifice({ status: 'full' });
    const view = await kit.useCase.execute(
      'admin-1',
      id,
      command({
        slaughteredAt: null,
        distributionArea: null,
        familiesServed: null,
      }),
    );
    expect(view.sacrifice).toMatchObject({
      status: 'executed',
      slaughteredAt: null,
      distributionArea: null,
      familiesServed: null,
    });
  });

  it.each([
    ['open', ErrorCode.CHARITY_SACRIFICE_NOT_FULL],
    ['executed', ErrorCode.CHARITY_SACRIFICE_ALREADY_EXECUTED],
  ] as const)(
    'refuses a sacrifice that is %s (%s), changing nothing',
    async (status, code) => {
      const kit = setup();
      const { id } = kit.charity.seedSacrifice({ status });
      await contribute(kit, id, 'user-1', true);
      const error = await thrown(kit.useCase.execute('admin-1', id, command()));
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe(code);
      expect(kit.charity.sacrifices[0]?.status).toBe(status);
      expect(kit.facts).toEqual([]);
      expect(kit.audit.rows).toEqual([]);
    },
  );

  it('answers NOT_FOUND for an unknown sacrifice', async () => {
    const kit = setup();
    const error = await thrown(
      kit.useCase.execute('admin-1', 'nope', command()),
    );
    expect((error as AppError).code).toBe(ErrorCode.NOT_FOUND);
  });

  it.each([['missing-1'], ['story-1'], ['pending-1']])(
    'refuses %s as proof',
    async (bad) => {
      const kit = setup();
      const { id } = kit.charity.seedSacrifice({ status: 'full' });
      const error = await thrown(
        kit.useCase.execute(
          'admin-1',
          id,
          command({ proofMediaIds: ['photo-1', bad] }),
        ),
      );
      expect(error).toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        details: [{ field: 'proofMediaIds', constraints: ['charityProof'] }],
      });
      expect(kit.charity.sacrifices[0]?.status).toBe('full');
    },
  );

  it('refuses a slaughter day after today in Riyadh, and accepts today', async () => {
    const kit = setup();
    const { id } = kit.charity.seedSacrifice({ status: 'full' });
    const error = await thrown(
      kit.useCase.execute(
        'admin-1',
        id,
        command({ slaughteredAt: '2026-12-21' }),
      ),
    );
    expect(error).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'slaughteredAt', constraints: ['notInFuture'] }],
    });
    // 2026-12-20 09:00 UTC is 12:00 on the 20th in Riyadh.
    await expect(
      kit.useCase.execute(
        'admin-1',
        id,
        command({ slaughteredAt: '2026-12-20' }),
      ),
    ).resolves.toMatchObject({ sacrifice: { status: 'executed' } });
  });
});
