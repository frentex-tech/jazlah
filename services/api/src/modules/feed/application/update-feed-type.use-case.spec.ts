import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import {
  InMemoryFeedTypes,
  feedTypeFixture,
} from '../domain/fakes/in-memory-feed-types.fake';
import { UpdateFeedTypeUseCase } from './update-feed-type.use-case';

const TYPE = feedTypeFixture();

function setup() {
  const types = new InMemoryFeedTypes([TYPE]);
  types.activeListings.set(TYPE.id, 3);
  const audit = new InMemoryAuditLog();
  const useCase = new UpdateFeedTypeUseCase(
    types,
    { run: <T>(work: () => Promise<T>) => work() },
    audit,
    new FixedClock(new Date('2026-12-26T10:00:00.000Z')),
  );
  return { types, audit, useCase };
}

it('hides a type after locking it, audited with before and after', async () => {
  const { useCase, audit, types } = setup();
  const after = await useCase.execute('admin-1', '203.0.113.7', TYPE.id, {
    isHidden: true,
  });
  expect(after).toMatchObject({
    isHidden: true,
    code: 'alfalfa',
    activeListingsCount: 3,
  });
  expect(types.locks).toEqual([TYPE.id]);
  expect(audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.type.updated',
      ip: '203.0.113.7',
      entityId: TYPE.id,
      before: expect.objectContaining({ isHidden: 'false' }) as unknown,
      after: expect.objectContaining({ isHidden: 'true' }) as unknown,
    }),
  ]);
});

it('keeps the fields left out', async () => {
  const { useCase } = setup();
  const after = await useCase.execute('admin-1', '203.0.113.7', TYPE.id, {
    name: { ar: 'برسيم حجازي', en: 'Hijazi alfalfa' },
  });
  expect(after).toMatchObject({
    name: { ar: 'برسيم حجازي', en: 'Hijazi alfalfa' },
    sortOrder: 1,
    isHidden: false,
  });
});

it('answers NOT_FOUND for an unknown id', async () => {
  const { useCase, audit } = setup();
  await expect(
    useCase.execute('admin-1', '203.0.113.7', 'unknown', { sortOrder: 2 }),
  ).rejects.toEqual(new AppError(ErrorCode.NOT_FOUND));
  expect(audit.rows).toEqual([]);
});
