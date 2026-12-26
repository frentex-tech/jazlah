import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import {
  InMemoryFeedTypes,
  feedTypeFixture,
} from '../domain/fakes/in-memory-feed-types.fake';
import { CreateFeedTypeUseCase } from './create-feed-type.use-case';

const NEW = {
  code: 'wheat-straw',
  name: { ar: 'تبن قمح', en: 'Wheat straw' },
  sortOrder: 6,
};

function setup() {
  const types = new InMemoryFeedTypes([feedTypeFixture()]);
  const audit = new InMemoryAuditLog();
  const useCase = new CreateFeedTypeUseCase(
    types,
    { run: <T>(work: () => Promise<T>) => work() },
    audit,
  );
  return { types, audit, useCase };
}

it('adds a visible type, audited with its fields', async () => {
  const { useCase, audit, types } = setup();
  const created = await useCase.execute('admin-1', '203.0.113.7', NEW);
  expect(created).toMatchObject({
    ...NEW,
    isHidden: false,
    activeListingsCount: 0,
  });
  expect(types.types).toHaveLength(2);
  expect(audit.rows).toEqual([
    expect.objectContaining({
      actorId: 'admin-1',
      action: 'feed.type.created',
      ip: '203.0.113.7',
      entity: 'feed_type',
      entityId: created.id,
      before: null,
      after: {
        code: 'wheat-straw',
        nameAr: 'تبن قمح',
        nameEn: 'Wheat straw',
        sortOrder: '6',
        isHidden: 'false',
      },
    }),
  ]);
});

it('refuses a taken code and audits nothing', async () => {
  const { useCase, audit } = setup();
  await expect(
    useCase.execute('admin-1', '203.0.113.7', { ...NEW, code: 'alfalfa' }),
  ).rejects.toEqual(new AppError(ErrorCode.FEED_TYPE_CODE_TAKEN));
  expect(audit.rows).toEqual([]);
});
