import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import {
  FeedPostAdminQueries,
  FeedPostsForModeration,
  FeedSellerApplicationsForModeration,
} from '@modules/feed';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST = { cursor: null, limit: 50 } as const;

/**
 * The three services feed exports for moderation (#150, moderation.md §5.2, §5.3),
 * resolved from the app and run against the database: remove and restore (in a
 * transaction, after the lock), the signed-in visibility, the admin lists, counts and
 * details, `postsInCity`, and the seller applications desk (order, the signed document,
 * approve with `is_feed_seller`, reject). Touches no flag or setting, so it can run in
 * parallel; every row uses the suite's own city or business names, and the suite
 * deletes them.
 */
describe('Feed moderation services (e2e)', () => {
  const clock = new TestClock();
  const city = `مدينة ${randomUUID().slice(0, 8)}`;
  const tag = randomUUID().slice(0, 8);
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let savedFlag = false;
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('feed'::text, ${on}::boolean)
    WHERE "singleton"`;
  let journey: VendorJourney;
  let posts: FeedPostsForModeration;
  let queries: FeedPostAdminQueries;
  let applications: FeedSellerApplicationsForModeration;
  let transactions: TransactionRunner;
  let seller: TestUser;
  let buyer: TestUser;
  let admin: TestUser;
  let alfalfaId: string;
  const users: TestUser[] = [];

  const customer = async (label: string): Promise<TestUser> => {
    const user = await journey.customer(label);
    users.push(user);
    return user;
  };
  const listing = (
    data: Partial<{
      status: 'active' | 'paused' | 'deleted';
      expiresAt: Date;
    }> = {},
  ) =>
    prisma.feedListing.create({
      data: {
        sellerId: seller.userId,
        typeId: alfalfaId,
        title: `برسيم ${tag}`,
        quantity: 10,
        unit: 'bale',
        unitWeightKg: 20,
        priceHalalasPerUnit: 3800,
        city,
        latitude: 24.1556,
        longitude: 47.3346,
        deliveryAvailable: false,
        expiresAt: new Date(clock.now().getTime() + 10 * DAY_MS),
        ...data,
      },
      select: { id: true },
    });
  const buyRequest = (data: Partial<{ expiresAt: Date }> = {}) =>
    prisma.feedBuyRequest.create({
      data: {
        requesterId: buyer.userId,
        typeId: alfalfaId,
        quantity: 5,
        unit: 'ton',
        city,
        notes: `ملاحظة ${tag}`,
        expiresAt: new Date(clock.now().getTime() + 10 * DAY_MS),
        ...data,
      },
      select: { id: true },
    });
  const removal = () => ({
    reasonCode: 'misleading' as const,
    note: 'السعر لا يطابق الوصف',
    actorId: admin.userId,
    at: clock.now(),
  });

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, storage);
    posts = app.get(FeedPostsForModeration);
    queries = app.get(FeedPostAdminQueries);
    applications = app.get(FeedSellerApplicationsForModeration);
    transactions = app.get(TransactionRunner);
    const alfalfa = await prisma.feedType.findFirst({
      where: { code: 'alfalfa' },
    });
    if (alfalfa === null) throw new Error('The seeded alfalfa type is missing');
    alfalfaId = alfalfa.id;
    // The seller document upload is behind the feed flag (#975); restored after.
    const operations = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    const features = operations?.features;
    savedFlag =
      typeof features === 'object' &&
      features !== null &&
      !Array.isArray(features) &&
      features.feed === true;
    await setFlag(true);
    seller = await customer('feed-mod-seller');
    buyer = await customer('feed-mod-buyer');
    admin = await journey.admin();
    await prisma.feedSellerApplication.create({
      data: {
        userId: seller.userId,
        businessName: `مؤسسة ${tag}`,
        city,
        status: 'approved',
        decidedAt: clock.now(),
      },
    });
  });

  afterAll(async () => {
    if (app === undefined) return;
    try {
      const userIds = users.map((user) => user.userId);
      await prisma.feedListing.deleteMany({
        where: { sellerId: { in: userIds } },
      });
      await prisma.feedBuyRequest.deleteMany({
        where: { requesterId: { in: userIds } },
      });
      await prisma.feedSellerApplication.deleteMany({
        where: { userId: { in: userIds } },
      });
      await journey.cleanUp();
      await setFlag(savedFlag);
    } finally {
      await app.close();
    }
  });

  describe('FeedPostsForModeration', () => {
    it('removes a listing under its lock and restores a paused one to active', async () => {
      const { id } = await listing({ status: 'paused' });
      const ref = { type: 'feed_listing' as const, id };

      const removed = await transactions.run(async () => {
        await posts.lockForWrite(ref);
        return posts.remove(ref, removal());
      });

      expect(removed).toMatchObject({
        type: 'feed_listing',
        ownerId: seller.userId,
        title: `برسيم ${tag}`,
        titleEn: `برسيم ${tag}`,
        status: 'removed',
      });
      await expect(
        prisma.feedListing.findUnique({ where: { id } }),
      ).resolves.toMatchObject({
        removedReasonCode: 'misleading',
        removedNote: 'السعر لا يطابق الوصف',
        removedBy: admin.userId,
      });
      await expect(posts.isVisibleTo(ref, buyer.userId)).resolves.toBe(false);
      await expect(posts.isVisibleTo(ref, seller.userId)).resolves.toBe(true);

      const restored = await transactions.run(async () => {
        await posts.lockForWrite(ref);
        return posts.restore(ref, clock.now());
      });

      expect(restored.status).toBe('active');
      await expect(
        prisma.feedListing.findUnique({ where: { id } }),
      ).resolves.toMatchObject({
        removedAt: null,
        removedReasonCode: null,
        removedNote: null,
        removedBy: null,
      });
      await expect(posts.isVisibleTo(ref, buyer.userId)).resolves.toBe(true);
    });

    it('restores a listing past expiresAt to expired', async () => {
      const { id } = await listing();
      const ref = { type: 'feed_listing' as const, id };
      await transactions.run(() => posts.remove(ref, removal()));

      const restored = await transactions.run(() =>
        posts.restore(ref, new Date(clock.now().getTime() + 11 * DAY_MS)),
      );

      expect(restored.status).toBe('expired');
    });

    it('removes and restores a buy request, its titles the card titles', async () => {
      const { id } = await buyRequest();
      const ref = { type: 'feed_buy_request' as const, id };

      await expect(posts.find(ref)).resolves.toMatchObject({
        title: 'مطلوب 5 طن برسيم',
        titleEn: 'Wanted: 5 tons of alfalfa',
        status: 'open',
      });
      await expect(
        transactions.run(() => posts.remove(ref, removal())),
      ).resolves.toMatchObject({ status: 'removed' });
      await expect(
        transactions.run(() => posts.restore(ref, clock.now())),
      ).resolves.toMatchObject({ status: 'open' });
    });

    it('finds a deleted listing, which nobody sees', async () => {
      const { id } = await listing({ status: 'deleted' });
      const ref = { type: 'feed_listing' as const, id };

      await expect(posts.find(ref)).resolves.toMatchObject({
        status: 'deleted',
      });
      await expect(posts.isVisibleTo(ref, seller.userId)).resolves.toBe(false);
      await expect(
        posts.find({ ...ref, id: 'not-a-uuid' }),
      ).resolves.toBeNull();
    });
  });

  describe('FeedPostAdminQueries', () => {
    it('lists the city’s listings newest first with the seller, deleted left out', async () => {
      const older = await listing();
      clock.advanceSeconds(1);
      const newer = await listing();
      const gone = await listing({ status: 'deleted' });

      const page = await queries.listListings({ city }, FIRST);
      const ids = page.items.map((item) => item.id);

      expect(ids.indexOf(newer.id)).toBeLessThan(ids.indexOf(older.id));
      expect(ids).not.toContain(gone.id);
      expect(page.items[0]?.seller).toMatchObject({
        id: seller.userId,
        name: `مؤسسة ${tag}`,
        phone: seller.phone,
      });
      await expect(queries.findListing(gone.id)).resolves.toBeNull();
    });

    it('filters on status as of now, q on the seller name, and the Riyadh days', async () => {
      const lapsed = await listing({
        expiresAt: new Date(clock.now().getTime() - 1_000),
      });
      const tomorrowDay = RiyadhCalendar.addDays(
        RiyadhCalendar.dateOf(clock.now()),
        1,
      );

      const expired = await queries.listListings(
        { city, statuses: ['expired'] },
        FIRST,
      );
      const active = await queries.listListings(
        { city, statuses: ['active'] },
        FIRST,
      );
      const named = await queries.listListings({ q: `مؤسسة ${tag}` }, FIRST);
      const tomorrow = await queries.listListings(
        { city, from: tomorrowDay },
        FIRST,
      );

      expect(expired.items.map((item) => item.id)).toContain(lapsed.id);
      expect(expired.items[0]?.status).toBe('expired');
      expect(active.items.map((item) => item.id)).not.toContain(lapsed.id);
      expect(named.items.map((item) => item.id)).toContain(lapsed.id);
      expect(tomorrow.items).toEqual([]);
    });

    it('names removedBy on the detail and counts per status', async () => {
      const { id } = await listing();
      await transactions.run(() =>
        posts.remove({ type: 'feed_listing', id }, removal()),
      );

      const detail = await queries.findListing(id);
      const counts = await queries.countListings();

      expect(detail).toMatchObject({
        status: 'removed',
        removedReasonCode: 'misleading',
        removedBy: { id: admin.userId, name: admin.phone },
      });
      expect(counts.removed).toBeGreaterThanOrEqual(1);
      expect(counts.published).toBe(
        counts.active + counts.paused + counts.expired,
      );
    });

    it('lists, finds and counts buy requests, q on the owner’s notes', async () => {
      const { id } = await buyRequest();

      const page = await queries.listBuyRequests(
        { city, q: `ملاحظة ${tag}` },
        FIRST,
      );

      expect(page.items.map((item) => item.id)).toContain(id);
      await expect(queries.findBuyRequest(id)).resolves.toMatchObject({
        status: 'open',
        owner: { id: buyer.userId, phone: buyer.phone },
        removedBy: null,
      });
      expect((await queries.countBuyRequests()).open).toBeGreaterThanOrEqual(1);
      await expect(queries.postsInCity(city)).resolves.toEqual(
        expect.arrayContaining([{ type: 'feed_buy_request', id }]),
      );
    });
  });

  describe('FeedSellerApplicationsForModeration', () => {
    it('lists pending oldest first, then the rest newest first', async () => {
      const a = await customer('feed-mod-a');
      const b = await customer('feed-mod-b');
      const c = await customer('feed-mod-c');
      const at = clock.now().getTime();
      const create = (
        user: TestUser,
        status: 'pending' | 'rejected',
        ms: number,
      ) =>
        prisma.feedSellerApplication.create({
          data: {
            userId: user.userId,
            businessName: `طلب ${tag}`,
            city,
            status,
            ...(status === 'rejected' && {
              rejectionReasonCode: 'incomplete_info' as const,
            }),
            createdAt: new Date(at + ms),
          },
          select: { id: true },
        });
      const pendingOld = await create(a, 'pending', 1_000);
      const pendingNew = await create(b, 'pending', 2_000);
      const rejectedOld = await create(c, 'rejected', 3_000);
      const rejectedNew = await create(a, 'rejected', 4_000);

      const first = await applications.list(
        { q: `طلب ${tag}` },
        { cursor: null, limit: 3 },
      );
      const rest = await applications.list(
        { q: `طلب ${tag}` },
        { cursor: first.nextCursor, limit: 3 },
      );

      expect([...first.items, ...rest.items].map((item) => item.id)).toEqual([
        pendingOld.id,
        pendingNew.id,
        rejectedNew.id,
        rejectedOld.id,
      ]);
      expect(rest.nextCursor).toBeNull();
    });

    it('signs the document, approves with is_feed_seller and names the decider', async () => {
      const applicant = await customer('feed-mod-applicant');
      const documentId = await journey.uploadedFile(
        applicant,
        'customer',
        'feed.seller-document',
        'png',
      );
      const { id } = await prisma.feedSellerApplication.create({
        data: {
          userId: applicant.userId,
          businessName: `متقدم ${tag}`,
          city,
          documentMediaId: documentId,
        },
        select: { id: true },
      });

      const found = await applications.find(id);
      await transactions.run(async () => {
        const locked = await applications.lockForWrite(id);
        expect(locked).toMatchObject({
          userId: applicant.userId,
          status: 'pending',
        });
        await applications.approve(id, {
          actorId: admin.userId,
          at: clock.now(),
        });
      });

      expect(found).toMatchObject({
        applicant: {
          id: applicant.userId,
          phone: applicant.phone,
          isFeedSeller: false,
        },
        document: { contentType: 'image/png' },
      });
      expect(found?.document?.url).toEqual(expect.any(String));
      await expect(applications.find(id)).resolves.toMatchObject({
        status: 'approved',
        applicant: { isFeedSeller: true },
        decidedBy: { id: admin.userId, name: admin.phone },
      });
      await expect(
        prisma.user.findUnique({
          where: { id: applicant.userId },
          select: { isFeedSeller: true },
        }),
      ).resolves.toEqual({ isFeedSeller: true });
    });

    it('rejects with the reason and the note', async () => {
      const applicant = await customer('feed-mod-rejected');
      const { id } = await prisma.feedSellerApplication.create({
        data: { userId: applicant.userId, businessName: `مرفوض ${tag}`, city },
        select: { id: true },
      });

      await transactions.run(() =>
        applications.reject(id, {
          reasonCode: 'incomplete_info',
          note: 'صورة السجل غير واضحة',
          actorId: admin.userId,
          at: clock.now(),
        }),
      );

      await expect(applications.find(id)).resolves.toMatchObject({
        status: 'rejected',
        rejectionReasonCode: 'incomplete_info',
        rejectionNote: 'صورة السجل غير واضحة',
        applicant: { isFeedSeller: false },
      });
      await expect(applications.find('not-a-uuid')).resolves.toBeNull();
    });
  });
});
