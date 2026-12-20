import { AppError } from '@common/errors/app-error';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryStoryMedia } from '../domain/fakes/in-memory-story-media.fake';
import { InMemoryStoryOrders } from '../domain/fakes/in-memory-story-orders.fake';
import { InMemoryStoryVendors } from '../domain/fakes/in-memory-story-vendors.fake';
import { InMemoryStoryRepository } from '../domain/fakes/in-memory-story.repository.fake';
import { ApproveStoryUseCase } from './approve-story.use-case';
import { CreateStoryUseCase } from './create-story.use-case';
import { GetStoryUseCase } from './get-story.use-case';
import { ListAdminStoriesUseCase } from './list-admin-stories.use-case';
import { ListCustomerStoriesUseCase } from './list-customer-stories.use-case';
import { ListPublicStoriesUseCase } from './list-public-stories.use-case';
import { RejectStoryUseCase } from './reject-story.use-case';

import { FixedStoryFeature } from '../domain/fakes/fixed-story-feature.fake';
import { InMemoryStoryLinks } from '../domain/fakes/in-memory-story-links.fake';
import { InMemoryStorySettings } from '../domain/fakes/in-memory-story-settings.fake';
import { RecordedStoryBonus } from '../domain/fakes/recorded-story-bonus.fake';
import { CountStoriesUseCase } from './count-stories.use-case';
import { CreatePlatformStoryUseCase } from './create-platform-story.use-case';
import { CreateVendorStoryUseCase } from './create-vendor-story.use-case';
import { GetStorySettingsUseCase } from './get-story-settings.use-case';
import { HideStoryUseCase } from './hide-story.use-case';
import { ListStoryGroupsUseCase } from './list-story-groups.use-case';
import { ListVendorStoriesUseCase } from './list-vendor-stories.use-case';
import { RecordStoryViewUseCase } from './record-story-view.use-case';
import { UpdateStorySettingsUseCase } from './update-story-settings.use-case';

/** The moment of the stories unit tests. */
export const STORIES_NOW = new Date('2026-11-30T12:00:00.000Z');
export const CUSTOMER = '00000000-0000-4000-8000-0000000000c1';
export const OTHER_CUSTOMER = '00000000-0000-4000-8000-0000000000c2';
export const ADMIN = '00000000-0000-4000-8000-0000000000ad';
export const VENDOR = '00000000-0000-4000-8000-0000000000e1';
export const VENDOR_STAFF = '00000000-0000-4000-8000-0000000000e2';
export const PLATFORM = '00000000-0000-4000-8000-0000000000f1';

/**
 * Every stories use case on in-memory fakes and a fixed clock, for the unit tests
 * (excluded from the build), with CUSTOMER's delivered order `order-1`, their ready
 * photo `photo-1`, VENDOR with logo `logo-1` (its staff's ready video `vendor-video-1`, 12 s, and
 * published product `product-1`), Jazlah's store PLATFORM and ADMIN's ready photo
 * `admin-photo-1`. Settings start at the defaults (pre-moderation, 24 hours) and the
 * `vendorStories` flag off. The fake transaction puts the rows
 * and audit entries back when the work throws, as a rollback would.
 */
export function buildStoriesUseCases() {
  const clock = new FixedClock(STORIES_NOW);
  const stories = new InMemoryStoryRepository();
  const orders = new InMemoryStoryOrders();
  const media = new InMemoryStoryMedia();
  const vendors = new InMemoryStoryVendors();
  const audit = new InMemoryAuditLog();
  const settings = new InMemoryStorySettings();
  const bonus = new RecordedStoryBonus();
  const feature = new FixedStoryFeature();
  const links = new InMemoryStoryLinks();
  links.products.set('product-1', VENDOR);
  vendors.platformId = PLATFORM;
  orders.orders = [
    {
      id: 'order-1',
      number: 'JZ-261130-0001',
      vendorId: VENDOR,
      status: 'delivered',
      customerName: 'خالد العتيبي',
      userId: CUSTOMER,
    },
  ];
  media.files = [
    {
      id: 'photo-1',
      ownerId: CUSTOMER,
      purpose: 'stories.media',
      isReady: true,
      contentType: 'image/jpeg',
      durationMs: null,
    },
    {
      id: 'logo-1',
      ownerId: null,
      purpose: 'vendor.logo',
      isReady: true,
      contentType: 'image/png',
      durationMs: null,
    },
    {
      id: 'vendor-video-1',
      ownerId: VENDOR_STAFF,
      purpose: 'stories.media',
      isReady: true,
      contentType: 'video/mp4',
      durationMs: 12_000,
    },
    {
      id: 'admin-photo-1',
      ownerId: ADMIN,
      purpose: 'stories.media',
      isReady: true,
      contentType: 'image/jpeg',
      durationMs: null,
    },
  ];
  vendors.cards.set(VENDOR, {
    name: { ar: 'ملحمة النخبة', en: 'Al Nokhba Butchery' },
    logoMediaId: 'logo-1',
  });
  vendors.cards.set(PLATFORM, {
    name: { ar: 'جزلة', en: 'Jazlah' },
    logoMediaId: null,
  });
  const transactions: Pick<TransactionRunner, 'run'> = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      const before = { rows: stories.rows, audit: audit.rows };
      try {
        return await work();
      } catch (error) {
        stories.rows = before.rows;
        audit.rows = before.audit;
        throw error;
      }
    },
  };
  const get = new GetStoryUseCase(stories, media, vendors);
  return {
    clock,
    stories,
    orders,
    media,
    vendors,
    audit,
    settings,
    bonus,
    feature,
    links,
    create: new CreateStoryUseCase(
      stories,
      orders,
      media,
      vendors,
      settings,
      bonus,
      clock,
    ),
    createVendor: new CreateVendorStoryUseCase(
      stories,
      media,
      vendors,
      links,
      settings,
      clock,
    ),
    createPlatform: new CreatePlatformStoryUseCase(
      stories,
      media,
      vendors,
      links,
      settings,
      audit,
      clock,
    ),
    listMine: new ListCustomerStoriesUseCase(stories, media, vendors),
    listVendor: new ListVendorStoriesUseCase(stories, media, vendors),
    listAdmin: new ListAdminStoriesUseCase(stories, media, vendors, clock),
    listPublic: new ListPublicStoriesUseCase(
      stories,
      media,
      vendors,
      feature,
      clock,
    ),
    listGroups: new ListStoryGroupsUseCase(
      stories,
      media,
      vendors,
      feature,
      clock,
    ),
    view: new RecordStoryViewUseCase(stories, clock),
    counts: new CountStoriesUseCase(stories, bonus, clock),
    getSettings: new GetStorySettingsUseCase(settings),
    updateSettings: new UpdateStorySettingsUseCase(
      settings,
      transactions,
      audit,
    ),
    get,
    approve: new ApproveStoryUseCase(
      stories,
      transactions,
      audit,
      clock,
      get,
      settings,
      bonus,
    ),
    reject: new RejectStoryUseCase(stories, transactions, audit, clock, get),
    hide: new HideStoryUseCase(stories, transactions, audit, clock, get),
  };
}

/** The usual post: CUSTOMER's photo for `order-1`. */
export const POST = {
  userId: CUSTOMER,
  orderId: 'order-1',
  mediaId: 'photo-1',
  caption: 'وصل طازج',
} as const;

/** The code and details of an AppError a promise rejects with, or 'resolved'. */
export async function refusal(work: Promise<unknown>): Promise<unknown> {
  return work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof AppError
        ? { code: error.code, details: error.details }
        : error,
  );
}
