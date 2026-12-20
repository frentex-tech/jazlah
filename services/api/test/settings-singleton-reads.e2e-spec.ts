import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { CHARITY_SETTINGS } from '@modules/charity/domain/ports/charity-settings.repository.port';
import { FINANCE_SETTINGS } from '@modules/finance/domain/ports/finance-settings.repository.port';
import { LOYALTY_SETTINGS } from '@modules/loyalty/domain/ports/loyalty-settings.repository.port';
import { STORY_SETTINGS } from '@modules/stories/domain/ports/story-settings.repository.port';
import { createHttpApp } from './support/create-http-app';

/**
 * QA U-1 (#641, as #338): Prisma batches findUnique calls started in the same tick and rewrites
 * `where: { singleton: true }` into `singleton: { in: [...] }`, which a Boolean has no filter for, so
 * every read of a one-row settings table failed. Reads only: it runs with the parallel suites.
 */
describe('Singleton settings reads (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createHttpApp();
  });

  afterAll(async () => {
    await app?.close();
  });

  it.each([
    ['loyalty', LOYALTY_SETTINGS],
    ['finance', FINANCE_SETTINGS],
    ['stories', STORY_SETTINGS],
    ['charity', CHARITY_SETTINGS],
  ] as const)(
    'reads the %s settings 20 times in one tick',
    async (_, token) => {
      const repo = app.get<{ get(): Promise<unknown> }>(token, {
        strict: false,
      });
      const reads = await Promise.allSettled(
        Array.from({ length: 20 }, () => repo.get()),
      );
      expect(reads.filter(({ status }) => status === 'rejected')).toEqual([]);
    },
  );
});
