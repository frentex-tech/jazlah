import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { DEFAULT_FEED_SETTINGS } from '../domain/default-feed-settings.constants';
import { InMemoryFeedSettings } from '../domain/fakes/in-memory-feed-settings.fake';
import type { FeedSettings } from '../domain/feed-settings.type';
import { UpdateFeedSettingsUseCase } from './update-feed-settings.use-case';

function setup() {
  const settings = new InMemoryFeedSettings();
  const audit = new InMemoryAuditLog();
  const useCase = new UpdateFeedSettingsUseCase(
    settings,
    { run: <T>(work: () => Promise<T>) => work() },
    audit,
  );
  return { settings, audit, useCase };
}

it('replaces the rules whole, audited with before and after', async () => {
  const { useCase, settings, audit } = setup();
  const next: FeedSettings = { ...DEFAULT_FEED_SETTINGS, listingDays: 45 };
  expect(await useCase.execute('admin-1', '203.0.113.7', next)).toEqual(next);
  expect(settings.settings).toEqual(next);
  expect(audit.rows).toEqual([
    expect.objectContaining({
      actorId: 'admin-1',
      action: 'feed.settings.updated',
      ip: '203.0.113.7',
      entity: 'feed_settings',
      entityId: settings.id,
      before: expect.objectContaining({ listingDays: '30' }) as unknown,
      after: {
        listingDays: '45',
        expiringSoonHours: '48',
        buyRequestDays: '14',
        maxActiveListings: '20',
      },
    }),
  ]);
});

it('takes an expiring-soon one hour under the listing life', async () => {
  const { useCase } = setup();
  const next = {
    ...DEFAULT_FEED_SETTINGS,
    listingDays: 7,
    expiringSoonHours: 167,
  };
  expect(await useCase.execute('admin-1', '203.0.113.7', next)).toEqual(next);
});

it('refuses an expiring-soon not under listingDays × 24, saving nothing', async () => {
  const { useCase, settings, audit } = setup();
  await expect(
    useCase.execute('admin-1', '203.0.113.7', {
      ...DEFAULT_FEED_SETTINGS,
      listingDays: 7,
      expiringSoonHours: 168,
    }),
  ).rejects.toEqual(
    new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [
        { field: 'expiringSoonHours', constraints: ['lessThanListingHours'] },
      ],
    }),
  );
  expect(settings.settings).toEqual(DEFAULT_FEED_SETTINGS);
  expect(audit.rows).toEqual([]);
});
